-- Security and verification hardening from the d0840e0 review.
-- Applies after 20261215000200_admin_verification_detail.sql.

-- ---------------------------------------------------------------------------
-- S1: certificates are administrator-verified, immutable after review
-- ---------------------------------------------------------------------------

revoke all on public.tutor_certificates from anon, authenticated;
grant select on public.tutor_certificates to authenticated;
grant insert (
  tutor_id, qualification_id, title, issuer, issued_at, storage_path,
  file_name, mime_type, size_bytes
) on public.tutor_certificates to authenticated;
grant delete on public.tutor_certificates to authenticated;

drop policy if exists tutor_certificates_write_own on public.tutor_certificates;
create policy tutor_certificates_insert_own
  on public.tutor_certificates for insert to authenticated
  with check (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
    and is_verified = false
    and verified_by is null
    and verified_at is null
  );
create policy tutor_certificates_delete_unverified_own
  on public.tutor_certificates for delete to authenticated
  using (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
    and is_verified = false
  );

drop policy if exists certificates_owner_insert on storage.objects;
create policy certificates_owner_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  );
drop policy if exists certificates_owner_update on storage.objects;
drop policy if exists certificates_owner_delete on storage.objects;
create policy certificates_owner_delete_unverified
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.tutor_certificates c
      where c.tutor_id = (select auth.uid())
        and c.storage_path = storage.objects.name
        and c.is_verified = false
    )
  );

-- ---------------------------------------------------------------------------
-- Post-approval changes require a fresh verification review.
-- ---------------------------------------------------------------------------

