-- TutorConnect Phase 2: identity, roles, private contacts, catalog, and RLS.
--
-- This migration is designed for a fresh Supabase project (PostgreSQL 15+).
-- Apply it with `npx supabase db push` after linking the project. It creates:
--   * public profiles, user_roles, and profile_contacts
--   * student_profiles and the tutor_profiles draft created at signup
--   * education levels, subject categories, subjects, and tutor_subjects
--   * platform_settings
--   * private helper functions, profile-protection triggers, and the auth trigger
--   * row-level security, least-privilege grants, and safe catalog seed data
--
-- Roles are never accepted from editable user metadata beyond the two
-- self-service roles (student/tutor). Admin is granted only by a trusted
-- server-side script using the secret key.

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.app_role as enum ('student', 'tutor', 'admin');
create type public.account_status as enum ('active', 'suspended', 'deleted');
create type public.verification_status as enum ('draft', 'pending', 'verified', 'rejected');

-- ---------------------------------------------------------------------------
-- Identity and profiles
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  avatar_url text,
  preferred_language text not null default 'en',
  timezone text not null default 'Asia/Kathmandu',
  city text,
  area text,
  account_status public.account_status not null default 'active',
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_account_status_idx on public.profiles (account_status);
create index profiles_created_at_idx on public.profiles (created_at);
create index profiles_full_name_trgm_idx
  on public.profiles using gin (full_name extensions.gin_trgm_ops);

create table public.user_roles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now()
);

create index user_roles_role_idx on public.user_roles (role);

create table public.profile_contacts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  phone text check (phone is null or char_length(phone) between 7 and 20),
  phone_verified boolean not null default false,
  alternate_email text check (alternate_email is null or char_length(alternate_email) <= 254),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.education_levels (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table public.subject_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.subject_categories (id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  icon text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subjects_category_idx on public.subjects (category_id);
create index subjects_is_active_idx on public.subjects (is_active);
create index subjects_name_trgm_idx
  on public.subjects using gin (name extensions.gin_trgm_ops);

create table public.student_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  education_level_id uuid references public.education_levels (id) on delete set null,
  learning_goals text,
  preferred_language text,
  school_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tutor_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  headline text check (char_length(headline) <= 160),
  bio text check (char_length(bio) <= 4000),
  teaching_methodology text check (char_length(teaching_methodology) <= 2000),
  experience_years integer not null default 0 check (experience_years between 0 and 60),
  intro_video_url text,
  is_published boolean not null default false,
  verification_status public.verification_status not null default 'draft',
  profile_completion_pct smallint not null default 0 check (profile_completion_pct between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tutor_profiles_status_idx
  on public.tutor_profiles (verification_status, is_published);
create index tutor_profiles_experience_idx on public.tutor_profiles (experience_years);
create index tutor_profiles_created_at_idx on public.tutor_profiles (created_at);
create index tutor_profiles_headline_trgm_idx
  on public.tutor_profiles using gin (headline extensions.gin_trgm_ops);
create index tutor_profiles_bio_trgm_idx
  on public.tutor_profiles using gin (bio extensions.gin_trgm_ops);

create table public.tutor_subjects (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutor_profiles (user_id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (tutor_id, subject_id)
);

create index tutor_subjects_subject_idx on public.tutor_subjects (subject_id);

create table public.platform_settings (
  key text primary key,
  value jsonb not null,
  description text,
  is_public boolean not null default false,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Helper functions (private schema)
-- ---------------------------------------------------------------------------

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = 'admin'::public.app_role
  );
$$;

create or replace function private.is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and account_status = 'active'::public.account_status
  );
$$;

create or replace function private.is_tutor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = 'tutor'::public.app_role
  );
$$;

create or replace function private.is_student()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = 'student'::public.app_role
  );
$$;

create or replace function private.is_email_verified()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users
    where id = (select auth.uid())
      and email_confirmed_at is not null
  );
$$;

