-- Booking correctness fixes from the d0840e0 review.
-- Applies after 20261215000350_storage_mutation_guards.sql.

-- Expire only a user's stale requests. This keeps the physical GiST exclusion
-- constraints from treating stale pending rows as busy without granting users
-- access to the global expiry job.
create or replace function private.expire_pending_bookings_for_user(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
  v_count integer := 0;
begin
  for v_booking in
    select * from public.bookings
    where (student_id = p_user_id or tutor_id = p_user_id)
      and status = 'pending'
      and expires_at is not null
      and expires_at <= now()
    for update skip locked
  loop
    update public.bookings
    set status = 'cancelled'::public.booking_status,
        cancelled_at = now(),
        cancellation_reason = 'The booking request expired without a response.'
    where id = v_booking.id;

    insert into public.booking_events (
      booking_id, actor_id, event_type, from_status, to_status, metadata
    ) values (
      v_booking.id, null, 'expired'::public.booking_event_type,
      'pending'::public.booking_status, 'cancelled'::public.booking_status,
      jsonb_build_object('reason', 'expired')
    );
    perform private.notify_user(
      v_booking.student_id,
      'booking_cancelled'::public.notification_type,
      'Booking request expired',
      'The tutor did not respond before the request expired. You can request another time.',
      '/student/bookings', 'booking', v_booking.id, null
    );
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- A requested session must fit wholly inside availability on every local date
-- it touches. This handles overnight sessions and validity dates in the tutor's
-- timezone rather than comparing wrapped time-of-day values.
create or replace function private.assert_booking_slot(
  p_tutor_id uuid,
  p_teaching_mode_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz
)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_timezone text;
  v_local_start timestamp;
  v_local_end timestamp;
  v_day date;
  v_segment_start timestamp;
  v_segment_end timestamp;
  v_start_time time;
  v_end_time time;
begin
  if p_starts_at is null or p_ends_at is null or p_ends_at <= p_starts_at then
    raise exception 'Choose a valid session start and end time.';
  end if;
  if p_starts_at <= now() then
    raise exception 'Choose a session time in the future.';
  end if;

  select timezone into v_timezone from public.profiles where id = p_tutor_id;
  if not exists (select 1 from pg_timezone_names where name = v_timezone) then
    v_timezone := 'UTC';
  end if;
  v_local_start := p_starts_at at time zone v_timezone;
  v_local_end := p_ends_at at time zone v_timezone;

  for v_day in
    select day_start::date
    from generate_series(
      v_local_start::date::timestamp,
      (v_local_end - interval '1 microsecond')::date::timestamp,
      interval '1 day'
    ) as days(day_start)
  loop
    v_segment_start := greatest(v_local_start, v_day::timestamp);
    v_segment_end := least(v_local_end, (v_day + 1)::timestamp);
    v_start_time := v_segment_start::time;
    v_end_time := case
      when v_segment_end >= (v_day + 1)::timestamp then time '24:00'
      else v_segment_end::time
    end;

    if not exists (
      select 1
      from public.tutor_availability av
      where av.tutor_id = p_tutor_id
        and av.teaching_mode_id = p_teaching_mode_id
        and av.is_active
        and av.day_of_week = extract(dow from v_day)::smallint
        and av.start_time <= v_start_time
        and av.end_time >= v_end_time
        and (av.valid_from is null or av.valid_from <= v_day)
        and (av.valid_to is null or av.valid_to >= v_day)
    ) then
      raise exception 'The requested time is outside the tutor''s published availability.';
    end if;
  end loop;

  if exists (
    select 1 from public.tutor_unavailability tu
    where tu.tutor_id = p_tutor_id
      and (tu.teaching_mode_id is null or tu.teaching_mode_id = p_teaching_mode_id)
      and tstzrange(tu.starts_at, tu.ends_at, '[)')
        && tstzrange(p_starts_at, p_ends_at, '[)')
  ) then
    raise exception 'The tutor has blocked this time. Choose another slot.';
  end if;
end;
$$;

create or replace function public.create_booking(
  p_tutor_id uuid,
  p_teaching_mode_id uuid,
  p_subject_id uuid,
  p_education_level_id uuid,
  p_starts_at timestamptz,
  p_duration_minutes integer,
  p_location_type public.location_type default 'online',
  p_location_text text default null,
  p_student_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_mode public.teaching_modes%rowtype;
  v_subject public.subjects%rowtype;
  v_timezone text;
  v_ends_at timestamptz;
  v_total numeric(10, 2);
  v_travel_fee numeric(10, 2) := 0;
  v_booking_id uuid;
  v_window_days integer;
  v_expiry_hours integer;
  v_pending_limit integer;
  v_pending_count integer;
  v_location_text text := nullif(btrim(p_location_text), '');
  v_notes text := nullif(btrim(p_student_notes), '');
begin
  if v_uid is null or not private.is_student() then
    raise exception 'Only a student account can request a booking.';
  end if;
  if not private.is_active() or not private.is_email_verified() then
    raise exception 'Verify your email and keep the account active before booking.';
  end if;
  if p_tutor_id = v_uid then raise exception 'You cannot book yourself as a tutor.'; end if;
  if not private.is_verified_tutor(p_tutor_id) then
    raise exception 'This tutor is not currently accepting bookings.';
  end if;
  if p_starts_at is null or p_duration_minutes is null then
    raise exception 'Choose a date, time, and duration.';
  end if;
  if v_notes is not null and char_length(v_notes) > 1000 then
    raise exception 'Booking notes cannot exceed 1000 characters.';
  end if;

  -- Serialize this student's pending-request count so concurrent submissions
  -- cannot exceed the configured cap.
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));
  -- Transition each affected user's expired pending rows before querying or
  -- inserting; the database exclusion constraint also covers pending rows.
  perform private.expire_pending_bookings_for_user(v_uid);
  if p_tutor_id <> v_uid then
    perform private.expire_pending_bookings_for_user(p_tutor_id);
  end if;

  v_mode := private.validate_booking_duration(p_teaching_mode_id, p_duration_minutes);
  if v_mode.tutor_id <> p_tutor_id then
    raise exception 'The selected teaching mode does not belong to this tutor.';
  end if;
  select * into v_subject from public.subjects where id = p_subject_id and is_active;
  if not found then raise exception 'Choose a valid subject.'; end if;
  if not exists (
    select 1 from public.tutor_subjects ts
    where ts.tutor_id = p_tutor_id and ts.subject_id = p_subject_id
  ) then raise exception 'This tutor does not offer the selected subject.'; end if;
  if p_education_level_id is not null and not exists (
    select 1 from public.tutor_subjects ts
    join public.tutor_subject_levels tsl on tsl.tutor_subject_id = ts.id
    where ts.tutor_id = p_tutor_id and ts.subject_id = p_subject_id
      and tsl.education_level_id = p_education_level_id
  ) then raise exception 'This tutor does not offer the selected education level for that subject.'; end if;

  if v_mode.mode = 'online'::public.teaching_mode then
    if p_location_type <> 'online'::public.location_type then
      raise exception 'Online sessions must use the online location type.';
    end if;
  else
    if p_location_type = 'online'::public.location_type then raise exception 'Choose an in-person arrangement.'; end if;
    if v_location_text is null then
      raise exception 'Describe the meeting area for an in-person session. Do not publish a private home address.';
    end if;
    if p_location_type = 'student_place'::public.location_type then
      if not v_mode.travel_available then raise exception 'This tutor does not travel to students.'; end if;
      v_travel_fee := v_mode.travel_fee;
    elsif p_location_type = 'tutor_place'::public.location_type and not v_mode.student_visits then
      raise exception 'This tutor does not accept students at their location.';
    elsif p_location_type = 'external'::public.location_type and not v_mode.external_meeting_allowed then
      raise exception 'This tutor does not offer external meeting locations.';
    end if;
  end if;

  v_window_days := private.booking_setting_int('booking_window_days', 60);
  if p_starts_at > now() + make_interval(days => v_window_days) then
    raise exception 'Bookings can be requested up to % days ahead.', v_window_days;
  end if;
  v_ends_at := p_starts_at + make_interval(mins => p_duration_minutes);
  perform private.assert_booking_slot(p_tutor_id, p_teaching_mode_id, p_starts_at, v_ends_at);

  v_pending_limit := private.booking_setting_int('pending_booking_limit', 5);
  select count(*) into v_pending_count from public.bookings b
  where b.student_id = v_uid and b.status = 'pending'
    and (b.expires_at is null or b.expires_at > now());
  if v_pending_count >= v_pending_limit then
    raise exception 'You already have % active pending booking requests. Wait for a response or cancel one before requesting another.', v_pending_limit;
  end if;

  if exists (
    select 1 from public.bookings b where b.tutor_id = p_tutor_id
      and b.status in ('pending', 'accepted', 'rescheduled')
      and (b.status <> 'pending' or b.expires_at is null or b.expires_at > now())
      and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
  ) then raise exception 'That tutor already has an active booking in this time range.'; end if;
  if exists (
    select 1 from public.bookings b where b.student_id = v_uid
      and b.status in ('pending', 'accepted', 'rescheduled')
      and (b.status <> 'pending' or b.expires_at is null or b.expires_at > now())
      and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
  ) then raise exception 'You already have an active booking in this time range.'; end if;

  select timezone into v_timezone from public.profiles where id = v_uid;
  if not exists (select 1 from pg_timezone_names where name = v_timezone) then v_timezone := 'UTC'; end if;
  v_total := round(v_mode.hourly_rate * p_duration_minutes / 60.0, 2) + v_travel_fee;
  v_expiry_hours := private.booking_setting_int('pending_booking_expiry_hours', 48);

  insert into public.bookings (
    student_id, tutor_id, teaching_mode_id, teaching_mode, subject_id, subject_name,
    education_level_id, starts_at, ends_at, duration_minutes, timezone, status,
    agreed_hourly_rate, currency, total_price, student_notes, location_type,
    location_text, expires_at
  ) values (
    v_uid, p_tutor_id, p_teaching_mode_id, v_mode.mode, p_subject_id, v_subject.name,
    p_education_level_id, p_starts_at, v_ends_at, p_duration_minutes, v_timezone,
    'pending'::public.booking_status, v_mode.hourly_rate, v_mode.currency, v_total,
    v_notes, p_location_type, v_location_text, now() + make_interval(hours => v_expiry_hours)
  ) returning id into v_booking_id;

  insert into public.booking_participants (booking_id, user_id, role)
  values (v_booking_id, v_uid, 'student'::public.booking_participant_role),
    (v_booking_id, p_tutor_id, 'tutor'::public.booking_participant_role);
  insert into public.booking_events (booking_id, actor_id, event_type, from_status, to_status, metadata)
  values (v_booking_id, v_uid, 'created'::public.booking_event_type, null,
    'pending'::public.booking_status,
    jsonb_build_object('teaching_mode', v_mode.mode, 'duration_minutes', p_duration_minutes,
      'total_price', v_total, 'currency', v_mode.currency));
  perform private.notify_user(p_tutor_id, 'booking_request'::public.notification_type,
    'New booking request',
    format('%s requested a %s-minute %s session.', v_subject.name, p_duration_minutes, v_mode.mode),
    '/tutor/bookings', 'booking', v_booking_id, 'booking-request:' || v_booking_id::text);
  return v_booking_id;
