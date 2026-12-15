-- Phase 4/9 linter follow-up.
--
-- `db lint` flagged two variables that were assigned but never read. These
-- replacements keep the same behaviour while making the intent explicit:
--   * rescheduling re-checks that the original teaching mode still belongs to
--     the booking tutor;
--   * the admin review updates the row it locked with SELECT ... FOR UPDATE.
--
-- `create or replace function` preserves the existing owner, ACLs, and grants.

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
  if v_mode.tutor_id <> v_booking.tutor_id then
    raise exception 'The original teaching mode no longer belongs to this tutor.';
  end if;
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

create or replace function public.admin_review_tutor(
  p_tutor_id uuid,
  p_decision text,
  p_reason text default null
)
returns public.verification_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_decision text := lower(coalesce(btrim(p_decision), ''));
  v_reason text := nullif(btrim(p_reason), '');
  v_tutor public.tutor_profiles%rowtype;
  v_next public.verification_status;
begin
  if v_decision not in ('approve', 'reject', 'reset') then
    raise exception 'Choose approve, reject, or reset.';
  end if;
  if v_reason is not null and char_length(v_reason) > 1000 then
    raise exception 'The review reason cannot exceed 1000 characters.';
  end if;
  if v_decision = 'reject' and v_reason is null then
    raise exception 'Give the tutor a reason when rejecting a verification request.';
  end if;

  select * into v_tutor from public.tutor_profiles where user_id = p_tutor_id for update;
  if not found then
    raise exception 'Tutor profile not found.';
  end if;

  if v_decision = 'approve' then
    v_next := 'verified'::public.verification_status;
  elsif v_decision = 'reject' then
    v_next := 'rejected'::public.verification_status;
  else
    v_next := 'draft'::public.verification_status;
  end if;

  perform set_config('tutorconnect.system_update', 'on', true);
  update public.tutor_profiles
  set verification_status = v_next,
      is_published = case when v_next = 'verified'::public.verification_status
        then is_published else false end
  where user_id = v_tutor.user_id;
  perform set_config('tutorconnect.system_update', 'off', true);

  insert into public.tutor_verification as tv (
    tutor_id, submitted_at, verified_at, verified_by, rejection_reason, admin_notes
  )
  values (
    p_tutor_id,
    case when v_decision = 'reset' then null else coalesce(
      (select submitted_at from public.tutor_verification where tutor_id = p_tutor_id),
      now()
    ) end,
    case when v_decision = 'approve' then now() else null end,
    case when v_decision = 'approve' then v_admin else null end,
    case when v_decision = 'reject' then v_reason else null end,
    v_reason
  )
  on conflict (tutor_id) do update
    set submitted_at = case when v_decision = 'reset' then null
          else coalesce(tv.submitted_at, now()) end,
        verified_at = case when v_decision = 'approve' then now() else null end,
        verified_by = case when v_decision = 'approve' then v_admin else null end,
        rejection_reason = case when v_decision = 'reject' then v_reason else null end,
        admin_notes = v_reason,
        updated_at = now();

  perform private.notify_user(
    p_tutor_id,
    'system'::public.notification_type,
    case
      when v_decision = 'approve' then 'Tutor profile verified'
      when v_decision = 'reject' then 'Verification needs changes'
      else 'Verification reset'
    end,
    case
      when v_decision = 'approve'
        then 'Your profile passed review. Publish it when you are ready to appear in the directory.'
      when v_decision = 'reject'
        then coalesce(v_reason, 'Review the feedback, update your profile, and submit again.')
      else 'Your verification request was reset. Update your profile and submit again.'
    end,
    '/tutor/profile',
    'tutor_profile',
    p_tutor_id,
    'verification:' || p_tutor_id::text || ':' || v_next::text
  );

  perform private.log_admin_action(
    v_admin,
    'tutor.' || v_decision,
    'tutor_profile',
    p_tutor_id,
    jsonb_build_object('decision', v_decision, 'reason', v_reason, 'result', v_next)
  );

  return v_next;
end;
$$;