create or replace function private.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or private.is_admin() then
    return new;
  end if;

  if new.id is distinct from old.id
    or new.account_status is distinct from old.account_status
    or new.onboarding_completed_at is distinct from old.onboarding_completed_at
    or new.created_at is distinct from old.created_at then
    raise exception 'Protected profile fields cannot be changed by the account owner.';
  end if;

  return new;
end;
$$;

create or replace function private.protect_tutor_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or private.is_admin() then
    return new;
  end if;

  if new.user_id is distinct from old.user_id
    or new.verification_status is distinct from old.verification_status
    or new.is_published is distinct from old.is_published
    or new.profile_completion_pct is distinct from old.profile_completion_pct
    or new.created_at is distinct from old.created_at then
    raise exception 'Verification and publication fields are controlled by TutorConnect.';
  end if;

  return new;
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.app_role;
  v_full_name text;
  v_phone text;
  v_summary text;
  v_subject_ids jsonb;
  v_education_level_id uuid;
begin
  v_role := case
    when new.raw_user_meta_data ->> 'requested_role' = 'tutor' then 'tutor'::public.app_role
    else 'student'::public.app_role
  end;

  v_full_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Member'
  );

  if char_length(v_full_name) < 2 then
    v_full_name := 'Member';
  elsif char_length(v_full_name) > 120 then
    v_full_name := left(v_full_name, 120);
  end if;

  insert into public.profiles (id, full_name)
  values (new.id, v_full_name);

  insert into public.user_roles (user_id, role)
  values (new.id, v_role);

  v_phone := nullif(btrim(new.raw_user_meta_data ->> 'phone'), '');
  -- Auth metadata is user-controlled, so never let a bad value abort signup.
  if v_phone is not null and char_length(v_phone) not between 7 and 20 then
    v_phone := null;
  end if;
  insert into public.profile_contacts (user_id, phone)
  values (new.id, v_phone);

  if v_role = 'student'::public.app_role then
    select id
      into v_education_level_id
      from public.education_levels
      where slug = new.raw_user_meta_data ->> 'education_level_slug'
        and is_active = true
      limit 1;

    insert into public.student_profiles (user_id, education_level_id)
    values (new.id, v_education_level_id);
  else
    v_summary := nullif(btrim(new.raw_user_meta_data ->> 'profile_summary'), '');
    insert into public.tutor_profiles (user_id, bio)
    values (new.id, left(v_summary, 4000));

    v_subject_ids := coalesce(new.raw_user_meta_data -> 'subject_ids', '[]'::jsonb);

    if jsonb_typeof(v_subject_ids) = 'array' then
      insert into public.tutor_subjects (tutor_id, subject_id)
      select new.id, subjects.id
      from public.subjects
      where subjects.is_active = true
        and subjects.id::text in (
          select jsonb_array_elements_text(v_subject_ids)
        )
      on conflict (tutor_id, subject_id) do nothing;
    end if;
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create trigger profile_contacts_set_updated_at
  before update on public.profile_contacts
  for each row execute function private.set_updated_at();

create trigger student_profiles_set_updated_at
  before update on public.student_profiles
  for each row execute function private.set_updated_at();

create trigger tutor_profiles_set_updated_at
  before update on public.tutor_profiles
  for each row execute function private.set_updated_at();

create trigger subject_categories_set_updated_at
  before update on public.subject_categories
  for each row execute function private.set_updated_at();

create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute function private.set_updated_at();

create trigger platform_settings_set_updated_at
  before update on public.platform_settings
  for each row execute function private.set_updated_at();

create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function private.protect_profile_fields();

create trigger tutor_profiles_protect_fields
  before update on public.tutor_profiles
  for each row execute function private.protect_tutor_fields();

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Grants (default deny, then least privilege)
-- ---------------------------------------------------------------------------