exception when exclusion_violation then
  raise exception 'That time is no longer available. Choose another slot.';
end;
$$;

create or replace function public.respond_to_booking(
  p_booking_id uuid,
  p_action text,
  p_reason text default null
)
returns public.booking_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_booking public.bookings%rowtype;
  v_next public.booking_status;
  v_reason text := nullif(btrim(p_reason), '');
  v_expired boolean := false;
begin
  if v_uid is null then raise exception 'Sign in to manage this booking.'; end if;
  if lower(coalesce(p_action, '')) not in ('accept', 'reject') then raise exception 'Choose accept or reject.'; end if;
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found.'; end if;
  if v_booking.tutor_id <> v_uid then raise exception 'Only the booked tutor can respond to this request.'; end if;
  if v_booking.status <> 'pending' then raise exception 'This booking is not awaiting a tutor response.'; end if;
  perform private.expire_pending_bookings_for_user(v_booking.tutor_id);
  perform private.expire_pending_bookings_for_user(v_booking.student_id);
  -- Re-read after the cleanup in case this request itself was expired.
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if v_booking.status <> 'pending' then return v_booking.status; end if;
  if v_reason is not null and char_length(v_reason) > 1000 then raise exception 'The reason cannot exceed 1000 characters.'; end if;

  if (v_booking.expires_at is not null and v_booking.expires_at <= now())
    or v_booking.starts_at <= now() then
    v_expired := v_booking.expires_at is not null and v_booking.expires_at <= now();
    update public.bookings
    set status = 'cancelled'::public.booking_status, cancelled_at = now(),
        cancellation_reason = case when v_expired
          then 'The booking request expired without a response.'
          else 'The requested session time has passed.' end
    where id = p_booking_id;
    insert into public.booking_events (booking_id, actor_id, event_type, from_status, to_status, metadata)
    values (p_booking_id, null,
      case when v_expired then 'expired'::public.booking_event_type else 'cancelled'::public.booking_event_type end,
      'pending'::public.booking_status, 'cancelled'::public.booking_status,
      jsonb_build_object('reason', case when v_expired then 'expired' else 'session_time_passed' end));
    perform private.notify_user(v_booking.student_id, 'booking_cancelled'::public.notification_type,
      case when v_expired then 'Booking request expired' else 'Booking request closed' end,
      case when v_expired then 'The tutor did not respond before the request expired.'
        else 'The requested session time has already passed.' end,
      '/student/bookings', 'booking', p_booking_id, null);
    return 'cancelled'::public.booking_status;
  end if;

  if lower(p_action) = 'accept' and v_booking.starts_at <= now() then
    raise exception 'A session that has already started cannot be accepted.';
  end if;
  if lower(p_action) = 'accept' then
    v_next := 'accepted'::public.booking_status;
    update public.bookings set status = v_next, accepted_at = now() where id = p_booking_id;
    insert into public.tutor_stats (tutor_id) values (v_uid) on conflict (tutor_id) do nothing;
    update public.tutor_stats set total_students = (
      select count(distinct b.student_id) from public.bookings b
      where b.tutor_id = v_uid and b.status in ('accepted', 'rescheduled', 'completed')
    ) where tutor_id = v_uid;
  else
    v_next := 'rejected'::public.booking_status;
    update public.bookings set status = v_next, tutor_notes = coalesce(v_reason, tutor_notes)
    where id = p_booking_id;
  end if;

  insert into public.booking_events (booking_id, actor_id, event_type, from_status, to_status, metadata)
  values (p_booking_id, v_uid,
    case when lower(p_action) = 'accept' then 'accepted'::public.booking_event_type else 'rejected'::public.booking_event_type end,
    'pending'::public.booking_status, v_next, jsonb_build_object('reason', v_reason));
  perform private.notify_user(v_booking.student_id,
    case when lower(p_action) = 'accept' then 'booking_accepted'::public.notification_type else 'booking_rejected'::public.notification_type end,
    case when lower(p_action) = 'accept' then 'Booking accepted' else 'Booking declined' end,
    case when lower(p_action) = 'accept' then 'Your tutor accepted the session request. Open your bookings for the details.'
      else 'The tutor could not accept this request. You can search for another time or tutor.' end,
    '/student/bookings', 'booking', p_booking_id, null);
  return v_next;