create or replace function private.reset_tutor_verification(p_tutor_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform set_config('tutorconnect.system_update', 'on', true);
  update public.tutor_profiles
  set verification_status = 'draft'::public.verification_status,
      is_published = false
  where user_id = p_tutor_id
    and verification_status in (
      'verified'::public.verification_status,
      'pending'::public.verification_status
    );
  update public.tutor_verification
  set submitted_at = null,
      verified_at = null,
      verified_by = null,
      rejection_reason = null,
      updated_at = now()
  where tutor_id = p_tutor_id;
  perform set_config('tutorconnect.system_update', 'off', true);
end;
$$;

create or replace function private.protect_tutor_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_review_content_changed boolean;
begin
  if (select auth.uid()) is null
    or private.is_admin()
    or current_setting('tutorconnect.system_update', true) = 'on' then
    return new;
  end if;

  if new.user_id is distinct from old.user_id
    or new.verification_status is distinct from old.verification_status
    or new.is_published is distinct from old.is_published
    or new.profile_completion_pct is distinct from old.profile_completion_pct
    or new.created_at is distinct from old.created_at then
    raise exception 'Verification and publication fields are controlled by TutorConnect.';
  end if;

  v_review_content_changed :=
    new.headline is distinct from old.headline
    or new.bio is distinct from old.bio
    or new.teaching_methodology is distinct from old.teaching_methodology
    or new.experience_years is distinct from old.experience_years
    or new.intro_video_url is distinct from old.intro_video_url;

  if v_review_content_changed and old.verification_status in (
    'verified'::public.verification_status,
    'pending'::public.verification_status
  ) then
    new.verification_status := 'draft'::public.verification_status;
    new.is_published := false;
    update public.tutor_verification
    set submitted_at = null,
        verified_at = null,
        verified_by = null,
        rejection_reason = null,
        updated_at = now()
    where tutor_id = old.user_id;
  end if;

  return new;
end;
$$;

create or replace function private.invalidate_tutor_review_on_credential_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tutor_id uuid;
begin
  if (select auth.uid()) is null
    or private.is_admin()
    or current_setting('tutorconnect.system_update', true) = 'on' then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;

  v_tutor_id := case when tg_op = 'DELETE' then old.tutor_id else new.tutor_id end;
  perform private.reset_tutor_verification(v_tutor_id);
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists tutor_qualifications_require_rereview on public.tutor_qualifications;
create trigger tutor_qualifications_require_rereview
  after insert or update or delete on public.tutor_qualifications
  for each row execute function private.invalidate_tutor_review_on_credential_change();
drop trigger if exists tutor_certificates_require_rereview on public.tutor_certificates;
create trigger tutor_certificates_require_rereview
  after insert or update or delete on public.tutor_certificates
  for each row execute function private.invalidate_tutor_review_on_credential_change();

-- ---------------------------------------------------------------------------
-- B9: role demotion also removes discovery/bookability eligibility.
-- ---------------------------------------------------------------------------

create or replace function private.is_verified_tutor(p_tutor_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tutor_profiles tp
    join public.profiles p on p.id = tp.user_id
    join public.user_roles ur on ur.user_id = tp.user_id
    where tp.user_id = p_tutor_id
      and ur.role = 'tutor'::public.app_role
      and tp.verification_status = 'verified'::public.verification_status
      and tp.is_published = true
      and p.account_status = 'active'::public.account_status
  );
$$;

create or replace function public.admin_set_user_role(p_user_id uuid, p_role text)
returns public.app_role
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_role text := lower(coalesce(btrim(p_role), ''));
  v_current public.app_role;
  v_next public.app_role;
begin
  if v_role not in ('student', 'tutor') then
    raise exception 'Only student and tutor roles can be assigned from administration. Administrator access uses the trusted server bootstrap.';
  end if;
  if p_user_id = v_admin then
    raise exception 'Use the trusted server bootstrap to change your own administrator access.';
  end if;

  select role into v_current from public.user_roles where user_id = p_user_id for update;
  if not found then raise exception 'Account not found.'; end if;
  if v_current = 'admin'::public.app_role then
    raise exception 'Administrator access cannot be edited from this screen.';
  end if;

  v_next := v_role::public.app_role;
  update public.user_roles set role = v_next where user_id = p_user_id;

  if v_next = 'tutor'::public.app_role then
    insert into public.tutor_profiles (user_id) values (p_user_id)
    on conflict (user_id) do nothing;
  else
    insert into public.student_profiles (user_id) values (p_user_id)
    on conflict (user_id) do nothing;
    perform set_config('tutorconnect.system_update', 'on', true);
    update public.tutor_profiles
    set is_published = false,
        verification_status = 'draft'::public.verification_status
    where user_id = p_user_id;
    update public.tutor_verification
    set submitted_at = null, verified_at = null, verified_by = null,
        updated_at = now()
    where tutor_id = p_user_id;
    perform set_config('tutorconnect.system_update', 'off', true);
  end if;

  perform private.notify_user(
    p_user_id, 'system'::public.notification_type, 'Account role changed',
    format('Your account is now set up as a %s.', v_next),
    case when v_next = 'tutor' then '/tutor' else '/student' end,
    'profile', p_user_id,
    'role-change:' || p_user_id::text || ':' || v_next::text
  );
  perform private.log_admin_action(
    v_admin, 'user.role', 'profile', p_user_id,
    jsonb_build_object('from', v_current, 'to', v_next)
  );
  return v_next;
end;
$$;

-- ---------------------------------------------------------------------------
-- S2: student ids are no longer available from generic review table reads.
-- ---------------------------------------------------------------------------

revoke select on public.reviews from anon, authenticated;
grant select (id, booking_id, tutor_id, rating, review_text, is_featured,
  moderation_status, moderated_by, moderated_at, created_at, updated_at)
  on public.reviews to authenticated;

create or replace function public.get_tutor_review_records(p_tutor_id uuid)
returns table (
  id uuid,
  booking_id uuid,
  student_id uuid,
  tutor_id uuid,
  rating smallint,
  review_text text,
  moderation_status public.moderation_status,
  is_featured boolean,
  created_at timestamptz,
  student_name text,
  student_avatar_url text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null
    or (select auth.uid()) <> p_tutor_id
    or not private.is_tutor() then
    raise exception 'Only the tutor can view their review records.';
  end if;

  return query
  select r.id, r.booking_id, r.student_id, r.tutor_id, r.rating,
    r.review_text, r.moderation_status, r.is_featured, r.created_at,
    p.full_name, p.avatar_url
  from public.reviews r
  join public.profiles p on p.id = r.student_id
  where r.tutor_id = p_tutor_id
  order by r.created_at desc;
end;
$$;

-- ---------------------------------------------------------------------------
-- S2: conversations can only be opened with a verified tutor or an eligible
-- booking counterpart; counterpart profile reads are restricted likewise.
-- ---------------------------------------------------------------------------

create or replace function private.has_app_role(p_user_id uuid, p_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = p_user_id and ur.role = p_role
  );
$$;

create or replace function public.get_or_create_conversation(
  p_tutor_id uuid,
  p_booking_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_booking public.bookings%rowtype;
  v_conversation_id uuid;
begin
  if v_uid is null or not private.is_student() then
    raise exception 'Only a student account can start a conversation with a tutor.';
  end if;
  if not private.is_active() or not private.is_email_verified() then
    raise exception 'Verify your email before messaging a tutor.';
  end if;
  if p_tutor_id = v_uid then raise exception 'You cannot start a conversation with yourself.'; end if;
  if not exists (
    select 1 from public.profiles p
    join public.user_roles ur on ur.user_id = p.id
    where p.id = p_tutor_id
      and p.account_status = 'active'::public.account_status
      and ur.role = 'tutor'::public.app_role
  ) then
    raise exception 'This tutor account is not available for messaging.';
  end if;

  if p_booking_id is not null then
    select * into v_booking from public.bookings where id = p_booking_id;
    if not found then raise exception 'Booking not found.'; end if;
    if v_booking.student_id <> v_uid or v_booking.tutor_id <> p_tutor_id then
      raise exception 'That booking does not belong to this student and tutor.';
    end if;
    if v_booking.status not in ('accepted', 'rescheduled', 'completed') then
      raise exception 'Messaging from a booking requires an accepted or completed session.';
    end if;
  elsif not private.is_verified_tutor(p_tutor_id) and not exists (
    select 1 from public.bookings b
    where b.student_id = v_uid and b.tutor_id = p_tutor_id
      and b.status in ('accepted', 'rescheduled', 'completed')
  ) then
    raise exception 'Start a conversation only with a verified tutor or an eligible booking counterpart.';
  end if;

  insert into public.conversations as conversation (student_id, tutor_id, booking_id)
  values (v_uid, p_tutor_id, p_booking_id)
  on conflict (student_id, tutor_id) do update
    set booking_id = coalesce(excluded.booking_id, conversation.booking_id)
  returning id into v_conversation_id;

  insert into public.conversation_participants (conversation_id, user_id)
  values (v_conversation_id, v_uid), (v_conversation_id, p_tutor_id)
  on conflict (conversation_id, user_id) do nothing;
  return v_conversation_id;
end;
$$;

drop policy if exists profiles_select_conversation_counterpart on public.profiles;
create policy profiles_select_conversation_counterpart
  on public.profiles for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.student_id = profiles.id
        and c.tutor_id = (select auth.uid())
        and private.has_app_role(profiles.id, 'student'::public.app_role)
        and private.is_tutor()
    )
    or exists (
      select 1 from public.conversations c
      where c.tutor_id = profiles.id
        and c.student_id = (select auth.uid())
        and private.has_app_role(profiles.id, 'tutor'::public.app_role)
        and (
          private.is_verified_tutor(profiles.id)
          or exists (
            select 1 from public.bookings b
            where b.student_id = c.student_id and b.tutor_id = c.tutor_id
              and b.status in ('accepted', 'rescheduled', 'completed')
          )
        )
    )
  );

-- ---------------------------------------------------------------------------
-- S3: active-account enforcement at mutation boundaries and policy level.
-- ---------------------------------------------------------------------------

create or replace function private.require_active_mutation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Trusted maintenance jobs run without an end-user auth.uid().
  if (select auth.uid()) is not null and not private.is_active() then
    raise exception 'An active account is required for this change.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists bookings_require_active_mutation on public.bookings;
create trigger bookings_require_active_mutation
  before insert or update or delete on public.bookings
  for each row execute function private.require_active_mutation();
drop trigger if exists reschedules_require_active_mutation on public.booking_reschedule_requests;
create trigger reschedules_require_active_mutation
  before insert or update or delete on public.booking_reschedule_requests
  for each row execute function private.require_active_mutation();
drop trigger if exists classrooms_require_active_mutation on public.classrooms;
create trigger classrooms_require_active_mutation
  before insert or update or delete on public.classrooms
  for each row execute function private.require_active_mutation();
drop trigger if exists reviews_require_active_mutation on public.reviews;
create trigger reviews_require_active_mutation
  before insert or update or delete on public.reviews
  for each row execute function private.require_active_mutation();

drop policy if exists submissions_update_student on public.assignment_submissions;
create policy submissions_update_student
  on public.assignment_submissions for update to authenticated
  using (
    student_id = (select auth.uid())
    and private.is_student()
    and private.is_active()
    and private.is_email_verified()
    and status in ('submitted'::public.submission_status, 'returned'::public.submission_status)
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id
        and a.student_id = (select auth.uid())
        and a.status = 'published'::public.assignment_status
    )
  )
  with check (
    student_id = (select auth.uid())
    and private.is_student()
    and private.is_active()
    and private.is_email_verified()
    and status = 'submitted'::public.submission_status
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id
        and a.student_id = (select auth.uid())
        and a.status = 'published'::public.assignment_status
    )
  );