revoke all on public.profiles from anon, authenticated;
revoke all on public.user_roles from anon, authenticated;
revoke all on public.profile_contacts from anon, authenticated;
revoke all on public.education_levels from anon, authenticated;
revoke all on public.subject_categories from anon, authenticated;
revoke all on public.subjects from anon, authenticated;
revoke all on public.student_profiles from anon, authenticated;
revoke all on public.tutor_profiles from anon, authenticated;
revoke all on public.tutor_subjects from anon, authenticated;
revoke all on public.platform_settings from anon, authenticated;

grant select (
  id, full_name, avatar_url, preferred_language, timezone, city, area,
  account_status, onboarding_completed_at, created_at, updated_at
) on public.profiles to authenticated;

grant update (
  full_name, avatar_url, preferred_language, timezone, city, area
) on public.profiles to authenticated;

grant select (user_id, role, granted_by, granted_at)
  on public.user_roles to authenticated;

grant select (user_id, phone, phone_verified, alternate_email, created_at, updated_at)
  on public.profile_contacts to authenticated;
grant update (phone, alternate_email) on public.profile_contacts to authenticated;

grant select on public.education_levels, public.subject_categories, public.subjects
  to anon, authenticated;

grant select on public.student_profiles to authenticated;
grant update (education_level_id, learning_goals, preferred_language, school_name)
  on public.student_profiles to authenticated;

grant select on public.tutor_profiles to authenticated;
grant update (headline, bio, teaching_methodology, experience_years, intro_video_url)
  on public.tutor_profiles to authenticated;

grant select on public.tutor_subjects to authenticated;

grant select (key, value, description, is_public, updated_at)
  on public.platform_settings to anon, authenticated;

revoke all on function private.set_updated_at() from public;
revoke all on function private.is_admin() from public;
revoke all on function private.is_active() from public;
revoke all on function private.is_tutor() from public;
revoke all on function private.is_student() from public;
revoke all on function private.is_email_verified() from public;
revoke all on function private.protect_profile_fields() from public;
revoke all on function private.protect_tutor_fields() from public;
revoke all on function private.handle_new_user() from public;

grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_active() to authenticated;
grant execute on function private.is_tutor() to authenticated;
grant execute on function private.is_student() to authenticated;
grant execute on function private.is_email_verified() to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.profile_contacts enable row level security;
alter table public.education_levels enable row level security;
alter table public.subject_categories enable row level security;
alter table public.subjects enable row level security;
alter table public.student_profiles enable row level security;
alter table public.tutor_profiles enable row level security;
alter table public.tutor_subjects enable row level security;
alter table public.platform_settings enable row level security;

create policy profiles_select_own_or_admin
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or private.is_admin());

create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using (
    id = (select auth.uid())
    and private.is_active()
    and private.is_email_verified()
  )
  with check (id = (select auth.uid()));

create policy user_roles_select_own_or_admin
  on public.user_roles for select
  to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

create policy profile_contacts_select_own_or_admin
  on public.profile_contacts for select
  to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

create policy profile_contacts_update_own
  on public.profile_contacts for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and private.is_active()
    and private.is_email_verified()
  )
  with check (user_id = (select auth.uid()));

create policy education_levels_read_active
  on public.education_levels for select
  to anon, authenticated
  using (is_active);

create policy education_levels_read_admin
  on public.education_levels for select
  to authenticated
  using (private.is_admin());

create policy subject_categories_read_active
  on public.subject_categories for select
  to anon, authenticated
  using (is_active);

create policy subject_categories_read_admin
  on public.subject_categories for select
  to authenticated
  using (private.is_admin());

create policy subjects_read_active
  on public.subjects for select
  to anon, authenticated
  using (is_active);

create policy subjects_read_admin
  on public.subjects for select
  to authenticated
  using (private.is_admin());

create policy student_profiles_select_own_or_admin
  on public.student_profiles for select
  to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

create policy student_profiles_update_own
  on public.student_profiles for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and private.is_student()
    and private.is_active()
    and private.is_email_verified()
  )
  with check (user_id = (select auth.uid()));

create policy tutor_profiles_select_own_or_admin
  on public.tutor_profiles for select
  to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

