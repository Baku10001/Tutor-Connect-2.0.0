-- TutorConnect Phase 4: availability, bookings, rescheduling, notifications,
-- and database-enforced conflict prevention.
--
-- Apply after 20261214000100_phase3_marketplace.sql.

set search_path = public, extensions;

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.booking_status as enum (
  'pending', 'accepted', 'rejected', 'cancelled', 'completed', 'rescheduled'
);
create type public.booking_event_type as enum (
  'created', 'accepted', 'rejected', 'cancelled', 'rescheduled', 'completed', 'expired'
);
create type public.booking_participant_role as enum ('student', 'tutor', 'admin');
create type public.location_type as enum ('online', 'student_place', 'tutor_place', 'external');
create type public.reschedule_status as enum ('pending', 'accepted', 'rejected', 'cancelled');
create type public.notification_type as enum (
  'booking_request', 'booking_accepted', 'booking_rejected', 'booking_cancelled',
  'booking_rescheduled', 'booking_completed', 'new_message', 'upcoming_session',
  'new_review', 'review_moderated', 'account_status', 'system'
);

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete restrict,
  tutor_id uuid not null references public.profiles (id) on delete restrict,
  teaching_mode_id uuid references public.teaching_modes (id) on delete set null,
  teaching_mode public.teaching_mode not null,
  subject_id uuid references public.subjects (id) on delete set null,
  subject_name text not null check (char_length(btrim(subject_name)) between 1 and 160),
  education_level_id uuid references public.education_levels (id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  duration_minutes integer not null check (duration_minutes > 0),
  timezone text not null default 'Asia/Kathmandu',
  status public.booking_status not null default 'pending',
  agreed_hourly_rate numeric(10, 2) not null check (agreed_hourly_rate > 0),
  currency char(3) not null default 'NPR',
  total_price numeric(10, 2) not null check (total_price >= 0),
  student_notes text check (student_notes is null or char_length(student_notes) <= 1000),
  tutor_notes text check (tutor_notes is null or char_length(tutor_notes) <= 1000),
  location_type public.location_type not null default 'online',
  location_text text check (location_text is null or char_length(location_text) <= 500),
  meeting_url text,
  cancellation_reason text check (cancellation_reason is null or char_length(cancellation_reason) <= 1000),
  cancelled_by uuid references public.profiles (id) on delete set null,
  rescheduled_from_booking_id uuid references public.bookings (id) on delete set null,
  expires_at timestamptz,
  accepted_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (duration_minutes = (extract(epoch from (ends_at - starts_at)) / 60)::integer),
  check (teaching_mode = 'online'::public.teaching_mode or location_text is not null),
  check (teaching_mode = 'online'::public.teaching_mode or location_type <> 'online'::public.location_type)
);

create index bookings_student_idx on public.bookings (student_id, starts_at desc);
create index bookings_tutor_idx on public.bookings (tutor_id, starts_at desc);
create index bookings_status_idx on public.bookings (status, starts_at);
create index bookings_expiry_idx on public.bookings (expires_at) where status = 'pending';

alter table public.bookings
  add constraint bookings_tutor_no_overlap
  exclude using gist (
    tutor_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('pending', 'accepted', 'rescheduled'));

alter table public.bookings
  add constraint bookings_student_no_overlap
  exclude using gist (
    student_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('pending', 'accepted', 'rescheduled'));

create table public.booking_participants (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.booking_participant_role not null,
  created_at timestamptz not null default now(),
  unique (booking_id, user_id)
);

create index booking_participants_user_idx on public.booking_participants (user_id);

create table public.booking_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  event_type public.booking_event_type not null,
  from_status public.booking_status,
  to_status public.booking_status,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index booking_events_booking_idx on public.booking_events (booking_id, created_at desc);

create table public.booking_reschedule_requests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  requested_by uuid not null references public.profiles (id) on delete cascade,
  proposed_starts_at timestamptz not null,
  proposed_ends_at timestamptz not null,
  reason text check (reason is null or char_length(reason) <= 1000),
  status public.reschedule_status not null default 'pending',
  responded_by uuid references public.profiles (id) on delete set null,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  check (proposed_ends_at > proposed_starts_at)
);

create index booking_reschedule_booking_idx
  on public.booking_reschedule_requests (booking_id, status);