end;
$$;

create or replace function public.cancel_booking(p_booking_id uuid, p_reason text default null)
returns public.booking_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_booking public.bookings%rowtype;
  v_reason text := nullif(btrim(p_reason), '');
  v_other uuid;
begin
  if v_uid is null then raise exception 'Sign in to cancel a booking.'; end if;
  if v_reason is not null and char_length(v_reason) > 1000 then raise exception 'The cancellation reason cannot exceed 1000 characters.'; end if;
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found.'; end if;
  if v_booking.student_id <> v_uid and v_booking.tutor_id <> v_uid then raise exception 'Only a booking participant can cancel this session.'; end if;
  if v_booking.status not in ('pending', 'accepted', 'rescheduled') then raise exception 'This booking can no longer be cancelled.'; end if;
  if v_booking.starts_at <= now() then raise exception 'A session that has already started cannot be cancelled.'; end if;

  update public.bookings set status = 'cancelled'::public.booking_status,
    cancelled_at = now(), cancelled_by = v_uid, cancellation_reason = v_reason
  where id = p_booking_id;
  insert into public.booking_events (booking_id, actor_id, event_type, from_status, to_status, metadata)
  values (p_booking_id, v_uid, 'cancelled'::public.booking_event_type, v_booking.status,
    'cancelled'::public.booking_status, jsonb_build_object('reason', v_reason));
  v_other := case when v_booking.student_id = v_uid then v_booking.tutor_id else v_booking.student_id end;
  perform private.notify_user(v_other, 'booking_cancelled'::public.notification_type,
    'Booking cancelled', 'A session was cancelled. Review the booking for the recorded reason.',
    case when v_other = v_booking.tutor_id then '/tutor/bookings' else '/student/bookings' end,
    'booking', p_booking_id, null);
  return 'cancelled'::public.booking_status;
