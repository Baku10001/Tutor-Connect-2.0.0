-- TutorConnect Phase 9: administration, moderation, reports, audit trail, and
-- platform configuration.
--
-- Administrative authority is still derived from public.user_roles through
-- private.is_admin(). No browser-writable role field is introduced. Every
-- privileged mutation below is a security-definer RPC that checks the caller
-- and writes an append-only admin action record.

-- ---------------------------------------------------------------------------
-- Enums and tables
-- ---------------------------------------------------------------------------

create type public.report_target_type as enum ('user', 'review', 'booking', 'message', 'profile');
create type public.report_status as enum ('open', 'reviewing', 'resolved', 'dismissed');

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type public.report_target_type not null,
  target_id uuid not null,
  reason text not null check (char_length(btrim(reason)) between 5 and 120),
  details text check (details is null or char_length(details) <= 2000),
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id) on delete set null,
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 2000),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index content_reports_status_idx
  on public.content_reports (status, created_at desc);
create index content_reports_reporter_idx
  on public.content_reports (reporter_id, created_at desc);
create unique index content_reports_one_open_idx
  on public.content_reports (reporter_id, target_type, target_id)
  where status in ('open', 'reviewing');

create table public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(btrim(action)) between 2 and 80),
  target_type text,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index admin_actions_created_idx on public.admin_actions (created_at desc);
create index admin_actions_actor_idx on public.admin_actions (actor_id, created_at desc);

create trigger content_reports_set_updated_at
  before update on public.content_reports
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Internal helpers
-- ---------------------------------------------------------------------------

create or replace function private.require_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not private.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  return v_uid;
end;
$$;

create or replace function private.log_admin_action(
  p_actor_id uuid,
  p_action text,
  p_target_type text default null,
  p_target_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.admin_actions (actor_id, action, target_type, target_id, metadata)
  values (p_actor_id, p_action, p_target_type, p_target_id, coalesce(p_metadata, '{}'::jsonb));
$$;

-- ---------------------------------------------------------------------------
-- Dashboard and audit reads
-- ---------------------------------------------------------------------------

create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
begin
  return jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'active_users', (select count(*) from public.profiles where account_status = 'active'),
    'suspended_users', (select count(*) from public.profiles where account_status = 'suspended'),
    'new_users_30d', (
      select count(*) from public.profiles where created_at >= now() - interval '30 days'
    ),
    'tutors_pending', (
      select count(*) from public.tutor_profiles
      where verification_status = 'pending' and is_published = false
    ),
    'tutors_verified', (
      select count(*) from public.tutor_profiles where verification_status = 'verified'
    ),
    'tutors_published', (
      select count(*) from public.tutor_profiles
      where verification_status = 'verified' and is_published = true
    ),
    'total_bookings', (select count(*) from public.bookings),
    'pending_bookings', (select count(*) from public.bookings where status = 'pending'),
    'completed_bookings', (select count(*) from public.bookings where status = 'completed'),
    'total_reviews', (select count(*) from public.reviews),
    'flagged_reviews', (
      select count(*) from public.reviews where moderation_status = 'flagged'
    ),
    'open_reports', (
      select count(*) from public.content_reports where status in ('open', 'reviewing')
    ),
    'unread_admin_notifications', (
      select count(*) from public.notifications
      where user_id = v_admin and read_at is null
    )
  );
end;
$$;