create unique index booking_reschedule_one_pending_idx
  on public.booking_reschedule_requests (booking_id)
  where status = 'pending';

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.notification_type not null,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  body text check (body is null or char_length(body) <= 500),
  href text check (href is null or href like '/%'),
  entity_type text,
  entity_id uuid,
  dedupe_key text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_idx
  on public.notifications (user_id, read_at, created_at desc);
create unique index notifications_unread_dedupe_idx
  on public.notifications (user_id, dedupe_key)
  where dedupe_key is not null and read_at is null;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function private.is_booking_participant(p_booking_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.booking_participants bp
    where bp.booking_id = p_booking_id
      and bp.user_id = (select auth.uid())
  );
$$;

create or replace function private.notify_user(
  p_user_id uuid,
  p_type public.notification_type,
  p_title text,
  p_body text,
  p_href text,
  p_entity_type text,
  p_entity_id uuid,
  p_dedupe_key text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null then
    return;
  end if;

  insert into public.notifications (
    user_id, type, title, body, href, entity_type, entity_id, dedupe_key
  )
  values (
    p_user_id, p_type, p_title, p_body, p_href, p_entity_type, p_entity_id, p_dedupe_key
  )
  on conflict do nothing;
end;
$$;

create or replace function private.validate_booking_duration(
  p_teaching_mode_id uuid,
  p_duration_minutes integer
)
returns public.teaching_modes
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_mode public.teaching_modes%rowtype;
begin
  select * into v_mode from public.teaching_modes where id = p_teaching_mode_id;
  if not found then
    raise exception 'The selected teaching mode does not exist.';
  end if;
  if not v_mode.is_enabled or v_mode.hourly_rate is null then
    raise exception 'This teaching mode is not currently available.';
  end if;
  if p_duration_minutes < v_mode.min_duration_minutes
    or p_duration_minutes > v_mode.max_duration_minutes then
    raise exception 'Choose a duration between % and % minutes.',
      v_mode.min_duration_minutes, v_mode.max_duration_minutes;
  end if;
  if (p_duration_minutes - v_mode.min_duration_minutes) % v_mode.duration_step_minutes <> 0 then
    raise exception 'Choose a duration in % minute steps.', v_mode.duration_step_minutes;
  end if;
  return v_mode;
end;
$$;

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
  v_day smallint;
begin
  if p_starts_at <= now() then
    raise exception 'Choose a session time in the future.';
  end if;

  if not exists (
    select 1 from public.tutor_availability av
    where av.tutor_id = p_tutor_id
      and av.teaching_mode_id = p_teaching_mode_id
      and av.is_active
      and (av.valid_from is null or av.valid_from <= (p_starts_at at time zone 'UTC')::date)
      and (av.valid_to is null or av.valid_to >= (p_starts_at at time zone 'UTC')::date)
  ) then
    raise exception 'The tutor has no active availability for this teaching mode.';
  end if;

  select timezone into v_timezone from public.profiles where id = p_tutor_id;
  if not exists (select 1 from pg_timezone_names where name = v_timezone) then
    v_timezone := 'UTC';
  end if;

  v_local_start := p_starts_at at time zone v_timezone;
  v_local_end := p_ends_at at time zone v_timezone;
  v_day := extract(dow from v_local_start)::smallint;

  if not exists (
    select 1
    from public.tutor_availability av
    where av.tutor_id = p_tutor_id
      and av.teaching_mode_id = p_teaching_mode_id
      and av.is_active
      and av.day_of_week = v_day
      and av.start_time <= v_local_start::time
      and av.end_time >= v_local_end::time
      and (av.valid_from is null or av.valid_from <= v_local_start::date)
      and (av.valid_to is null or av.valid_to >= v_local_end::date)
  ) then
    raise exception 'The requested time is outside the tutor''s published availability.';
  end if;

  if exists (
    select 1
    from public.tutor_unavailability tu
    where tu.tutor_id = p_tutor_id
      and (tu.teaching_mode_id is null or tu.teaching_mode_id = p_teaching_mode_id)
      and tstzrange(tu.starts_at, tu.ends_at, '[)')
        && tstzrange(p_starts_at, p_ends_at, '[)')
  ) then
    raise exception 'The tutor has blocked this time. Choose another slot.';
  end if;
end;
$$;

create or replace function private.booking_setting_int(p_key text, p_default integer)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select (value #>> '{}')::integer from public.platform_settings where key = p_key),
    p_default
  );
$$;

-- ---------------------------------------------------------------------------
-- Booking RPCs
-- ---------------------------------------------------------------------------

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
  v_location_text text := nullif(btrim(p_location_text), '');
  v_notes text := nullif(btrim(p_student_notes), '');
begin
  if v_uid is null or not private.is_student() then
    raise exception 'Only a student account can request a booking.';
  end if;
  if not private.is_active() or not private.is_email_verified() then
    raise exception 'Verify your email and keep the account active before booking.';
  end if;
  if p_tutor_id = v_uid then
    raise exception 'You cannot book yourself as a tutor.';
  end if;
  if not private.is_verified_tutor(p_tutor_id) then
    raise exception 'This tutor is not currently accepting bookings.';
  end if;
  if p_starts_at is null or p_duration_minutes is null then
    raise exception 'Choose a date, time, and duration.';
  end if;
  if v_notes is not null and char_length(v_notes) > 1000 then
    raise exception 'Booking notes cannot exceed 1000 characters.';
  end if;

  v_mode := private.validate_booking_duration(p_teaching_mode_id, p_duration_minutes);
  if v_mode.tutor_id <> p_tutor_id then
    raise exception 'The selected teaching mode does not belong to this tutor.';
  end if;

  select * into v_subject from public.subjects where id = p_subject_id and is_active;
  if not found then
    raise exception 'Choose a valid subject.';
  end if;
  if not exists (
    select 1 from public.tutor_subjects ts
    where ts.tutor_id = p_tutor_id and ts.subject_id = p_subject_id
  ) then
    raise exception 'This tutor does not offer the selected subject.';
  end if;
  if p_education_level_id is not null and not exists (
    select 1
    from public.tutor_subjects ts
    join public.tutor_subject_levels tsl on tsl.tutor_subject_id = ts.id
    where ts.tutor_id = p_tutor_id
      and ts.subject_id = p_subject_id
      and tsl.education_level_id = p_education_level_id
  ) then
    raise exception 'This tutor does not offer the selected education level for that subject.';
  end if;

  if v_mode.mode = 'online'::public.teaching_mode then
    if p_location_type <> 'online'::public.location_type then
      raise exception 'Online sessions must use the online location type.';
    end if;
  else
    if p_location_type = 'online'::public.location_type then
      raise exception 'Choose an in-person arrangement.';
    end if;
    if v_location_text is null then
      raise exception 'Describe the meeting area for an in-person session. Do not publish a private home address.';
    end if;
    if p_location_type = 'student_place'::public.location_type then
      if not v_mode.travel_available then
        raise exception 'This tutor does not travel to students.';
      end if;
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

  if exists (
    select 1 from public.bookings b
    where b.tutor_id = p_tutor_id
      and b.status in ('pending', 'accepted', 'rescheduled')
      and tstzrange(b.starts_at, b.ends_at, '[)')
        && tstzrange(p_starts_at, v_ends_at, '[)')
  ) then
    raise exception 'That tutor already has an active booking in this time range.';
  end if;
  if exists (
    select 1 from public.bookings b
    where b.student_id = v_uid
      and b.status in ('pending', 'accepted', 'rescheduled')
      and tstzrange(b.starts_at, b.ends_at, '[)')
        && tstzrange(p_starts_at, v_ends_at, '[)')
  ) then
    raise exception 'You already have an active booking in this time range.';
  end if;

  select timezone into v_timezone from public.profiles where id = v_uid;
  if not exists (select 1 from pg_timezone_names where name = v_timezone) then
    v_timezone := 'UTC';
  end if;

  v_total := round(v_mode.hourly_rate * p_duration_minutes / 60.0, 2) + v_travel_fee;
  v_expiry_hours := private.booking_setting_int('pending_booking_expiry_hours', 48);

  insert into public.bookings (
    student_id, tutor_id, teaching_mode_id, teaching_mode, subject_id, subject_name,
    education_level_id, starts_at, ends_at, duration_minutes, timezone, status,
    agreed_hourly_rate, currency, total_price, student_notes, location_type,
    location_text, expires_at
  )
  values (
    v_uid, p_tutor_id, p_teaching_mode_id, v_mode.mode, p_subject_id, v_subject.name,
    p_education_level_id, p_starts_at, v_ends_at, p_duration_minutes, v_timezone,
    'pending'::public.booking_status, v_mode.hourly_rate, v_mode.currency, v_total,
    v_notes, p_location_type, v_location_text,
    now() + make_interval(hours => v_expiry_hours)
  )
  returning id into v_booking_id;

  insert into public.booking_participants (booking_id, user_id, role)
  values
    (v_booking_id, v_uid, 'student'::public.booking_participant_role),
    (v_booking_id, p_tutor_id, 'tutor'::public.booking_participant_role);

  insert into public.booking_events (
    booking_id, actor_id, event_type, from_status, to_status, metadata
  )
  values (
    v_booking_id, v_uid, 'created'::public.booking_event_type, null,
    'pending'::public.booking_status,
    jsonb_build_object(
      'teaching_mode', v_mode.mode,
      'duration_minutes', p_duration_minutes,
      'total_price', v_total,
      'currency', v_mode.currency
    )
  );

  perform private.notify_user(
    p_tutor_id,
    'booking_request'::public.notification_type,
    'New booking request',
    format('%s requested a %s-minute %s session.', v_subject.name, p_duration_minutes, v_mode.mode),
    '/tutor/bookings',
    'booking',
    v_booking_id,
    'booking-request:' || v_booking_id::text
  );

  return v_booking_id;
exception
  when exclusion_violation then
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
begin
  if v_uid is null then
    raise exception 'Sign in to manage this booking.';
  end if;
  if lower(coalesce(p_action, '')) not in ('accept', 'reject') then
    raise exception 'Choose accept or reject.';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Booking not found.';
  end if;
  if v_booking.tutor_id <> v_uid then
    raise exception 'Only the booked tutor can respond to this request.';
  end if;
  if v_booking.status <> 'pending' then
    raise exception 'This booking is not awaiting a tutor response.';
  end if;
  if v_reason is not null and char_length(v_reason) > 1000 then
    raise exception 'The reason cannot exceed 1000 characters.';
  end if;

  if lower(p_action) = 'accept' then
    v_next := 'accepted'::public.booking_status;
    update public.bookings
    set status = v_next, accepted_at = now()
    where id = p_booking_id;

    insert into public.tutor_stats (tutor_id) values (v_uid)
    on conflict (tutor_id) do nothing;
    update public.tutor_stats
    set total_students = (
      select count(distinct b.student_id)
      from public.bookings b
      where b.tutor_id = v_uid
        and b.status in ('accepted', 'rescheduled', 'completed')
    )
    where tutor_id = v_uid;
  else
    v_next := 'rejected'::public.booking_status;
    update public.bookings
    set status = v_next, tutor_notes = coalesce(v_reason, tutor_notes)
    where id = p_booking_id;
  end if;

  insert into public.booking_events (
    booking_id, actor_id, event_type, from_status, to_status, metadata
  )
  values (
    p_booking_id, v_uid,
    case when lower(p_action) = 'accept'
      then 'accepted'::public.booking_event_type
      else 'rejected'::public.booking_event_type end,
    'pending'::public.booking_status, v_next,
    jsonb_build_object('reason', v_reason)
  );

  perform private.notify_user(
    v_booking.student_id,
    case when lower(p_action) = 'accept'
      then 'booking_accepted'::public.notification_type
      else 'booking_rejected'::public.notification_type end,
    case when lower(p_action) = 'accept' then 'Booking accepted' else 'Booking declined' end,
    case when lower(p_action) = 'accept'
      then 'Your tutor accepted the session request. Open your bookings for the details.'
      else 'The tutor could not accept this request. You can search for another time or tutor.' end,
    '/student/bookings',
    'booking',
    p_booking_id,
    null
  );

  return v_next;
end;
$$;

create or replace function public.cancel_booking(
  p_booking_id uuid,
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
  v_reason text := nullif(btrim(p_reason), '');
  v_other uuid;
begin
  if v_uid is null then
    raise exception 'Sign in to cancel a booking.';
  end if;
  if v_reason is not null and char_length(v_reason) > 1000 then
    raise exception 'The cancellation reason cannot exceed 1000 characters.';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Booking not found.';
  end if;
  if v_booking.student_id <> v_uid and v_booking.tutor_id <> v_uid then
    raise exception 'Only a booking participant can cancel this session.';
  end if;
  if v_booking.status not in ('pending', 'accepted', 'rescheduled') then
    raise exception 'This booking can no longer be cancelled.';
  end if;

  update public.bookings
  set status = 'cancelled'::public.booking_status,
      cancelled_at = now(),
      cancelled_by = v_uid,
      cancellation_reason = v_reason
  where id = p_booking_id;

  insert into public.booking_events (
    booking_id, actor_id, event_type, from_status, to_status, metadata
  )
  values (
    p_booking_id, v_uid, 'cancelled'::public.booking_event_type,
    v_booking.status, 'cancelled'::public.booking_status,
    jsonb_build_object('reason', v_reason)
  );

  v_other := case when v_booking.student_id = v_uid
    then v_booking.tutor_id else v_booking.student_id end;

  perform private.notify_user(
    v_other,
    'booking_cancelled'::public.notification_type,
    'Booking cancelled',
    'A session was cancelled. Review the booking for the recorded reason.',
    case when v_other = v_booking.tutor_id then '/tutor/bookings' else '/student/bookings' end,
    'booking',
    p_booking_id,
    null
  );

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
  if v_uid is null then
    raise exception 'Sign in to reschedule a booking.';
  end if;
  if p_proposed_starts_at is null or p_proposed_duration_minutes is null then
    raise exception 'Choose the proposed date, time, and duration.';
  end if;
  if p_proposed_starts_at <= now() then
    raise exception 'Choose a future time.';
  end if;
  if v_reason is not null and char_length(v_reason) > 1000 then
    raise exception 'The reschedule reason cannot exceed 1000 characters.';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Booking not found.';
  end if;
  if v_booking.student_id <> v_uid and v_booking.tutor_id <> v_uid then
    raise exception 'Only a booking participant can request a reschedule.';
  end if;
  if v_booking.status not in ('accepted', 'rescheduled') then
    raise exception 'Only an accepted session can be rescheduled.';
  end if;
  if v_booking.teaching_mode_id is null then
    raise exception 'The original teaching mode is unavailable. Contact support.';
  end if;
  if exists (
    select 1 from public.booking_reschedule_requests r
    where r.booking_id = p_booking_id and r.status = 'pending'
  ) then
    raise exception 'A reschedule request is already pending for this booking.';
  end if;

  v_mode := private.validate_booking_duration(v_booking.teaching_mode_id, p_proposed_duration_minutes);
  v_ends_at := p_proposed_starts_at + make_interval(mins => p_proposed_duration_minutes);
  perform private.assert_booking_slot(
    v_booking.tutor_id, v_booking.teaching_mode_id, p_proposed_starts_at, v_ends_at
  );

  insert into public.booking_reschedule_requests (
    booking_id, requested_by, proposed_starts_at, proposed_ends_at, reason
  )
  values (p_booking_id, v_uid, p_proposed_starts_at, v_ends_at, v_reason)
  returning id into v_request_id;

  v_other := case when v_booking.student_id = v_uid
    then v_booking.tutor_id else v_booking.student_id end;

  perform private.notify_user(
    v_other,
    'booking_rescheduled'::public.notification_type,
    'Reschedule request',
    'The other participant proposed a new time for an accepted session.',
    case when v_other = v_booking.tutor_id then '/tutor/bookings' else '/student/bookings' end,
    'booking_reschedule',
    v_request_id,
    'reschedule-request:' || v_request_id::text
  );

  return v_request_id;
end;
$$;

create or replace function public.respond_to_reschedule(
  p_request_id uuid,
  p_action text
)
returns public.reschedule_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_request public.booking_reschedule_requests%rowtype;
  v_booking public.bookings%rowtype;
  v_next public.reschedule_status;
  v_other uuid;
begin
  if v_uid is null then
    raise exception 'Sign in to respond to a reschedule request.';
  end if;
  if lower(coalesce(p_action, '')) not in ('accept', 'reject') then
    raise exception 'Choose accept or reject.';
  end if;

  select * into v_request
  from public.booking_reschedule_requests
  where id = p_request_id
  for update;
  if not found then
    raise exception 'Reschedule request not found.';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'This reschedule request has already been answered.';
  end if;
  if v_request.requested_by = v_uid then
    raise exception 'The requester cannot respond to their own reschedule request.';
  end if;

  select * into v_booking from public.bookings where id = v_request.booking_id for update;
  if v_booking.student_id <> v_uid and v_booking.tutor_id <> v_uid then
    raise exception 'Only the other booking participant can respond.';
  end if;
  if v_booking.status not in ('accepted', 'rescheduled') then
    raise exception 'This booking is no longer active.';
  end if;

  if lower(p_action) = 'accept' then
    if v_booking.teaching_mode_id is null then
      raise exception 'The original teaching mode is unavailable.';
    end if;
    perform private.assert_booking_slot(
      v_booking.tutor_id,
      v_booking.teaching_mode_id,
      v_request.proposed_starts_at,
      v_request.proposed_ends_at
    );

    update public.bookings
    set starts_at = v_request.proposed_starts_at,
        ends_at = v_request.proposed_ends_at,
        duration_minutes = (
          extract(epoch from (v_request.proposed_ends_at - v_request.proposed_starts_at)) / 60
        )::integer,
        status = 'rescheduled'::public.booking_status
    where id = v_booking.id;

    v_next := 'accepted'::public.reschedule_status;
    insert into public.booking_events (
      booking_id, actor_id, event_type, from_status, to_status, metadata
    )
    values (
      v_booking.id, v_uid, 'rescheduled'::public.booking_event_type,
      v_booking.status, 'rescheduled'::public.booking_status,
      jsonb_build_object(
        'previous_starts_at', v_booking.starts_at,
        'new_starts_at', v_request.proposed_starts_at,
        'request_id', v_request.id
      )
    );
  else
    v_next := 'rejected'::public.reschedule_status;
    insert into public.booking_events (
      booking_id, actor_id, event_type, from_status, to_status, metadata
    )
    values (
      v_booking.id, v_uid, 'rescheduled'::public.booking_event_type,
      v_booking.status, v_booking.status,
      jsonb_build_object('request_id', v_request.id, 'reschedule', 'rejected')
    );
  end if;

  update public.booking_reschedule_requests
  set status = v_next, responded_by = v_uid, responded_at = now()
  where id = p_request_id;

  v_other := v_request.requested_by;
  perform private.notify_user(
    v_other,
    'booking_rescheduled'::public.notification_type,
    case when lower(p_action) = 'accept' then 'Reschedule accepted' else 'Reschedule declined' end,
    case when lower(p_action) = 'accept'
      then 'The session has been moved to the proposed time.'
      else 'The proposed time was declined. The original session time is unchanged.' end,
    case when v_other = v_booking.tutor_id then '/tutor/bookings' else '/student/bookings' end,
    'booking',
    v_booking.id,
    null
  );

  return v_next;
exception
  when exclusion_violation then
    raise exception 'The proposed time conflicts with another active booking.';
end;
$$;

create or replace function public.complete_booking(p_booking_id uuid)
returns public.booking_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_booking public.bookings%rowtype;
begin
  if v_uid is null then
    raise exception 'Sign in to complete a booking.';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Booking not found.';
  end if;
  if v_booking.tutor_id <> v_uid then
    raise exception 'Only the tutor can complete a session.';
  end if;
  if v_booking.status not in ('accepted', 'rescheduled') then
    raise exception 'Only an accepted session can be completed.';
  end if;
  if v_booking.starts_at > now() then
    raise exception 'A session cannot be completed before it starts.';
  end if;

  update public.bookings
  set status = 'completed'::public.booking_status, completed_at = now()
  where id = p_booking_id;

  insert into public.booking_events (
    booking_id, actor_id, event_type, from_status, to_status, metadata
  )
  values (
    p_booking_id, v_uid, 'completed'::public.booking_event_type,
    v_booking.status, 'completed'::public.booking_status, '{}'::jsonb
  );

  insert into public.tutor_stats (tutor_id) values (v_uid)
  on conflict (tutor_id) do nothing;
  update public.tutor_stats
  set completed_sessions = (
      select count(*) from public.bookings b
      where b.tutor_id = v_uid and b.status = 'completed'
    ),
    total_students = (
      select count(distinct b.student_id) from public.bookings b
      where b.tutor_id = v_uid
        and b.status in ('accepted', 'rescheduled', 'completed')
    )
  where tutor_id = v_uid;

  perform private.notify_user(
    v_booking.student_id,
    'booking_completed'::public.notification_type,
    'Session completed',
    'Your tutor marked the session complete. You can now leave a review from your booking history.',
    '/student/bookings',
    'booking',
    p_booking_id,
    null
  );

  return 'completed'::public.booking_status;
end;
$$;

create or replace function public.expire_pending_bookings()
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
    where status = 'pending' and expires_at is not null and expires_at < now()
    for update skip locked
  loop
    update public.bookings
    set status = 'cancelled'::public.booking_status,
        cancelled_at = now(),
        cancellation_reason = 'The booking request expired without a response.'
    where id = v_booking.id;

    insert into public.booking_events (
      booking_id, actor_id, event_type, from_status, to_status, metadata
    )
    values (
      v_booking.id, null, 'expired'::public.booking_event_type,
      'pending'::public.booking_status, 'cancelled'::public.booking_status,
      jsonb_build_object('reason', 'expired')
    );

    perform private.notify_user(
      v_booking.student_id,
      'booking_cancelled'::public.notification_type,
      'Booking request expired',
      'The tutor did not respond before the request expired. You can request another time.',
      '/student/bookings',
      'booking',
      v_booking.id,
      null
    );

    v_count := v_count + 1;
  end loop;

  return v_count;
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
  select b.starts_at, b.ends_at
  from public.bookings b
  where b.tutor_id = p_tutor_id
    and b.status in ('pending', 'accepted', 'rescheduled')
    and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_from, p_to, '[)')
  union
  select tu.starts_at, tu.ends_at
  from public.tutor_unavailability tu
  where tu.tutor_id = p_tutor_id
    and tstzrange(tu.starts_at, tu.ends_at, '[)') && tstzrange(p_from, p_to, '[)')
  order by starts_at;
$$;

create or replace function public.mark_notification_read(p_notification_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications
  set read_at = now()
  where id = p_notification_id
    and user_id = (select auth.uid())
    and read_at is null;
$$;

create or replace function public.mark_all_notifications_read()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications
  set read_at = now()
  where user_id = (select auth.uid())
    and read_at is null;
$$;

-- Upcoming-session reminders are generated on demand for the signed-in
-- participant. This keeps the feature usable on the free plan without a cron
-- service. A scheduled pg_cron job can call the same function for every user
-- later; dedupe prevents duplicate reminders either way.
create or replace function public.sync_upcoming_session_notifications()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_count integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication is required.';
  end if;

  insert into public.notifications (
    user_id, type, title, body, href, entity_type, entity_id, dedupe_key
  )
  select
    v_uid,
    'upcoming_session'::public.notification_type,
    'Session starts within 24 hours',
    b.subject_name
      || ' with '
      || coalesce(case when b.student_id = v_uid then tp.full_name else sp.full_name end, 'your tutor')
      || ' starts '
      || to_char(b.starts_at at time zone b.timezone, 'Mon DD at HH12:MI AM')
      || ' (' || b.timezone || ').',
    case when b.student_id = v_uid then '/student/bookings' else '/tutor/bookings' end,
    'booking',
    b.id,
    'upcoming:' || b.id::text
  from public.bookings b
  left join public.profiles tp on tp.id = b.tutor_id
  left join public.profiles sp on sp.id = b.student_id
  where (b.student_id = v_uid or b.tutor_id = v_uid)
    and b.status in ('accepted'::public.booking_status, 'rescheduled'::public.booking_status)
    and b.starts_at > now()
    and b.starts_at <= now() + interval '24 hours'
    and not exists (
      select 1 from public.notifications n
      where n.user_id = v_uid
        and n.dedupe_key = 'upcoming:' || b.id::text
    );

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create trigger bookings_set_updated_at
  before update on public.bookings
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke all on public.bookings from anon, authenticated;
revoke all on public.booking_participants from anon, authenticated;
revoke all on public.booking_events from anon, authenticated;
revoke all on public.booking_reschedule_requests from anon, authenticated;
revoke all on public.notifications from anon, authenticated;

grant select on public.bookings to authenticated;
grant select on public.booking_participants to authenticated;
grant select on public.booking_events to authenticated;
grant select on public.booking_reschedule_requests to authenticated;
grant select (id, user_id, type, title, body, href, entity_type, entity_id, read_at, created_at)
  on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

revoke all on function private.is_booking_participant(uuid) from public;
revoke all on function private.notify_user(
  uuid, public.notification_type, text, text, text, text, uuid, text
) from public;
revoke all on function private.validate_booking_duration(uuid, integer) from public;
revoke all on function private.assert_booking_slot(uuid, uuid, timestamptz, timestamptz) from public;
revoke all on function private.booking_setting_int(text, integer) from public;
revoke all on function public.create_booking(
  uuid, uuid, uuid, uuid, timestamptz, integer, public.location_type, text, text
) from public;
revoke all on function public.respond_to_booking(uuid, text, text) from public;
revoke all on function public.cancel_booking(uuid, text) from public;
revoke all on function public.reschedule_booking(uuid, timestamptz, integer, text) from public;
revoke all on function public.respond_to_reschedule(uuid, text) from public;
revoke all on function public.complete_booking(uuid) from public;
revoke all on function public.expire_pending_bookings() from public;
revoke all on function public.get_tutor_busy_slots(uuid, timestamptz, timestamptz) from public;
revoke all on function public.mark_notification_read(uuid) from public;
revoke all on function public.mark_all_notifications_read() from public;
revoke all on function public.sync_upcoming_session_notifications() from public;

grant execute on function private.is_booking_participant(uuid) to authenticated;
grant execute on function public.create_booking(
  uuid, uuid, uuid, uuid, timestamptz, integer, public.location_type, text, text
) to authenticated;
grant execute on function public.respond_to_booking(uuid, text, text) to authenticated;
grant execute on function public.cancel_booking(uuid, text) to authenticated;
grant execute on function public.reschedule_booking(uuid, timestamptz, integer, text) to authenticated;
grant execute on function public.respond_to_reschedule(uuid, text) to authenticated;
grant execute on function public.complete_booking(uuid) to authenticated;
-- Expiry is an operational job. It must never be callable by an arbitrary
-- signed-in user because it mutates other people's pending bookings.
grant execute on function public.expire_pending_bookings() to service_role;
grant execute on function public.get_tutor_busy_slots(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.mark_notification_read(uuid) to authenticated;
grant execute on function public.mark_all_notifications_read() to authenticated;
grant execute on function public.sync_upcoming_session_notifications() to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.bookings enable row level security;
alter table public.booking_participants enable row level security;
alter table public.booking_events enable row level security;
alter table public.booking_reschedule_requests enable row level security;
alter table public.notifications enable row level security;

create policy profiles_select_booking_counterpart
  on public.profiles for select
  to authenticated
  using (exists (
    select 1
    from public.bookings b
    where (b.student_id = profiles.id and b.tutor_id = (select auth.uid()))
      or (b.tutor_id = profiles.id and b.student_id = (select auth.uid()))
  ));

create policy bookings_select_participant
  on public.bookings for select
  to authenticated
  using (private.is_booking_participant(id));

create policy bookings_select_admin
  on public.bookings for select
  to authenticated
  using (private.is_admin());

create policy booking_participants_select_participant
  on public.booking_participants for select
  to authenticated
  using (private.is_booking_participant(booking_id));

create policy booking_participants_select_admin
  on public.booking_participants for select
  to authenticated
  using (private.is_admin());

create policy booking_events_select_participant
  on public.booking_events for select
  to authenticated
  using (private.is_booking_participant(booking_id));

create policy booking_events_select_admin
  on public.booking_events for select
  to authenticated
  using (private.is_admin());

create policy booking_reschedule_select_participant
  on public.booking_reschedule_requests for select
  to authenticated
  using (private.is_booking_participant(booking_id));

create policy booking_reschedule_select_admin
  on public.booking_reschedule_requests for select
  to authenticated
  using (private.is_admin());

create policy notifications_select_own
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy notifications_select_admin
  on public.notifications for select
  to authenticated
  using (private.is_admin());

create policy notifications_update_own
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

comment on table public.bookings is
  'Agreed session record. Prices and teaching-mode details are snapshots; direct writes are revoked so only RPCs change status.';
comment on function public.create_booking is
  'Server-side booking creation. Calculates price, validates availability and subject/level, and writes participants, history, and a notification atomically.';