drop policy if exists student_materials_write_tutor on public.student_materials;
create policy student_materials_write_tutor
  on public.student_materials for insert to authenticated
  with check (
    shared_by = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
    and exists (
      select 1 from public.learning_materials m
      where m.id = material_id and m.tutor_id = (select auth.uid())
    )
    and private.teaches_student((select auth.uid()), student_id)
  );
drop policy if exists student_materials_delete_tutor on public.student_materials;
create policy student_materials_delete_tutor
  on public.student_materials for delete to authenticated
  using (
    private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
    and exists (
      select 1 from public.learning_materials m
      where m.id = material_id and m.tutor_id = (select auth.uid())
    )
  );
drop policy if exists submissions_update_tutor on public.assignment_submissions;
create policy submissions_update_tutor
  on public.assignment_submissions for update to authenticated
  using (
    private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id and a.tutor_id = (select auth.uid())
    )
  )
  with check (
    private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
    and student_id = (
      select a.student_id from public.assignments a
      where a.id = assignment_id and a.tutor_id = (select auth.uid())
    )
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id and a.tutor_id = (select auth.uid())
    )
  );
drop policy if exists tutor_subject_levels_delete_own on public.tutor_subject_levels;
create policy tutor_subject_levels_delete_own
  on public.tutor_subject_levels for delete to authenticated
  using (exists (
    select 1 from public.tutor_subjects ts
    where ts.id = tutor_subject_id
      and ts.tutor_id = (select auth.uid())
      and private.is_tutor()
      and private.is_active()
      and private.is_email_verified()
  ));