create or replace function public.admin_list_audit(
  p_page integer default 1,
  p_page_size integer default 25
)
returns table (
  id uuid,
  actor_id uuid,
  actor_name text,
  action text,
  target_type text,
  target_id uuid,
  metadata jsonb,
  created_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();

  return query
  select
    a.id,
    a.actor_id,
    p.full_name,
    a.action,
    a.target_type,
    a.target_id,
    a.metadata,
    a.created_at,
    count(*) over ()
  from public.admin_actions a
  left join public.profiles p on p.id = a.actor_id
  order by a.created_at desc
  limit greatest(1, least(coalesce(p_page_size, 25), 100))
  offset (greatest(coalesce(p_page, 1), 1) - 1)
    * greatest(1, least(coalesce(p_page_size, 25), 100));
end;
$$;

-- ---------------------------------------------------------------------------
-- Tutor verification
-- ---------------------------------------------------------------------------

create or replace function public.admin_list_tutor_verifications(
  p_status text default 'pending',
  p_search text default null,
  p_page integer default 1,
  p_page_size integer default 20
)
returns table (
  tutor_id uuid,
  full_name text,
  avatar_url text,
  headline text,
  city text,
  area text,
  experience_years integer,
  verification_status public.verification_status,
  is_published boolean,
  profile_completion_pct smallint,
  submitted_at timestamptz,
  verified_at timestamptz,
  rejection_reason text,
  qualification_count bigint,
  verified_certificate_count bigint,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_status text := lower(coalesce(nullif(btrim(p_status), ''), 'pending'));
begin
  perform private.require_admin();

  if v_status not in ('all', 'draft', 'pending', 'verified', 'rejected') then
    raise exception 'Unknown verification status.';
  end if;

  return query
  select
    tp.user_id,
    p.full_name,
    p.avatar_url,
    tp.headline,
    p.city,
    p.area,
    tp.experience_years,
    tp.verification_status,
    tp.is_published,
    tp.profile_completion_pct,
    tv.submitted_at,
    tv.verified_at,
    tv.rejection_reason,
    (select count(*) from public.tutor_qualifications q where q.tutor_id = tp.user_id),
    (
      select count(*) from public.tutor_certificates c
      where c.tutor_id = tp.user_id and c.is_verified
    ),
    count(*) over ()
  from public.tutor_profiles tp
  join public.profiles p on p.id = tp.user_id
  left join public.tutor_verification tv on tv.tutor_id = tp.user_id
  where (v_status = 'all' or tp.verification_status = v_status::public.verification_status)
    and (
      p_search is null
      or btrim(p_search) = ''
      or p.full_name ilike '%' || btrim(p_search) || '%'
      or coalesce(tp.headline, '') ilike '%' || btrim(p_search) || '%'
      or coalesce(p.city, '') ilike '%' || btrim(p_search) || '%'
    )
  order by
    case when tp.verification_status = 'pending' then 0 else 1 end,
    tv.submitted_at asc nulls last,
    tp.created_at asc
  limit greatest(1, least(coalesce(p_page_size, 20), 100))
  offset (greatest(coalesce(p_page, 1), 1) - 1)
    * greatest(1, least(coalesce(p_page_size, 20), 100));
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
  where user_id = p_tutor_id;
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

-- ---------------------------------------------------------------------------
-- Credential verification
-- ---------------------------------------------------------------------------

create or replace function public.admin_set_certificate_verification(
  p_certificate_id uuid,
  p_verified boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_tutor_id uuid;
  v_title text;
begin
  select c.tutor_id, c.title
  into v_tutor_id, v_title
  from public.tutor_certificates c
  where c.id = p_certificate_id
  for update;

  if v_tutor_id is null then
    raise exception 'Certificate not found.';
  end if;

  update public.tutor_certificates
  set is_verified = coalesce(p_verified, false),
      verified_by = case when coalesce(p_verified, false) then v_admin else null end,
      verified_at = case when coalesce(p_verified, false) then now() else null end
  where id = p_certificate_id;

  perform private.notify_user(
    v_tutor_id,
    'system'::public.notification_type,
    case when coalesce(p_verified, false) then 'Certificate verified' else 'Certificate verification removed' end,
    case
      when coalesce(p_verified, false)
        then '“' || v_title || '” was checked by an administrator and is now marked verified on your public profile.'
      else '“' || v_title || '” is no longer marked verified. Review the document and contact support if this was unexpected.'
    end,
    '/tutor/profile',
    'tutor_certificate',
    p_certificate_id,
    'certificate:' || p_certificate_id::text || ':' || coalesce(p_verified, false)::text
  );

  perform private.log_admin_action(
    v_admin,
    case when coalesce(p_verified, false) then 'certificate.verified' else 'certificate.unverified' end,
    'tutor_certificate',
    p_certificate_id,
    jsonb_build_object('tutor_id', v_tutor_id, 'title', v_title)
  );

  return coalesce(p_verified, false);
end;
$$;

-- ---------------------------------------------------------------------------
-- User management
-- ---------------------------------------------------------------------------

create or replace function public.admin_list_users(
  p_search text default null,
  p_role text default null,
  p_status text default null,
  p_page integer default 1,
  p_page_size integer default 25
)
returns table (
  user_id uuid,
  full_name text,
  email text,
  role public.app_role,
  account_status public.account_status,
  city text,
  created_at timestamptz,
  onboarding_completed_at timestamptz,
  tutor_verification_status public.verification_status,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_role text := nullif(lower(btrim(coalesce(p_role, ''))), '');
  v_status text := nullif(lower(btrim(coalesce(p_status, ''))), '');
begin
  perform private.require_admin();

  if v_role is not null and v_role not in ('student', 'tutor', 'admin') then
    raise exception 'Unknown role filter.';
  end if;
  if v_status is not null and v_status not in ('active', 'suspended', 'deleted') then
    raise exception 'Unknown account status filter.';
  end if;

  return query
  select
    p.id,
    p.full_name,
    u.email::text,
    ur.role,
    p.account_status,
    p.city,
    p.created_at,
    p.onboarding_completed_at,
    tp.verification_status,
    count(*) over ()
  from public.profiles p
  join public.user_roles ur on ur.user_id = p.id
  left join auth.users u on u.id = p.id
  left join public.tutor_profiles tp on tp.user_id = p.id
  where (
      p_search is null
      or btrim(p_search) = ''
      or p.full_name ilike '%' || btrim(p_search) || '%'
      or coalesce(u.email, '') ilike '%' || btrim(p_search) || '%'
    )
    and (v_role is null or ur.role = v_role::public.app_role)
    and (v_status is null or p.account_status = v_status::public.account_status)
  order by p.created_at desc
  limit greatest(1, least(coalesce(p_page_size, 25), 100))
  offset (greatest(coalesce(p_page, 1), 1) - 1)
    * greatest(1, least(coalesce(p_page_size, 25), 100));
end;
$$;

create or replace function public.admin_set_user_status(
  p_user_id uuid,
  p_status text,
  p_reason text default null
)
returns public.account_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_status text := lower(coalesce(btrim(p_status), ''));
  v_reason text := nullif(btrim(p_reason), '');
  v_role public.app_role;
  v_next public.account_status;
begin
  if p_user_id = v_admin then
    raise exception 'Administrators cannot change their own account status here.';
  end if;
  if v_status not in ('active', 'suspended', 'deleted') then
    raise exception 'Choose active, suspended, or deleted.';
  end if;
  if v_reason is not null and char_length(v_reason) > 1000 then
    raise exception 'The reason cannot exceed 1000 characters.';
  end if;
  if v_status in ('suspended', 'deleted') and v_reason is null then
    raise exception 'Record a reason before suspending or deleting an account.';
  end if;

  select role into v_role from public.user_roles where user_id = p_user_id;
  if not found then
    raise exception 'Account not found.';
  end if;
  if v_role = 'admin'::public.app_role then
    raise exception 'Administrator accounts are managed by the trusted server bootstrap, not this screen.';
  end if;

  v_next := v_status::public.account_status;

  update public.profiles
  set account_status = v_next
  where id = p_user_id;

  perform private.notify_user(
    p_user_id,
    'account_status'::public.notification_type,
    case when v_next = 'active' then 'Account restored'
      else 'Account access changed' end,
    case when v_next = 'active'
      then 'Your account can sign in again.'
      else coalesce(v_reason, 'Your account is no longer active. Contact the platform team.') end,
    '/account',
    'profile',
    p_user_id,
    'account-status:' || p_user_id::text || ':' || v_next::text
  );

  perform private.log_admin_action(
    v_admin,
    'user.status',
    'profile',
    p_user_id,
    jsonb_build_object('status', v_next, 'reason', v_reason)
  );

  return v_next;
end;
$$;

create or replace function public.admin_set_user_role(
  p_user_id uuid,
  p_role text
)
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
  if not found then
    raise exception 'Account not found.';
  end if;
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
  end if;

  perform private.notify_user(
    p_user_id,
    'system'::public.notification_type,
    'Account role changed',
    format('Your account is now set up as a %s.', v_next),
    case when v_next = 'tutor' then '/tutor' else '/student' end,
    'profile',
    p_user_id,
    'role-change:' || p_user_id::text || ':' || v_next::text
  );

  perform private.log_admin_action(
    v_admin,
    'user.role',
    'profile',
    p_user_id,
    jsonb_build_object('from', v_current, 'to', v_next)
  );

  return v_next;
end;
$$;

-- ---------------------------------------------------------------------------
-- Subject catalogue
-- ---------------------------------------------------------------------------

create or replace function public.admin_list_subjects(
  p_search text default null,
  p_page integer default 1,
  p_page_size integer default 50
)
returns table (
  id uuid,
  category_id uuid,
  category_name text,
  name text,
  slug text,
  description text,
  is_active boolean,
  tutor_count bigint,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();

  return query
  select
    s.id,
    s.category_id,
    c.name,
    s.name,
    s.slug,
    s.description,
    s.is_active,
    (select count(*) from public.tutor_subjects ts where ts.subject_id = s.id),
    count(*) over ()
  from public.subjects s
  left join public.subject_categories c on c.id = s.category_id
  where p_search is null
    or btrim(p_search) = ''
    or s.name ilike '%' || btrim(p_search) || '%'
    or s.slug ilike '%' || btrim(p_search) || '%'
  order by coalesce(c.sort_order, 999), s.name
  limit greatest(1, least(coalesce(p_page_size, 50), 200))
  offset (greatest(coalesce(p_page, 1), 1) - 1)
    * greatest(1, least(coalesce(p_page_size, 50), 200));
end;
$$;

create or replace function public.admin_save_subject(
  p_id uuid,
  p_name text,
  p_slug text,
  p_category_id uuid,
  p_description text default null,
  p_is_active boolean default true
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_name text := nullif(btrim(p_name), '');
  v_slug text := lower(nullif(btrim(p_slug), ''));
  v_description text := nullif(btrim(p_description), '');
  v_id uuid;
begin
  if v_name is null or char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'Use a subject name between 2 and 80 characters.';
  end if;
  if v_slug is null or v_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Use a lowercase slug made of letters, numbers, and single hyphens.';
  end if;
  if v_description is not null and char_length(v_description) > 500 then
    raise exception 'Subject descriptions cannot exceed 500 characters.';
  end if;
  if p_category_id is not null and not exists (
    select 1 from public.subject_categories where id = p_category_id and is_active
  ) then
    raise exception 'Choose an active subject category.';
  end if;

  if p_id is null then
    insert into public.subjects (name, slug, category_id, description, is_active)
    values (v_name, v_slug, p_category_id, v_description, p_is_active)
    returning id into v_id;
  else
    update public.subjects
    set name = v_name,
        slug = v_slug,
        category_id = p_category_id,
        description = v_description,
        is_active = p_is_active
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'Subject not found.';
    end if;
  end if;

  perform private.log_admin_action(
    v_admin,
    case when p_id is null then 'subject.create' else 'subject.update' end,
    'subject',
    v_id,
    jsonb_build_object('name', v_name, 'slug', v_slug, 'is_active', p_is_active)
  );

  return v_id;
exception
  when unique_violation then
    raise exception 'A subject with that slug already exists.';
end;
$$;

-- ---------------------------------------------------------------------------
-- Booking monitoring
-- ---------------------------------------------------------------------------

create or replace function public.admin_list_bookings(
  p_status text default null,
  p_search text default null,
  p_page integer default 1,
  p_page_size integer default 25
)
returns table (
  id uuid,
  student_id uuid,
  student_name text,
  tutor_id uuid,
  tutor_name text,
  subject_name text,
  teaching_mode public.teaching_mode,
  starts_at timestamptz,
  ends_at timestamptz,
  status public.booking_status,
  total_price numeric,
  currency text,
  created_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_status text := nullif(lower(btrim(coalesce(p_status, ''))), '');
begin
  perform private.require_admin();

  if v_status is not null and v_status not in (
    'pending', 'accepted', 'rejected', 'cancelled', 'completed', 'rescheduled'
  ) then
    raise exception 'Unknown booking status filter.';
  end if;

  return query
  select
    b.id,
    b.student_id,
    sp.full_name,
    b.tutor_id,
    tp.full_name,
    b.subject_name,
    b.teaching_mode,
    b.starts_at,
    b.ends_at,
    b.status,
    b.total_price,
    b.currency::text,
    b.created_at,
    count(*) over ()
  from public.bookings b
  join public.profiles sp on sp.id = b.student_id
  join public.profiles tp on tp.id = b.tutor_id
  where (v_status is null or b.status = v_status::public.booking_status)
    and (
      p_search is null
      or btrim(p_search) = ''
      or sp.full_name ilike '%' || btrim(p_search) || '%'
      or tp.full_name ilike '%' || btrim(p_search) || '%'
      or b.subject_name ilike '%' || btrim(p_search) || '%'
    )
  order by b.starts_at desc
  limit greatest(1, least(coalesce(p_page_size, 25), 100))
  offset (greatest(coalesce(p_page, 1), 1) - 1)
    * greatest(1, least(coalesce(p_page_size, 25), 100));
end;
$$;

-- ---------------------------------------------------------------------------
-- Review moderation
-- ---------------------------------------------------------------------------

create or replace function public.admin_list_reviews(
  p_status text default null,
  p_page integer default 1,
  p_page_size integer default 25
)
returns table (
  id uuid,
  booking_id uuid,
  student_id uuid,
  student_name text,
  tutor_id uuid,
  tutor_name text,
  rating smallint,
  review_text text,
  moderation_status public.moderation_status,
  is_featured boolean,
  created_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_status text := nullif(lower(btrim(coalesce(p_status, ''))), '');
begin
  perform private.require_admin();

  if v_status is not null and v_status not in ('visible', 'hidden', 'flagged') then
    raise exception 'Unknown review status filter.';
  end if;

  return query
  select
    r.id,
    r.booking_id,
    r.student_id,
    sp.full_name,
    r.tutor_id,
    tp.full_name,
    r.rating,
    r.review_text,
    r.moderation_status,
    r.is_featured,
    r.created_at,
    count(*) over ()
  from public.reviews r
  join public.profiles sp on sp.id = r.student_id
  join public.profiles tp on tp.id = r.tutor_id
  where v_status is null or r.moderation_status = v_status::public.moderation_status
  order by
    case when r.moderation_status = 'flagged' then 0 else 1 end,
    r.created_at desc
  limit greatest(1, least(coalesce(p_page_size, 25), 100))
  offset (greatest(coalesce(p_page, 1), 1) - 1)
    * greatest(1, least(coalesce(p_page_size, 25), 100));
end;
$$;

create or replace function public.admin_moderate_review(
  p_review_id uuid,
  p_status text,
  p_is_featured boolean default null
)
returns public.moderation_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_status text := lower(coalesce(btrim(p_status), ''));
  v_review public.reviews%rowtype;
  v_next public.moderation_status;
begin
  if v_status not in ('visible', 'hidden', 'flagged') then
    raise exception 'Choose visible, hidden, or flagged.';
  end if;

  select * into v_review from public.reviews where id = p_review_id for update;
  if not found then
    raise exception 'Review not found.';
  end if;

  v_next := v_status::public.moderation_status;

  update public.reviews
  set moderation_status = v_next,
      moderated_by = v_admin,
      moderated_at = now(),
      is_featured = coalesce(p_is_featured, is_featured)
  where id = p_review_id;

  perform private.notify_user(
    v_review.student_id,
    'review_moderated'::public.notification_type,
    'Review moderation updated',
    case when v_next = 'visible'
      then 'Your review is visible again.'
      else 'A review you submitted was reviewed by the TutorConnect team.' end,
    '/student/bookings',
    'review',
    p_review_id,
    'review-moderation:' || p_review_id::text || ':' || v_next::text
  );

  perform private.log_admin_action(
    v_admin,
    'review.moderate',
    'review',
    p_review_id,
    jsonb_build_object('status', v_next, 'is_featured', p_is_featured)
  );

  return v_next;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reports
-- ---------------------------------------------------------------------------

create or replace function public.create_report(
  p_target_type text,
  p_target_id uuid,
  p_reason text,
  p_details text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_type text := lower(coalesce(btrim(p_target_type), ''));
  v_reason text := nullif(btrim(p_reason), '');
  v_details text := nullif(btrim(p_details), '');
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Sign in to submit a report.';
  end if;
  if not private.is_active() or not private.is_email_verified() then
    raise exception 'Verify your email and keep your account active before reporting content.';
  end if;
  if v_type not in ('user', 'review', 'booking', 'message', 'profile') then
    raise exception 'Choose a valid report type.';
  end if;
  if v_reason is null or char_length(v_reason) < 5 or char_length(v_reason) > 120 then
    raise exception 'Use a reason between 5 and 120 characters.';
  end if;
  if v_details is not null and char_length(v_details) > 2000 then
    raise exception 'Report details cannot exceed 2000 characters.';
  end if;

  insert into public.content_reports (reporter_id, target_type, target_id, reason, details)
  values (v_uid, v_type::public.report_target_type, p_target_id, v_reason, v_details)
  returning id into v_id;

  insert into public.notifications (user_id, type, title, body, href, entity_type, entity_id, dedupe_key)
  select
    ur.user_id,
    'system'::public.notification_type,
    'New content report',
    left(v_reason, 500),
    '/admin/reports',
    'report',
    v_id,
    'report:' || v_id::text
  from public.user_roles ur
  where ur.role = 'admin'::public.app_role
  on conflict do nothing;

  return v_id;
exception
  when unique_violation then
    raise exception 'You already have an open report for this item.';
end;
$$;

create or replace function public.admin_list_reports(
  p_status text default null,
  p_page integer default 1,
  p_page_size integer default 25
)
returns table (
  id uuid,
  reporter_id uuid,
  reporter_name text,
  target_type public.report_target_type,
  target_id uuid,
  reason text,
  details text,
  status public.report_status,
  resolution_note text,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_status text := nullif(lower(btrim(coalesce(p_status, ''))), '');
begin
  perform private.require_admin();

  if v_status is not null and v_status not in ('open', 'reviewing', 'resolved', 'dismissed') then
    raise exception 'Unknown report status filter.';
  end if;

  return query
  select
    r.id,
    r.reporter_id,
    p.full_name,
    r.target_type,
    r.target_id,
    r.reason,
    r.details,
    r.status,
    r.resolution_note,
    r.resolved_by,
    r.resolved_at,
    r.created_at,
    count(*) over ()
  from public.content_reports r
  join public.profiles p on p.id = r.reporter_id
  where v_status is null or r.status = v_status::public.report_status
  order by
    case when r.status = 'open' then 0 when r.status = 'reviewing' then 1 else 2 end,
    r.created_at desc
  limit greatest(1, least(coalesce(p_page_size, 25), 100))
  offset (greatest(coalesce(p_page, 1), 1) - 1)
    * greatest(1, least(coalesce(p_page_size, 25), 100));
end;
$$;

create or replace function public.admin_resolve_report(
  p_report_id uuid,
  p_status text,
  p_note text default null
)
returns public.report_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_status text := lower(coalesce(btrim(p_status), ''));
  v_note text := nullif(btrim(p_note), '');
  v_report public.content_reports%rowtype;
  v_next public.report_status;
begin
  if v_status not in ('reviewing', 'resolved', 'dismissed') then
    raise exception 'Choose reviewing, resolved, or dismissed.';
  end if;
  if v_note is not null and char_length(v_note) > 2000 then
    raise exception 'The resolution note cannot exceed 2000 characters.';
  end if;

  select * into v_report from public.content_reports where id = p_report_id for update;
  if not found then
    raise exception 'Report not found.';
  end if;

  v_next := v_status::public.report_status;

  update public.content_reports
  set status = v_next,
      resolution_note = coalesce(v_note, resolution_note),
      resolved_by = case when v_next in ('resolved', 'dismissed') then v_admin else resolved_by end,
      resolved_at = case when v_next in ('resolved', 'dismissed') then now() else resolved_at end
  where id = p_report_id;

  if v_next in ('resolved', 'dismissed') then
    perform private.notify_user(
      v_report.reporter_id,
      'system'::public.notification_type,
      case when v_next = 'resolved' then 'Report resolved' else 'Report closed' end,
      coalesce(v_note, 'The TutorConnect team finished reviewing your report.'),
      '/student/notifications',
      'report',
      p_report_id,
      'report-resolution:' || p_report_id::text || ':' || v_next::text
    );
  end if;

  perform private.log_admin_action(
    v_admin,
    'report.' || v_next,
    'report',
    p_report_id,
    jsonb_build_object('note', v_note)
  );

  return v_next;
end;
$$;

-- ---------------------------------------------------------------------------
-- Platform settings
-- ---------------------------------------------------------------------------

create or replace function public.admin_list_settings()
returns table (
  key text,
  value jsonb,
  description text,
  is_public boolean,
  updated_by uuid,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();

  return query
  select s.key, s.value, s.description, s.is_public, s.updated_by, s.updated_at
  from public.platform_settings s
  order by s.key;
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
begin
  if v_key is null or v_key !~ '^[a-z0-9_]{2,64}$' then
    raise exception 'Use a lowercase setting key with letters, numbers, and underscores.';
  end if;
  if v_description is not null and char_length(v_description) > 500 then
    raise exception 'Settings descriptions cannot exceed 500 characters.';
  end if;
  if v_key = 'support_email' and v_value is not null and jsonb_typeof(v_value) = 'string' then
    if (v_value #>> '{}') !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
      raise exception 'Enter a valid support email address or null.';
    end if;
  end if;

  update public.platform_settings
  set value = v_value,
      is_public = p_is_public,
      description = coalesce(v_description, description),
      updated_by = v_admin
  where key = v_key;

  if not found then
    raise exception 'Setting not found.';
  end if;

  perform private.log_admin_action(
    v_admin,
    'setting.update',
    'setting',
    null,
    jsonb_build_object('key', v_key, 'value', v_value, 'is_public', p_is_public)
  );

  return v_value;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke all on public.content_reports from anon, authenticated;
revoke all on public.admin_actions from anon, authenticated;

grant select on public.content_reports to authenticated;
grant select on public.admin_actions to authenticated;

revoke all on function private.require_admin() from public;
revoke all on function private.log_admin_action(uuid, text, text, uuid, jsonb) from public;
revoke all on function public.admin_dashboard_stats() from public;
revoke all on function public.admin_list_audit(integer, integer) from public;
revoke all on function public.admin_list_tutor_verifications(text, text, integer, integer) from public;
revoke all on function public.admin_review_tutor(uuid, text, text) from public;
revoke all on function public.admin_set_certificate_verification(uuid, boolean) from public;
revoke all on function public.admin_list_users(text, text, text, integer, integer) from public;
revoke all on function public.admin_set_user_status(uuid, text, text) from public;
revoke all on function public.admin_set_user_role(uuid, text) from public;
revoke all on function public.admin_list_subjects(text, integer, integer) from public;
revoke all on function public.admin_save_subject(uuid, text, text, uuid, text, boolean) from public;
revoke all on function public.admin_list_bookings(text, text, integer, integer) from public;
revoke all on function public.admin_list_reviews(text, integer, integer) from public;
revoke all on function public.admin_moderate_review(uuid, text, boolean) from public;
revoke all on function public.create_report(text, uuid, text, text) from public;
revoke all on function public.admin_list_reports(text, integer, integer) from public;
revoke all on function public.admin_resolve_report(uuid, text, text) from public;
revoke all on function public.admin_list_settings() from public;
revoke all on function public.admin_update_setting(text, jsonb, boolean, text) from public;

grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_list_audit(integer, integer) to authenticated;
grant execute on function public.admin_list_tutor_verifications(text, text, integer, integer) to authenticated;
grant execute on function public.admin_review_tutor(uuid, text, text) to authenticated;
grant execute on function public.admin_set_certificate_verification(uuid, boolean) to authenticated;
grant execute on function public.admin_list_users(text, text, text, integer, integer) to authenticated;
grant execute on function public.admin_set_user_status(uuid, text, text) to authenticated;
grant execute on function public.admin_set_user_role(uuid, text) to authenticated;
grant execute on function public.admin_list_subjects(text, integer, integer) to authenticated;
grant execute on function public.admin_save_subject(uuid, text, text, uuid, text, boolean) to authenticated;
grant execute on function public.admin_list_bookings(text, text, integer, integer) to authenticated;
grant execute on function public.admin_list_reviews(text, integer, integer) to authenticated;
grant execute on function public.admin_moderate_review(uuid, text, boolean) to authenticated;
grant execute on function public.create_report(text, uuid, text, text) to authenticated;
grant execute on function public.admin_list_reports(text, integer, integer) to authenticated;
grant execute on function public.admin_resolve_report(uuid, text, text) to authenticated;
grant execute on function public.admin_list_settings() to authenticated;
grant execute on function public.admin_update_setting(text, jsonb, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.content_reports enable row level security;
alter table public.admin_actions enable row level security;

create policy content_reports_select_own
  on public.content_reports for select
  to authenticated
  using (reporter_id = (select auth.uid()));

create policy content_reports_select_admin
  on public.content_reports for select
  to authenticated
  using (private.is_admin());

create policy admin_actions_select_admin
  on public.admin_actions for select
  to authenticated
  using (private.is_admin());

comment on table public.admin_actions is
  'Append-only administrative audit trail. Only security-definer RPCs insert; administrators can read.';
comment on table public.content_reports is
  'Private reports submitted by signed-in members. Only the reporter and administrators can read them.';
comment on function public.admin_review_tutor is
  'Approves, rejects, or resets a tutor verification request. Writes the notification, audit action, and verification timestamps atomically.';