create policy tutor_profiles_update_own
  on public.tutor_profiles for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  )
  with check (user_id = (select auth.uid()));

create policy tutor_subjects_select_own_or_admin
  on public.tutor_subjects for select
  to authenticated
  using (tutor_id = (select auth.uid()) or private.is_admin());

create policy platform_settings_read_public
  on public.platform_settings for select
  to anon, authenticated
  using (is_public);

create policy platform_settings_read_admin
  on public.platform_settings for select
  to authenticated
  using (private.is_admin());

-- ---------------------------------------------------------------------------
-- Safe catalog and platform seed data
-- ---------------------------------------------------------------------------

insert into public.subject_categories (name, slug, description, sort_order)
values
  ('Academic', 'academic', 'School and university subjects.', 10),
  ('STEM', 'stem', 'Science, technology, engineering, and mathematics.', 20),
  ('Languages', 'languages', 'Language learning and literacy.', 30),
  ('Test Preparation', 'test-preparation', 'Exam and admission preparation.', 40),
  ('Technology', 'technology', 'Programming, computing, and digital skills.', 50),
  ('Arts & Music', 'arts-music', 'Creative and performing arts.', 60)
on conflict (slug) do nothing;

insert into public.subjects (category_id, name, slug, icon)
select categories.id, subjects.name, subjects.slug, subjects.icon
from (
  values
    ('academic', 'Mathematics', 'mathematics', 'Sigma'),
    ('stem', 'Science', 'science', 'FlaskConical'),
    ('languages', 'English', 'english', 'Languages'),
    ('technology', 'Programming', 'programming', 'Code2'),
    ('languages', 'Languages', 'languages', 'Languages'),
    ('test-preparation', 'Exam Preparation', 'exam-preparation', 'GraduationCap'),
    ('stem', 'Physics', 'physics', 'Atom'),
    ('stem', 'Chemistry', 'chemistry', 'FlaskConical'),
    ('stem', 'Biology', 'biology', 'Dna'),
    ('languages', 'Nepali', 'nepali', 'Languages'),
    ('academic', 'Social Studies', 'social-studies', 'Globe2'),
    ('technology', 'Computer Science', 'computer-science', 'Laptop')
) as subjects(category_slug, name, slug, icon)
join public.subject_categories categories on categories.slug = subjects.category_slug
on conflict (slug) do nothing;

insert into public.education_levels (name, slug, sort_order)
values
  ('Primary', 'primary', 10),
  ('Secondary', 'secondary', 20),
  ('High School', 'high-school', 30),
  ('Undergraduate', 'undergraduate', 40),
  ('Graduate', 'graduate', 50),
  ('Professional', 'professional', 60)
on conflict (slug) do nothing;

insert into public.platform_settings (key, value, description, is_public)
values
  ('site_name', '"TutorConnect"'::jsonb, 'Public site name.', true),
  ('support_email', 'null'::jsonb, 'Monitored support address; null until one is published.', true),
  ('booking_window_days', '60'::jsonb, 'How far ahead students may request a booking.', true),
  ('pending_booking_expiry_hours', '48'::jsonb, 'How long an unanswered booking request remains pending.', true),
  ('max_material_mb', '25'::jsonb, 'Maximum learning material upload size.', true),
  ('max_avatar_mb', '2'::jsonb, 'Maximum avatar image size.', true),
  ('featured_tutor_limit', '6'::jsonb, 'Maximum featured tutor cards on the landing page.', true)
on conflict (key) do nothing;

comment on table public.profiles is
  'Application identity for each auth.users row. Public reads are intentionally limited in Phase 2; public tutor discovery arrives in Phase 3.';
comment on table public.user_roles is
  'Authoritative role assignment. Never writable from the browser; admin is granted only by a trusted server-side script.';
comment on table public.profile_contacts is
  'Private contact details kept out of public profile reads.';
comment on function private.handle_new_user() is
  'Creates profile, role, contact, and student/tutor draft rows after Supabase Auth inserts a user.';