-- ---------------------------------------------------------------------------
-- Review submission hardening and settings validation.
-- ---------------------------------------------------------------------------

create or replace function private.protect_submission_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if private.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if v_uid is null or new.student_id <> v_uid then
      raise exception 'Only the assigned student can submit this assignment.';
    end if;
    new.submitted_at := now();
    new.score := null;
    new.feedback := null;
    new.graded_by := null;
    new.graded_at := null;
    new.status := 'submitted'::public.submission_status;
    return new;
  end if;

  if v_uid = old.student_id then
    if new.assignment_id <> old.assignment_id or new.student_id <> old.student_id then
      raise exception 'A submission cannot be moved to another assignment or student.';
    end if;
    new.submitted_at := now();
    new.score := old.score;
    new.feedback := old.feedback;
    new.graded_by := old.graded_by;
    new.graded_at := old.graded_at;
    new.status := 'submitted'::public.submission_status;
  elsif exists (
    select 1 from public.assignments a
    where a.id = old.assignment_id and a.tutor_id = v_uid
  ) then
    if new.content is distinct from old.content
      or new.attachment_path is distinct from old.attachment_path
      or new.submitted_at is distinct from old.submitted_at
      or new.assignment_id <> old.assignment_id
      or new.student_id <> old.student_id then
      raise exception 'Tutors may only grade a submission, not change the student work.';
    end if;
  else
    raise exception 'Not allowed to change this submission.';
  end if;
  return new;
end;
$$;

create or replace function private.booking_setting_int(p_key text, p_default integer)
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_text text;
begin
  select value #>> '{}' into v_text
  from public.platform_settings where key = p_key;
  if v_text is null or v_text !~ '^-?[0-9]+$' then return p_default; end if;
  begin
    return v_text::integer;
  exception when numeric_value_out_of_range then
    return p_default;
  end;
end;
$$;

