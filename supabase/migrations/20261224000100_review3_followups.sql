-- Follow-up fixes for the Review 3 findings.
-- Applies after 20261221000100_email_verification_status.sql.

-- Keep reschedule proposals within the same configurable booking window as
-- new booking requests.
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
  v_window_days integer;
begin
  if v_uid is null then raise exception 'Sign in to reschedule a booking.'; end if;
  if p_proposed_starts_at is null or p_proposed_duration_minutes is null then
    raise exception 'Choose the proposed date, time, and duration.';
  end if;
  if p_proposed_starts_at <= now() then raise exception 'Choose a future time.'; end if;
  v_window_days := private.booking_setting_int('booking_window_days', 60);
  if p_proposed_starts_at > now() + make_interval(days => v_window_days) then
    raise exception 'Reschedules can be requested up to % days ahead.', v_window_days;
  end if;
  if v_reason is not null and char_length(v_reason) > 1000 then
    raise exception 'The reschedule reason cannot exceed 1000 characters.';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found.'; end if;
  if v_booking.student_id <> v_uid and v_booking.tutor_id <> v_uid then
    raise exception 'Only a booking participant can request a reschedule.';
  end if;
  if v_booking.status not in ('accepted', 'rescheduled') then
    raise exception 'Only an accepted session can be rescheduled.';
  end if;
  perform private.expire_pending_bookings_for_user(v_booking.tutor_id);
  perform private.expire_pending_bookings_for_user(v_booking.student_id);
  if v_booking.teaching_mode_id is null then
    raise exception 'The original teaching mode is unavailable. Contact support.';
  end if;
  if exists (
    select 1 from public.booking_reschedule_requests r
    where r.booking_id = p_booking_id and r.status = 'pending'
  ) then raise exception 'A reschedule request is already pending for this booking.'; end if;

  v_mode := private.validate_booking_duration(v_booking.teaching_mode_id, p_proposed_duration_minutes);
  if v_mode.tutor_id <> v_booking.tutor_id then
    raise exception 'The original teaching mode no longer belongs to this tutor.';
  end if;
  v_ends_at := p_proposed_starts_at + make_interval(mins => p_proposed_duration_minutes);
  perform private.assert_booking_slot(v_booking.tutor_id, v_booking.teaching_mode_id,
    p_proposed_starts_at, v_ends_at);
  insert into public.booking_reschedule_requests (
    booking_id, requested_by, proposed_starts_at, proposed_ends_at, reason
  ) values (
    p_booking_id, v_uid, p_proposed_starts_at, v_ends_at, v_reason
  ) returning id into v_request_id;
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

-- Re-check the window when a proposal is accepted in case the configured limit
-- changed while it was pending.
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
  v_window_days integer;
begin
  if v_uid is null then raise exception 'Sign in to respond to a reschedule request.'; end if;
  if lower(coalesce(p_action, '')) not in ('accept', 'reject') then
    raise exception 'Choose accept or reject.';
  end if;
  select * into v_request from public.booking_reschedule_requests where id = p_request_id for update;
  if not found then raise exception 'Reschedule request not found.'; end if;
  if v_request.status <> 'pending' then raise exception 'This reschedule request has already been answered.'; end if;
  if v_request.requested_by = v_uid then raise exception 'The requester cannot respond to their own reschedule request.'; end if;
  select * into v_booking from public.bookings where id = v_request.booking_id for update;
  if not found then raise exception 'Booking not found.'; end if;
  if v_booking.student_id <> v_uid and v_booking.tutor_id <> v_uid then
    raise exception 'Only the other booking participant can respond.';
  end if;
  if v_booking.status not in ('accepted', 'rescheduled') then raise exception 'This booking is no longer active.'; end if;
  perform private.expire_pending_bookings_for_user(v_booking.tutor_id);
  perform private.expire_pending_bookings_for_user(v_booking.student_id);

  if lower(p_action) = 'accept' then
    if v_booking.teaching_mode_id is null then raise exception 'The original teaching mode is unavailable.'; end if;
    if v_request.proposed_starts_at <= now() then raise exception 'A reschedule must start in the future.'; end if;
    v_window_days := private.booking_setting_int('booking_window_days', 60);
    if v_request.proposed_starts_at > now() + make_interval(days => v_window_days) then
      raise exception 'Reschedules can be accepted up to % days ahead.', v_window_days;
    end if;
    perform private.assert_booking_slot(v_booking.tutor_id, v_booking.teaching_mode_id,
      v_request.proposed_starts_at, v_request.proposed_ends_at);
    v_duration := (extract(epoch from (v_request.proposed_ends_at - v_request.proposed_starts_at)) / 60)::integer;
    v_mode := private.validate_booking_duration(v_booking.teaching_mode_id, v_duration);
    if v_mode.tutor_id <> v_booking.tutor_id then raise exception 'The original teaching mode is unavailable.'; end if;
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

-- Message timestamps are system-owned, not client-provided.
create or replace function private.stamp_message_timestamps()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.created_at := now();
  new.read_at := null;
  return new;
end;
$$;

create trigger messages_stamp_timestamps
  before insert on public.messages
  for each row execute function private.stamp_message_timestamps();

-- Store canonical SPA links in new-message notifications at the source.
create or replace function private.handle_new_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conversation public.conversations%rowtype;
  v_other uuid;
  v_preview text;
begin
  if not exists (
    select 1 from public.conversation_participants cp
    where cp.conversation_id = new.conversation_id and cp.user_id = new.sender_id
  ) then
    raise exception 'Only conversation participants can send messages.';
  end if;

  select * into v_conversation from public.conversations where id = new.conversation_id;
  if not found then raise exception 'Conversation not found.'; end if;

  v_preview := case
    when new.content is not null and char_length(btrim(new.content)) > 0
      then left(btrim(new.content), 160)
    when new.attachment_name is not null then left('Attachment: ' || new.attachment_name, 160)
    else 'New message'
  end;

  update public.conversations
  set last_message_at = new.created_at,
      last_message_preview = v_preview
  where id = new.conversation_id;

  update public.conversation_participants
  set last_read_at = new.created_at
  where conversation_id = new.conversation_id and user_id = new.sender_id;

  v_other := case when v_conversation.student_id = new.sender_id
    then v_conversation.tutor_id else v_conversation.student_id end;

  perform private.notify_user(
    v_other,
    'new_message'::public.notification_type,
    'New message',
    v_preview,
    '/messages?conversation=' || new.conversation_id::text,
    'conversation',
    new.conversation_id,
    'message:' || new.conversation_id::text
  );

  return new;
end;
$$;