end;
$$;

create or replace function public.reschedule_booking(
  p_booking_id uuid,
  p_proposed_starts_at timestamptz,
  p_proposed_duration_minutes integer,
  p_reason text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_booking public.bookings%rowtype;
  v_mode public.teaching_modes%rowtype;
  v_ends_at timestamptz;
  v_reason text := nullif(btrim(p_reason), '');
  v_request_id uuid;
  v_other uuid;
begin
  if v_uid is null then raise exception 'Sign in to reschedule a booking.'; end if;
  if p_proposed_starts_at is null or p_proposed_duration_minutes is null then raise exception 'Choose the proposed date, time, and duration.'; end if;
  if p_proposed_starts_at <= now() then raise exception 'Choose a future time.'; end if;
  if v_reason is not null and char_length(v_reason) > 1000 then raise exception 'The reschedule reason cannot exceed 1000 characters.'; end if;
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found.'; end if;
  if v_booking.student_id <> v_uid and v_booking.tutor_id <> v_uid then raise exception 'Only a booking participant can request a reschedule.'; end if;
  if v_booking.status not in ('accepted', 'rescheduled') then raise exception 'Only an accepted session can be rescheduled.'; end if;
  perform private.expire_pending_bookings_for_user(v_booking.tutor_id);
  perform private.expire_pending_bookings_for_user(v_booking.student_id);
  if v_booking.teaching_mode_id is null then raise exception 'The original teaching mode is unavailable. Contact support.'; end if;
  if exists (select 1 from public.booking_reschedule_requests r where r.booking_id = p_booking_id and r.status = 'pending') then
    raise exception 'A reschedule request is already pending for this booking.';
  end if;
  v_mode := private.validate_booking_duration(v_booking.teaching_mode_id, p_proposed_duration_minutes);
  if v_mode.tutor_id <> v_booking.tutor_id then raise exception 'The original teaching mode no longer belongs to this tutor.'; end if;
  v_ends_at := p_proposed_starts_at + make_interval(mins => p_proposed_duration_minutes);
  perform private.assert_booking_slot(v_booking.tutor_id, v_booking.teaching_mode_id, p_proposed_starts_at, v_ends_at);
  insert into public.booking_reschedule_requests (booking_id, requested_by, proposed_starts_at, proposed_ends_at, reason)
  values (p_booking_id, v_uid, p_proposed_starts_at, v_ends_at, v_reason) returning id into v_request_id;
  v_other := case when v_booking.student_id = v_uid then v_booking.tutor_id else v_booking.student_id end;
  perform private.notify_user(v_other, 'booking_rescheduled'::public.notification_type,
    'Reschedule request', 'The other participant proposed a new time for an accepted session.',
    case when v_other = v_booking.tutor_id then '/tutor/bookings' else '/student/bookings' end,
    'booking_reschedule', v_request_id, 'reschedule-request:' || v_request_id::text);
  return v_request_id;
exception when exclusion_violation then
  raise exception 'The proposed time conflicts with another active booking.';
end;
$$;

create or replace function public.respond_to_reschedule(p_request_id uuid, p_action text)
returns public.reschedule_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_request public.booking_reschedule_requests%rowtype;
  v_booking public.bookings%rowtype;
  v_mode public.teaching_modes%rowtype;
  v_next public.reschedule_status;
  v_other uuid;
  v_duration integer;
  v_travel_fee numeric(10,2) := 0;
  v_total numeric(10,2);
begin
  if v_uid is null then raise exception 'Sign in to respond to a reschedule request.'; end if;
  if lower(coalesce(p_action, '')) not in ('accept', 'reject') then raise exception 'Choose accept or reject.'; end if;
  select * into v_request from public.booking_reschedule_requests where id = p_request_id for update;
  if not found then raise exception 'Reschedule request not found.'; end if;
  if v_request.status <> 'pending' then raise exception 'This reschedule request has already been answered.'; end if;
  if v_request.requested_by = v_uid then raise exception 'The requester cannot respond to their own reschedule request.'; end if;
  select * into v_booking from public.bookings where id = v_request.booking_id for update;
  if not found then raise exception 'Booking not found.'; end if;
  if v_booking.student_id <> v_uid and v_booking.tutor_id <> v_uid then raise exception 'Only the other booking participant can respond.'; end if;
  if v_booking.status not in ('accepted', 'rescheduled') then raise exception 'This booking is no longer active.'; end if;
  perform private.expire_pending_bookings_for_user(v_booking.tutor_id);
  perform private.expire_pending_bookings_for_user(v_booking.student_id);

  if lower(p_action) = 'accept' then
    if v_booking.teaching_mode_id is null then raise exception 'The original teaching mode is unavailable.'; end if;
    if v_request.proposed_starts_at <= now() then raise exception 'A reschedule must start in the future.'; end if;
    perform private.assert_booking_slot(v_booking.tutor_id, v_booking.teaching_mode_id,
      v_request.proposed_starts_at, v_request.proposed_ends_at);
    v_duration := (extract(epoch from (v_request.proposed_ends_at - v_request.proposed_starts_at)) / 60)::integer;
    v_mode := private.validate_booking_duration(v_booking.teaching_mode_id, v_duration);
    if v_mode.tutor_id <> v_booking.tutor_id then
      raise exception 'The original teaching mode is unavailable.';
    end if;
    if v_booking.location_type = 'student_place'::public.location_type then
      if not v_mode.travel_available then raise exception 'This tutor no longer offers travel to students.'; end if;
      v_travel_fee := v_mode.travel_fee;
    end if;
    v_total := round(v_mode.hourly_rate * v_duration / 60.0, 2) + v_travel_fee;
    update public.bookings set starts_at = v_request.proposed_starts_at,
      ends_at = v_request.proposed_ends_at, duration_minutes = v_duration,
      agreed_hourly_rate = v_mode.hourly_rate, currency = v_mode.currency,
      total_price = v_total, status = 'rescheduled'::public.booking_status
    where id = v_booking.id;
    v_next := 'accepted'::public.reschedule_status;
    insert into public.booking_events (booking_id, actor_id, event_type, from_status, to_status, metadata)
    values (v_booking.id, v_uid, 'rescheduled'::public.booking_event_type,
      v_booking.status, 'rescheduled'::public.booking_status,
      jsonb_build_object('previous_starts_at', v_booking.starts_at,
        'new_starts_at', v_request.proposed_starts_at, 'request_id', v_request.id,
        'previous_duration_minutes', v_booking.duration_minutes,
        'duration_minutes', v_duration, 'previous_total_price', v_booking.total_price,
        'total_price', v_total, 'currency', v_mode.currency));
  else
    v_next := 'rejected'::public.reschedule_status;
    insert into public.booking_events (booking_id, actor_id, event_type, from_status, to_status, metadata)
    values (v_booking.id, v_uid, 'rescheduled'::public.booking_event_type,
      v_booking.status, v_booking.status, jsonb_build_object('request_id', v_request.id, 'reschedule', 'rejected'));
  end if;

  update public.booking_reschedule_requests set status = v_next, responded_by = v_uid, responded_at = now()
  where id = p_request_id;
  v_other := v_request.requested_by;
  perform private.notify_user(v_other, 'booking_rescheduled'::public.notification_type,
    case when lower(p_action) = 'accept' then 'Reschedule accepted' else 'Reschedule declined' end,
    case when lower(p_action) = 'accept' then 'The session has been moved to the proposed time.'
      else 'The proposed time was declined. The original time and price are unchanged.' end,
    case when v_other = v_booking.tutor_id then '/tutor/bookings' else '/student/bookings' end,
    'booking', v_booking.id, null);
  return v_next;
exception when exclusion_violation then
  raise exception 'The proposed time conflicts with another active booking.';
end;
$$;

create or replace function public.get_tutor_busy_slots(
  p_tutor_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.starts_at, b.ends_at from public.bookings b
  where b.tutor_id = p_tutor_id
    and b.status in ('pending', 'accepted', 'rescheduled')
    and (b.status <> 'pending' or b.expires_at is null or b.expires_at > now())
    and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_from, p_to, '[)')
  union
  select tu.starts_at, tu.ends_at from public.tutor_unavailability tu
  where tu.tutor_id = p_tutor_id
    and tstzrange(tu.starts_at, tu.ends_at, '[)') && tstzrange(p_from, p_to, '[)')
  order by starts_at;
$$;

-- Explicit ACLs counter legacy direct grants that may survive a revoke from
-- PUBLIC alone. Authenticated retains only the intended booking RPCs.
revoke all on function private.expire_pending_bookings_for_user(uuid) from public, anon, authenticated;
revoke all on function private.assert_booking_slot(uuid, uuid, timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function private.booking_setting_int(text, integer) from public, anon, authenticated;
revoke all on function public.create_booking(uuid, uuid, uuid, uuid, timestamptz, integer, public.location_type, text, text) from public, anon, authenticated;
revoke all on function public.respond_to_booking(uuid, text, text) from public, anon, authenticated;
revoke all on function public.cancel_booking(uuid, text) from public, anon, authenticated;
revoke all on function public.reschedule_booking(uuid, timestamptz, integer, text) from public, anon, authenticated;
revoke all on function public.respond_to_reschedule(uuid, text) from public, anon, authenticated;
revoke all on function public.complete_booking(uuid) from public, anon, authenticated;
revoke all on function public.get_tutor_busy_slots(uuid, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.create_booking(uuid, uuid, uuid, uuid, timestamptz, integer, public.location_type, text, text) to authenticated;
grant execute on function public.respond_to_booking(uuid, text, text) to authenticated;
grant execute on function public.cancel_booking(uuid, text) to authenticated;
grant execute on function public.reschedule_booking(uuid, timestamptz, integer, text) to authenticated;
grant execute on function public.respond_to_reschedule(uuid, text) to authenticated;
grant execute on function public.complete_booking(uuid) to authenticated;
grant execute on function public.get_tutor_busy_slots(uuid, timestamptz, timestamptz) to authenticated;