create or replace function public.admin_update_setting(
  p_key text,
  p_value jsonb,
  p_is_public boolean,
  p_description text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_key text := btrim(p_key);
  v_description text := nullif(btrim(p_description), '');
  v_value jsonb := p_value;
  v_number numeric;
  v_min numeric;
  v_max numeric;
  v_text text;
begin
  if v_key is null or v_key !~ '^[a-z0-9_]{2,64}$' then
    raise exception 'Use a lowercase setting key with letters, numbers, and underscores.';
  end if;
  if v_description is not null and char_length(v_description) > 500 then
    raise exception 'Settings descriptions cannot exceed 500 characters.';
  end if;

  if v_key in (
    'booking_window_days', 'pending_booking_expiry_hours', 'pending_booking_limit',
    'max_material_mb', 'max_avatar_mb', 'featured_tutor_limit'
  ) then
    if jsonb_typeof(v_value) not in ('number', 'string')
      or (v_value #>> '{}') !~ '^[0-9]+$' then
      raise exception 'This setting must be a positive whole number.';
    end if;
    v_number := (v_value #>> '{}')::numeric;
    v_min := 1;
    v_max := case v_key
      when 'booking_window_days' then 365
      when 'pending_booking_expiry_hours' then 720
      when 'pending_booking_limit' then 50
      when 'max_material_mb' then 1024
      when 'max_avatar_mb' then 100
      when 'featured_tutor_limit' then 50
      else 1000 end;
    if v_number < v_min or v_number > v_max then
      raise exception 'The value for % must be between % and %.', v_key, v_min, v_max;
    end if;
    v_value := to_jsonb(v_number::integer);
  elsif v_key = 'support_email' then
    if v_value <> 'null'::jsonb then
      if jsonb_typeof(v_value) <> 'string'
        or (v_value #>> '{}') !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
        raise exception 'Enter a valid support email address or null.';
      end if;
    end if;
  elsif v_key = 'site_name' then
    if jsonb_typeof(v_value) <> 'string' or char_length(btrim(v_value #>> '{}')) not between 2 and 120 then
      raise exception 'The site name must contain between 2 and 120 characters.';
    end if;
  end if;

  update public.platform_settings
  set value = v_value, is_public = p_is_public,
      description = coalesce(v_description, description), updated_by = v_admin
  where key = v_key;
  if not found then raise exception 'Setting not found.'; end if;

  perform private.log_admin_action(
    v_admin, 'setting.update', 'setting', null,
    jsonb_build_object('key', v_key, 'value', v_value, 'is_public', p_is_public)
  );
  return v_value;
end;
$$;

insert into public.platform_settings (key, value, description, is_public)
values ('pending_booking_limit', '5'::jsonb,
  'Maximum number of active pending booking requests per student.', false)
on conflict (key) do nothing;

-- Explicitly remove legacy direct grants from the sensitive RPCs. Keep intended
-- authenticated access only where the function's own checks authorize it.
revoke all on function public.expire_pending_bookings() from public, anon, authenticated;
grant execute on function public.expire_pending_bookings() to service_role;
revoke all on function public.get_tutor_review_records(uuid) from public, anon, authenticated;
grant execute on function public.get_tutor_review_records(uuid) to authenticated;
revoke all on function public.admin_get_tutor_verification_detail(uuid) from public, anon, authenticated;
grant execute on function public.admin_get_tutor_verification_detail(uuid) to authenticated;
revoke all on function private.reset_tutor_verification(uuid) from public, anon, authenticated;
revoke all on function private.invalidate_tutor_review_on_credential_change() from public, anon, authenticated;
revoke all on function private.require_active_mutation() from public, anon, authenticated;
revoke all on function private.has_app_role(uuid, public.app_role) from public, anon, authenticated;
grant execute on function private.has_app_role(uuid, public.app_role) to authenticated;
revoke all on function private.protect_submission_fields() from public, anon, authenticated;
revoke all on function private.notify_user(
  uuid, public.notification_type, text, text, text, text, uuid, text
) from public, anon, authenticated;
revoke all on function private.validate_booking_duration(uuid, integer) from public, anon, authenticated;
revoke all on function private.can_access_conversation(uuid) from public, anon, authenticated;
grant execute on function private.can_access_conversation(uuid) to authenticated;
revoke all on function private.classroom_booking(uuid) from public, anon, authenticated;

-- Legacy projects may have granted anon directly to every function. Remove
-- those direct grants globally, then restore only the explicitly public read
-- endpoints and the RLS helper they depend on.
do $$
declare
  v_function record;
begin
  for v_function in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private')
  loop
    execute format('revoke execute on function %s from public, anon', v_function.signature);
  end loop;
end;
$$;

grant execute on function public.search_tutors(
  text, uuid, uuid, public.teaching_mode, numeric, numeric, integer, numeric,
  text, smallint, text, integer, integer, uuid[]
) to anon;
grant execute on function public.get_tutor_profile(uuid) to anon;
grant execute on function public.get_tutor_reviews(uuid, integer, integer) to anon;
grant execute on function private.is_verified_tutor(uuid) to anon, authenticated;

-- Ensure all existing public RPCs don't retain legacy direct anon grants.
revoke all on function public.get_or_create_conversation(uuid, uuid) from anon;
revoke all on function public.get_or_create_conversation(uuid, uuid) from public;
grant execute on function public.get_or_create_conversation(uuid, uuid) to authenticated;
revoke all on function public.admin_set_user_role(uuid, text) from public, anon;
grant execute on function public.admin_set_user_role(uuid, text) to authenticated;
revoke all on function public.admin_update_setting(text, jsonb, boolean, text) from public, anon;
grant execute on function public.admin_update_setting(text, jsonb, boolean, text) to authenticated;
revoke all on function private.is_verified_tutor(uuid) from public;
grant execute on function private.is_verified_tutor(uuid) to anon, authenticated;

-- Keep tutor review profile rendering working without exposing student ids to
-- generic PostgREST table reads.
comment on function public.get_tutor_review_records(uuid) is
  'Returns a tutor own-review inbox including student identity; it is not a public review endpoint.';
