-- TutorConnect Phase 3: tutor profiles, qualifications, services, discovery,
-- favourites, and private verification documents.
--
-- Apply after 20261213000100_phase2_auth.sql. This migration assumes a fresh
-- Supabase project where the Phase 2 security model is already installed.

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.teaching_mode as enum ('online', 'in_person');

-- ---------------------------------------------------------------------------
-- Tutor profile, verification, and derived statistics
-- ---------------------------------------------------------------------------

create table public.tutor_verification (
  tutor_id uuid primary key references public.tutor_profiles (user_id) on delete cascade,
  submitted_at timestamptz,
  verified_at timestamptz,
  verified_by uuid references public.profiles (id) on delete set null,
  rejection_reason text,
  admin_notes text,
  updated_at timestamptz not null default now()
);

create table public.tutor_stats (
  tutor_id uuid primary key references public.tutor_profiles (user_id) on delete cascade,
  average_rating numeric(3, 2) not null default 0 check (average_rating between 0 and 5),
  review_count integer not null default 0 check (review_count >= 0),
  completed_sessions integer not null default 0 check (completed_sessions >= 0),
  total_students integer not null default 0 check (total_students >= 0),
  updated_at timestamptz not null default now()
);

create index tutor_stats_rating_idx on public.tutor_stats (average_rating desc);

create table public.tutor_qualifications (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutor_profiles (user_id) on delete cascade,
  institution text not null check (char_length(btrim(institution)) between 2 and 160),
  qualification text not null check (char_length(btrim(qualification)) between 2 and 160),
  field_of_study text check (field_of_study is null or char_length(field_of_study) <= 160),
  start_year integer check (start_year is null or start_year between 1950 and 2100),
  end_year integer check (end_year is null or end_year between 1950 and 2100),
  description text check (description is null or char_length(description) <= 2000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_year is null or end_year is null or end_year >= start_year)
);

create index tutor_qualifications_tutor_idx
  on public.tutor_qualifications (tutor_id, sort_order);

create table public.tutor_certificates (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutor_profiles (user_id) on delete cascade,
  qualification_id uuid references public.tutor_qualifications (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 2 and 160),
  issuer text check (issuer is null or char_length(issuer) <= 160),
  issued_at date,
  storage_path text not null,
  file_name text not null,
  mime_type text not null check (mime_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  is_verified boolean not null default false,
  verified_by uuid references public.profiles (id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index tutor_certificates_tutor_idx on public.tutor_certificates (tutor_id);

-- ---------------------------------------------------------------------------
-- Subjects and education levels
-- ---------------------------------------------------------------------------

create table public.tutor_subject_levels (
  tutor_subject_id uuid not null references public.tutor_subjects (id) on delete cascade,
  education_level_id uuid not null references public.education_levels (id) on delete cascade,
  primary key (tutor_subject_id, education_level_id)
);

create index tutor_subject_levels_level_idx
  on public.tutor_subject_levels (education_level_id);

-- ---------------------------------------------------------------------------
-- Teaching modes, service areas, availability
-- ---------------------------------------------------------------------------

create table public.teaching_modes (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutor_profiles (user_id) on delete cascade,
  mode public.teaching_mode not null,
  is_enabled boolean not null default false,
  hourly_rate numeric(10, 2) check (hourly_rate is null or hourly_rate > 0),
  currency char(3) not null default 'NPR',
  default_duration_minutes integer not null default 60
    check (default_duration_minutes between 30 and 240),
  min_duration_minutes integer not null default 30
    check (min_duration_minutes between 30 and 240),
  max_duration_minutes integer not null default 120
    check (max_duration_minutes between 30 and 240),
  duration_step_minutes integer not null default 30
    check (duration_step_minutes between 15 and 120),
  online_description text
    check (online_description is null or char_length(online_description) <= 2000),
  max_students_per_session integer not null default 1
    check (max_students_per_session between 1 and 20),
  travel_available boolean not null default false,
  student_visits boolean not null default false,
  external_meeting_allowed boolean not null default true,
  max_travel_km numeric(6, 2) check (max_travel_km is null or max_travel_km > 0),
  travel_fee numeric(10, 2) not null default 0 check (travel_fee >= 0),
  service_area_notes text
    check (service_area_notes is null or char_length(service_area_notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tutor_id, mode),
  check (min_duration_minutes <= default_duration_minutes),
  check (default_duration_minutes <= max_duration_minutes),
  check (not is_enabled or hourly_rate is not null)
);

create index teaching_modes_lookup_idx
  on public.teaching_modes (tutor_id, mode, is_enabled);
create index teaching_modes_rate_idx on public.teaching_modes (hourly_rate);

create table public.tutor_service_areas (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutor_profiles (user_id) on delete cascade,
  teaching_mode_id uuid not null references public.teaching_modes (id) on delete cascade,
  city text not null check (char_length(btrim(city)) between 2 and 120),
  area text check (area is null or char_length(area) <= 160),
  radius_km numeric(6, 2) check (radius_km is null or radius_km > 0),
  travel_fee numeric(10, 2) not null default 0 check (travel_fee >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index tutor_service_areas_unique_idx
  on public.tutor_service_areas (teaching_mode_id, lower(city), coalesce(lower(area), ''));
create index tutor_service_areas_location_idx
  on public.tutor_service_areas (city, area);

create table public.tutor_availability (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutor_profiles (user_id) on delete cascade,
  teaching_mode_id uuid not null references public.teaching_modes (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  timezone text not null default 'Asia/Kathmandu',
  valid_from date,
  valid_to date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time),
  check (valid_to is null or valid_from is null or valid_to >= valid_from)
);

create index tutor_availability_lookup_idx
  on public.tutor_availability (tutor_id, teaching_mode_id, day_of_week);
create index tutor_availability_active_idx on public.tutor_availability (is_active);

create table public.tutor_unavailability (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutor_profiles (user_id) on delete cascade,
  teaching_mode_id uuid references public.teaching_modes (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text check (reason is null or char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index tutor_unavailability_lookup_idx
  on public.tutor_unavailability (tutor_id, starts_at, ends_at);

create table public.favourites (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (student_id, tutor_id),
  check (student_id <> tutor_id)
);

create index favourites_tutor_idx on public.favourites (tutor_id);

-- ---------------------------------------------------------------------------
-- Profile protection and completion (replace Phase 2 functions)
-- ---------------------------------------------------------------------------

create or replace function private.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null
    or private.is_admin()
    or current_setting('tutorconnect.system_update', true) = 'on' then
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

  return new;
end;
$$;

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
    where tp.user_id = p_tutor_id
      and tp.verification_status = 'verified'::public.verification_status
      and tp.is_published = true
      and p.account_status = 'active'::public.account_status
  );
$$;

create or replace function private.compute_tutor_completion(p_tutor_id uuid)
returns smallint
language sql
stable
security definer
set search_path = ''
as $$
  select least(100, (
    case when tp.headline is not null and char_length(btrim(tp.headline)) >= 10 then 15 else 0 end
    + case when tp.bio is not null and char_length(btrim(tp.bio)) >= 100 then 15 else 0 end
    + case when tp.experience_years > 0 then 10 else 0 end
    + case when (select count(*) from public.tutor_qualifications q where q.tutor_id = tp.user_id) > 0 then 15 else 0 end
    + case when (select count(*) from public.tutor_subjects ts where ts.tutor_id = tp.user_id) > 0 then 10 else 0 end
    + case when exists (
        select 1 from public.teaching_modes tm
        where tm.tutor_id = tp.user_id and tm.is_enabled and tm.hourly_rate is not null
      ) then 15 else 0 end
    + case when exists (
        select 1 from public.tutor_availability av
        where av.tutor_id = tp.user_id and av.is_active
      ) then 10 else 0 end
    + case when p.city is not null or p.area is not null then 10 else 0 end
  ))::smallint
  from public.tutor_profiles tp
  join public.profiles p on p.id = tp.user_id
  where tp.user_id = p_tutor_id;
$$;

create or replace function private.recalc_tutor_completion(p_tutor_id uuid)
returns smallint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pct smallint;
begin
  select private.compute_tutor_completion(p_tutor_id) into v_pct;
  v_pct := coalesce(v_pct, 0);

  perform set_config('tutorconnect.system_update', 'on', true);
  update public.tutor_profiles
  set profile_completion_pct = v_pct
  where user_id = p_tutor_id
    and profile_completion_pct is distinct from v_pct;
  perform set_config('tutorconnect.system_update', 'off', true);

  return v_pct;
end;
$$;

create or replace function private.sync_tutor_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tutor_id uuid;
begin
  if pg_trigger_depth() > 1 then
    return coalesce(new, old);
  end if;

  if tg_op = 'DELETE' then
    v_tutor_id := old.tutor_id;
  elsif tg_table_name = 'tutor_profiles' then
    v_tutor_id := new.user_id;
  elsif tg_table_name = 'profiles' then
    v_tutor_id := new.id;
    if not exists (select 1 from public.tutor_profiles tp where tp.user_id = v_tutor_id) then
      return new;
    end if;
  else
    v_tutor_id := new.tutor_id;
  end if;

  if v_tutor_id is not null then
    perform private.recalc_tutor_completion(v_tutor_id);
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists profiles_sync_tutor_completion on public.profiles;
create trigger profiles_sync_tutor_completion
  after update of city, area on public.profiles
  for each row execute function private.sync_tutor_completion();

drop trigger if exists tutor_profiles_sync_completion on public.tutor_profiles;
create trigger tutor_profiles_sync_completion
  after update of headline, bio, experience_years on public.tutor_profiles
  for each row execute function private.sync_tutor_completion();

drop trigger if exists tutor_qualifications_sync_completion on public.tutor_qualifications;
create trigger tutor_qualifications_sync_completion
  after insert or update or delete on public.tutor_qualifications
  for each row execute function private.sync_tutor_completion();

drop trigger if exists tutor_subjects_sync_completion on public.tutor_subjects;
create trigger tutor_subjects_sync_completion
  after insert or delete on public.tutor_subjects
  for each row execute function private.sync_tutor_completion();

drop trigger if exists teaching_modes_sync_completion on public.teaching_modes;
create trigger teaching_modes_sync_completion
  after insert or update or delete on public.teaching_modes
  for each row execute function private.sync_tutor_completion();

drop trigger if exists tutor_availability_sync_completion on public.tutor_availability;
create trigger tutor_availability_sync_completion
  after insert or update or delete on public.tutor_availability
  for each row execute function private.sync_tutor_completion();

create or replace function private.init_tutor_rows()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.tutor_stats (tutor_id) values (new.user_id)
  on conflict (tutor_id) do nothing;
  insert into public.tutor_verification (tutor_id) values (new.user_id)
  on conflict (tutor_id) do nothing;
  return new;
end;
$$;

create trigger tutor_profiles_init_rows
  after insert on public.tutor_profiles
  for each row execute function private.init_tutor_rows();

insert into public.tutor_stats (tutor_id)
select user_id from public.tutor_profiles
on conflict (tutor_id) do nothing;

insert into public.tutor_verification (tutor_id)
select user_id from public.tutor_profiles
on conflict (tutor_id) do nothing;

select private.recalc_tutor_completion(user_id) from public.tutor_profiles;

-- ---------------------------------------------------------------------------
-- Updated-at triggers
-- ---------------------------------------------------------------------------

create trigger tutor_verification_set_updated_at
  before update on public.tutor_verification
  for each row execute function private.set_updated_at();
create trigger tutor_stats_set_updated_at
  before update on public.tutor_stats
  for each row execute function private.set_updated_at();
create trigger tutor_qualifications_set_updated_at
  before update on public.tutor_qualifications
  for each row execute function private.set_updated_at();
create trigger teaching_modes_set_updated_at
  before update on public.teaching_modes
  for each row execute function private.set_updated_at();
create trigger tutor_availability_set_updated_at
  before update on public.tutor_availability
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Tutor onboarding and publishing RPCs
-- ---------------------------------------------------------------------------

create or replace function public.submit_tutor_verification()
returns public.verification_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_tutor public.tutor_profiles%rowtype;
begin
  if v_uid is null or not private.is_tutor() then
    raise exception 'Only a tutor account can submit a verification request.';
  end if;
  if not private.is_active() or not private.is_email_verified() then
    raise exception 'Verify your email and keep the account active before submitting.';
  end if;

  select * into v_tutor from public.tutor_profiles where user_id = v_uid;
  if not found then
    raise exception 'Tutor profile not found.';
  end if;
  if v_tutor.verification_status = 'verified' then
    raise exception 'This tutor profile is already verified.';
  end if;
  if v_tutor.verification_status = 'pending' then
    raise exception 'This tutor profile is already under review.';
  end if;
  if v_tutor.headline is null or char_length(btrim(v_tutor.headline)) < 10 then
    raise exception 'Add a professional headline of at least 10 characters.';
  end if;
  if v_tutor.bio is null or char_length(btrim(v_tutor.bio)) < 100 then
    raise exception 'Add a biography of at least 100 characters.';
  end if;
  if v_tutor.experience_years < 1 then
    raise exception 'Add at least one year of teaching experience.';
  end if;
  if not exists (select 1 from public.tutor_qualifications q where q.tutor_id = v_uid) then
    raise exception 'Add at least one qualification.';
  end if;
  if not exists (select 1 from public.tutor_subjects ts where ts.tutor_id = v_uid) then
    raise exception 'Choose at least one subject you teach.';
  end if;
  if not exists (
    select 1 from public.teaching_modes tm
    where tm.tutor_id = v_uid and tm.is_enabled and tm.hourly_rate is not null
  ) then
    raise exception 'Enable at least one teaching mode with an hourly rate.';
  end if;
  if not exists (
    select 1 from public.tutor_availability av
    where av.tutor_id = v_uid and av.is_active
  ) then
    raise exception 'Add at least one recurring availability slot.';
  end if;

  perform set_config('tutorconnect.system_update', 'on', true);
  update public.tutor_profiles
  set verification_status = 'pending'::public.verification_status
  where user_id = v_uid;
  perform set_config('tutorconnect.system_update', 'off', true);

  insert into public.tutor_verification (tutor_id, submitted_at, rejection_reason)
  values (v_uid, now(), null)
  on conflict (tutor_id) do update
    set submitted_at = excluded.submitted_at,
        rejection_reason = null,
        updated_at = now();

  return 'pending'::public.verification_status;
end;
$$;

create or replace function public.publish_tutor_profile(p_is_published boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_tutor public.tutor_profiles%rowtype;
begin
  if v_uid is null or not private.is_tutor() then
    raise exception 'Only a tutor account can publish a tutor profile.';
  end if;
  if not private.is_active() or not private.is_email_verified() then
    raise exception 'Verify your email and keep the account active before publishing.';
  end if;

  select * into v_tutor from public.tutor_profiles where user_id = v_uid;
  if not found then
    raise exception 'Tutor profile not found.';
  end if;

  if p_is_published then
    if v_tutor.verification_status <> 'verified' then
      raise exception 'A profile can only be published after administrator verification.';
    end if;
    if v_tutor.profile_completion_pct < 80 then
      raise exception 'Complete at least 80%% of the tutor profile before publishing.';
    end if;
    if not exists (
      select 1 from public.teaching_modes tm
      where tm.tutor_id = v_uid and tm.is_enabled and tm.hourly_rate is not null
    ) then
      raise exception 'Enable at least one teaching mode with an hourly rate.';
    end if;
    if not exists (
      select 1 from public.tutor_availability av
      where av.tutor_id = v_uid and av.is_active
    ) then
      raise exception 'Add at least one recurring availability slot.';
    end if;
  end if;

  perform set_config('tutorconnect.system_update', 'on', true);
  update public.tutor_profiles
  set is_published = p_is_published
  where user_id = v_uid;
  perform set_config('tutorconnect.system_update', 'off', true);

  return p_is_published;
end;
$$;

create or replace function public.complete_student_onboarding(
  p_education_level_id uuid,
  p_learning_goals text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not private.is_student() then
    raise exception 'Only a student account can complete student onboarding.';
  end if;
  if not private.is_active() or not private.is_email_verified() then
    raise exception 'Verify your email before completing onboarding.';
  end if;
  if p_education_level_id is not null and not exists (
    select 1 from public.education_levels where id = p_education_level_id and is_active
  ) then
    raise exception 'Choose a valid education level.';
  end if;
  if p_learning_goals is not null and char_length(p_learning_goals) > 2000 then
    raise exception 'Learning goals cannot exceed 2000 characters.';
  end if;

  update public.student_profiles
  set education_level_id = p_education_level_id,
      learning_goals = nullif(btrim(p_learning_goals), '')
  where user_id = v_uid;

  perform set_config('tutorconnect.system_update', 'on', true);
  update public.profiles
  set onboarding_completed_at = coalesce(onboarding_completed_at, now())
  where id = v_uid;
  perform set_config('tutorconnect.system_update', 'off', true);
end;
$$;

create or replace function public.complete_tutor_onboarding()
returns smallint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_pct smallint;
begin
  if v_uid is null or not private.is_tutor() then
    raise exception 'Only a tutor account can complete tutor onboarding.';
  end if;
  if not private.is_active() or not private.is_email_verified() then
    raise exception 'Verify your email before completing onboarding.';
  end if;

  v_pct := private.recalc_tutor_completion(v_uid);
  if v_pct < 60 then
    raise exception 'Complete the profile basics, subjects, and at least one teaching mode first.';
  end if;

  perform set_config('tutorconnect.system_update', 'on', true);
  update public.profiles
  set onboarding_completed_at = coalesce(onboarding_completed_at, now())
  where id = v_uid;
  perform set_config('tutorconnect.system_update', 'off', true);

  return v_pct;
end;
$$;

-- ---------------------------------------------------------------------------
-- Public discovery RPC
-- ---------------------------------------------------------------------------

create or replace function public.search_tutors(
  p_query text default null,
  p_subject_id uuid default null,
  p_education_level_id uuid default null,
  p_mode public.teaching_mode default null,
  p_min_price numeric default null,
  p_max_price numeric default null,
  p_min_experience integer default null,
  p_min_rating numeric default null,
  p_city text default null,
  p_day_of_week smallint default null,
  p_sort text default 'rating',
  p_page integer default 1,
  p_page_size integer default 12,
  p_tutor_ids uuid[] default null
)
returns table (
  tutor_id uuid,
  full_name text,
  avatar_url text,
  headline text,
  city text,
  area text,
  experience_years integer,
  average_rating numeric,
  review_count integer,
  completed_sessions integer,
  online_rate numeric,
  in_person_rate numeric,
  currency text,
  subjects text[],
  levels text[],
  modes text[],
  available_days smallint[],
  profile_created_at timestamptz,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
with base as (
  select
    tp.user_id,
    p.full_name,
    p.avatar_url,
    p.city,
    p.area,
    tp.headline,
    tp.experience_years,
    tp.created_at,
    coalesce(st.average_rating, 0) as average_rating,
    coalesce(st.review_count, 0) as review_count,
    coalesce(st.completed_sessions, 0) as completed_sessions,
    om.hourly_rate as online_rate,
    pm.hourly_rate as in_person_rate,
    coalesce(om.currency, pm.currency, 'NPR')::text as currency,
    coalesce(om.is_enabled, false) as has_online,
    coalesce(pm.is_enabled, false) as has_in_person,
    case
      when p_mode = 'online'::public.teaching_mode then om.hourly_rate
      when p_mode = 'in_person'::public.teaching_mode then pm.hourly_rate
      else least(om.hourly_rate, pm.hourly_rate)
    end as comparison_rate,
    coalesce((
      select array_agg(distinct s.name order by s.name)
      from public.tutor_subjects ts
      join public.subjects s on s.id = ts.subject_id
      where ts.tutor_id = tp.user_id and s.is_active
    ), array[]::text[]) as subject_names,
    coalesce((
      select array_agg(distinct el.name order by el.name)
      from public.tutor_subjects ts
      join public.tutor_subject_levels tsl on tsl.tutor_subject_id = ts.id
      join public.education_levels el on el.id = tsl.education_level_id
      where ts.tutor_id = tp.user_id and el.is_active
    ), array[]::text[]) as level_names,
    coalesce((
      select array_agg(distinct av.day_of_week order by av.day_of_week)
      from public.tutor_availability av
      where av.tutor_id = tp.user_id and av.is_active
    ), array[]::smallint[]) as days
  from public.tutor_profiles tp
  join public.profiles p on p.id = tp.user_id
  left join public.tutor_stats st on st.tutor_id = tp.user_id
  left join public.teaching_modes om
    on om.tutor_id = tp.user_id and om.mode = 'online'::public.teaching_mode and om.is_enabled
  left join public.teaching_modes pm
    on pm.tutor_id = tp.user_id and pm.mode = 'in_person'::public.teaching_mode and pm.is_enabled
  where tp.verification_status = 'verified'::public.verification_status
    and tp.is_published = true
    and p.account_status = 'active'::public.account_status
)
select
  b.user_id,
  b.full_name,
  b.avatar_url,
  b.headline,
  b.city,
  b.area,
  b.experience_years,
  b.average_rating,
  b.review_count,
  b.completed_sessions,
  b.online_rate,
  b.in_person_rate,
  b.currency,
  b.subject_names,
  b.level_names,
  array_remove(array[
    case when b.has_online then 'online'::text end,
    case when b.has_in_person then 'in_person'::text end
  ], null::text) as modes,
  b.days,
  b.created_at,
  count(*) over () as total_count
from base b
where (
    p_query is null
    or btrim(p_query) = ''
    or b.full_name ilike '%' || btrim(p_query) || '%'
    or coalesce(b.headline, '') ilike '%' || btrim(p_query) || '%'
    or exists (
      select 1 from unnest(b.subject_names) subject_name
      where subject_name ilike '%' || btrim(p_query) || '%'
    )
  )
  and (p_subject_id is null or exists (
    select 1 from public.tutor_subjects ts
    where ts.tutor_id = b.user_id and ts.subject_id = p_subject_id
  ))
  and (p_education_level_id is null or exists (
    select 1
    from public.tutor_subjects ts
    join public.tutor_subject_levels tsl on tsl.tutor_subject_id = ts.id
    where ts.tutor_id = b.user_id
      and tsl.education_level_id = p_education_level_id
  ))
  and (p_mode is null
    or (p_mode = 'online'::public.teaching_mode and b.has_online)
    or (p_mode = 'in_person'::public.teaching_mode and b.has_in_person))
  and (p_min_price is null or b.comparison_rate >= p_min_price)
  and (p_max_price is null or b.comparison_rate <= p_max_price)
  and (p_min_experience is null or b.experience_years >= p_min_experience)
  and (p_min_rating is null or b.average_rating >= p_min_rating)
  and (p_city is null or btrim(p_city) = ''
    or coalesce(b.city, '') ilike '%' || btrim(p_city) || '%'
    or coalesce(b.area, '') ilike '%' || btrim(p_city) || '%'
    or exists (
      select 1 from public.tutor_service_areas tsa
      where tsa.tutor_id = b.user_id
        and tsa.is_active
        and (tsa.city ilike '%' || btrim(p_city) || '%'
          or coalesce(tsa.area, '') ilike '%' || btrim(p_city) || '%')
    ))
  and (p_day_of_week is null or exists (
    select 1 from public.tutor_availability av
    where av.tutor_id = b.user_id
      and av.is_active
      and av.day_of_week = p_day_of_week
  ))
  and (p_tutor_ids is null or b.user_id = any(p_tutor_ids))
order by
  case p_sort when 'rating' then b.average_rating end desc nulls last,
  case p_sort when 'experience' then b.experience_years end desc nulls last,
  case p_sort when 'price_asc' then b.comparison_rate end asc nulls last,
  case p_sort when 'price_desc' then b.comparison_rate end desc nulls last,
  case p_sort when 'newest' then b.created_at end desc nulls last,
  b.average_rating desc,
  b.created_at desc,
  b.user_id
limit greatest(1, least(coalesce(p_page_size, 12), 48))
offset (greatest(coalesce(p_page, 1), 1) - 1)
  * greatest(1, least(coalesce(p_page_size, 12), 48));
$$;

-- Public tutor detail payload. The function is security definer so the
-- directory can read the same public payload without several RLS-protected
-- round trips, but it only ever returns verified, published, active tutors and
-- never exposes certificate files, contacts, or email addresses.
create or replace function public.get_tutor_profile(p_tutor_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'tutor_id', tp.user_id,
    'full_name', p.full_name,
    'avatar_url', p.avatar_url,
    'headline', tp.headline,
    'bio', tp.bio,
    'teaching_methodology', tp.teaching_methodology,
    'experience_years', tp.experience_years,
    'intro_video_url', tp.intro_video_url,
    'city', p.city,
    'area', p.area,
    'timezone', p.timezone,
    'average_rating', coalesce(st.average_rating, 0),
    'review_count', coalesce(st.review_count, 0),
    'completed_sessions', coalesce(st.completed_sessions, 0),
    'total_students', coalesce(st.total_students, 0),
    'created_at', tp.created_at,
    'is_favourite', exists (
      select 1 from public.favourites f
      where f.student_id = (select auth.uid())
        and f.tutor_id = tp.user_id
    ),
    'qualifications', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id,
        'institution', q.institution,
        'qualification', q.qualification,
        'field_of_study', q.field_of_study,
        'start_year', q.start_year,
        'end_year', q.end_year,
        'description', q.description
      ) order by q.sort_order, q.created_at)
      from public.tutor_qualifications q
      where q.tutor_id = tp.user_id
    ), '[]'::jsonb),
    'verified_certificates', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'title', c.title,
        'issuer', c.issuer,
        'issued_at', c.issued_at
      ) order by c.issued_at desc nulls last, c.created_at)
      from public.tutor_certificates c
      where c.tutor_id = tp.user_id and c.is_verified
    ), '[]'::jsonb),
    'subjects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', ts.id,
        'subject_id', ts.subject_id,
        'name', s.name,
        'slug', s.slug,
        'icon', s.icon,
        'levels', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', el.id,
            'name', el.name,
            'slug', el.slug
          ) order by el.sort_order, el.name)
          from public.tutor_subject_levels tsl
          join public.education_levels el on el.id = tsl.education_level_id
          where tsl.tutor_subject_id = ts.id and el.is_active
        ), '[]'::jsonb)
      ) order by s.name)
      from public.tutor_subjects ts
      join public.subjects s on s.id = ts.subject_id
      where ts.tutor_id = tp.user_id and s.is_active
    ), '[]'::jsonb),
    'modes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', tm.id,
        'mode', tm.mode,
        'hourly_rate', tm.hourly_rate,
        'currency', tm.currency,
        'default_duration_minutes', tm.default_duration_minutes,
        'min_duration_minutes', tm.min_duration_minutes,
        'max_duration_minutes', tm.max_duration_minutes,
        'duration_step_minutes', tm.duration_step_minutes,
        'online_description', tm.online_description,
        'max_students_per_session', tm.max_students_per_session,
        'travel_available', tm.travel_available,
        'student_visits', tm.student_visits,
        'external_meeting_allowed', tm.external_meeting_allowed,
        'max_travel_km', tm.max_travel_km,
        'travel_fee', tm.travel_fee,
        'service_area_notes', tm.service_area_notes
      ) order by tm.mode)
      from public.teaching_modes tm
      where tm.tutor_id = tp.user_id and tm.is_enabled and tm.hourly_rate is not null
    ), '[]'::jsonb),
    'service_areas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', tsa.id,
        'teaching_mode_id', tsa.teaching_mode_id,
        'city', tsa.city,
        'area', tsa.area,
        'radius_km', tsa.radius_km,
        'travel_fee', tsa.travel_fee
      ) order by tsa.city, tsa.area)
      from public.tutor_service_areas tsa
      where tsa.tutor_id = tp.user_id and tsa.is_active
    ), '[]'::jsonb),
    'availability', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', av.id,
        'teaching_mode_id', av.teaching_mode_id,
        'day_of_week', av.day_of_week,
        'start_time', to_char(av.start_time, 'HH24:MI'),
        'end_time', to_char(av.end_time, 'HH24:MI'),
        'timezone', av.timezone,
        'valid_from', av.valid_from,
        'valid_to', av.valid_to
      ) order by av.day_of_week, av.start_time)
      from public.tutor_availability av
      where av.tutor_id = tp.user_id and av.is_active
    ), '[]'::jsonb)
  )
  from public.tutor_profiles tp
  join public.profiles p on p.id = tp.user_id
  left join public.tutor_stats st on st.tutor_id = tp.user_id
  where tp.user_id = p_tutor_id
    and tp.verification_status = 'verified'::public.verification_status
    and tp.is_published = true
    and p.account_status = 'active'::public.account_status;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke all on public.tutor_verification from anon, authenticated;
revoke all on public.tutor_stats from anon, authenticated;
revoke all on public.tutor_qualifications from anon, authenticated;
revoke all on public.tutor_certificates from anon, authenticated;
revoke all on public.tutor_subject_levels from anon, authenticated;
revoke all on public.teaching_modes from anon, authenticated;
revoke all on public.tutor_service_areas from anon, authenticated;
revoke all on public.tutor_availability from anon, authenticated;
revoke all on public.tutor_unavailability from anon, authenticated;
revoke all on public.favourites from anon, authenticated;

grant select on public.tutor_stats to anon, authenticated;
grant select on public.tutor_qualifications to anon, authenticated;
grant select on public.tutor_subjects to anon, authenticated;
grant select on public.tutor_subject_levels to anon, authenticated;
grant select on public.teaching_modes to anon, authenticated;
grant select on public.tutor_service_areas to anon, authenticated;
grant select on public.tutor_availability to anon, authenticated;

grant select on public.tutor_verification to authenticated;
grant select on public.tutor_certificates to authenticated;
grant select on public.tutor_unavailability to authenticated;
grant select on public.favourites to authenticated;

grant insert, update, delete on public.tutor_qualifications to authenticated;
grant insert, update, delete on public.tutor_certificates to authenticated;
grant insert, delete on public.tutor_subject_levels to authenticated;
grant insert, delete on public.tutor_subjects to authenticated;
grant insert, update, delete on public.teaching_modes to authenticated;
grant insert, update, delete on public.tutor_service_areas to authenticated;
grant insert, update, delete on public.tutor_availability to authenticated;
grant insert, update, delete on public.tutor_unavailability to authenticated;
grant insert, delete on public.favourites to authenticated;

grant select (
  id, full_name, avatar_url, preferred_language, timezone, city, area,
  account_status, onboarding_completed_at, created_at, updated_at
) on public.profiles to anon;
grant select on public.tutor_profiles to anon;

revoke all on function private.is_verified_tutor(uuid) from public;
revoke all on function private.compute_tutor_completion(uuid) from public;
revoke all on function private.recalc_tutor_completion(uuid) from public;
revoke all on function private.sync_tutor_completion() from public;
revoke all on function private.init_tutor_rows() from public;
revoke all on function public.submit_tutor_verification() from public;
revoke all on function public.publish_tutor_profile(boolean) from public;
revoke all on function public.complete_student_onboarding(uuid, text) from public;
revoke all on function public.complete_tutor_onboarding() from public;
revoke all on function public.search_tutors(
  text, uuid, uuid, public.teaching_mode, numeric, numeric, integer, numeric,
  text, smallint, text, integer, integer, uuid[]
) from public;
revoke all on function public.get_tutor_profile(uuid) from public;

grant execute on function private.is_verified_tutor(uuid) to anon, authenticated;
grant execute on function public.submit_tutor_verification() to authenticated;
grant execute on function public.publish_tutor_profile(boolean) to authenticated;
grant execute on function public.complete_student_onboarding(uuid, text) to authenticated;
grant execute on function public.complete_tutor_onboarding() to authenticated;
grant execute on function public.search_tutors(
  text, uuid, uuid, public.teaching_mode, numeric, numeric, integer, numeric,
  text, smallint, text, integer, integer, uuid[]
) to anon, authenticated;
grant execute on function public.get_tutor_profile(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.tutor_verification enable row level security;
alter table public.tutor_stats enable row level security;
alter table public.tutor_qualifications enable row level security;
alter table public.tutor_certificates enable row level security;
alter table public.tutor_subject_levels enable row level security;
alter table public.teaching_modes enable row level security;
alter table public.tutor_service_areas enable row level security;
alter table public.tutor_availability enable row level security;
alter table public.tutor_unavailability enable row level security;
alter table public.favourites enable row level security;

-- Public tutor visibility
create policy profiles_select_public_tutor
  on public.profiles for select
  to anon, authenticated
  using (private.is_verified_tutor(id));

create policy tutor_profiles_select_public
  on public.tutor_profiles for select
  to anon, authenticated
  using (private.is_verified_tutor(user_id));

create policy tutor_stats_select_public
  on public.tutor_stats for select
  to anon, authenticated
  using (private.is_verified_tutor(tutor_id));

create policy tutor_stats_select_own
  on public.tutor_stats for select
  to authenticated
  using (tutor_id = (select auth.uid()));

create policy tutor_qualifications_select_public
  on public.tutor_qualifications for select
  to anon, authenticated
  using (private.is_verified_tutor(tutor_id));

create policy tutor_subjects_select_public
  on public.tutor_subjects for select
  to anon, authenticated
  using (private.is_verified_tutor(tutor_id));

create policy tutor_subject_levels_select_public
  on public.tutor_subject_levels for select
  to anon, authenticated
  using (exists (
    select 1 from public.tutor_subjects ts
    where ts.id = tutor_subject_id and private.is_verified_tutor(ts.tutor_id)
  ));

create policy teaching_modes_select_public
  on public.teaching_modes for select
  to anon, authenticated
  using (is_enabled and private.is_verified_tutor(tutor_id));

create policy tutor_service_areas_select_public
  on public.tutor_service_areas for select
  to anon, authenticated
  using (is_active and private.is_verified_tutor(tutor_id));

create policy tutor_availability_select_public
  on public.tutor_availability for select
  to anon, authenticated
  using (is_active and private.is_verified_tutor(tutor_id));

-- Owner access
create policy tutor_verification_select_own
  on public.tutor_verification for select
  to authenticated
  using (tutor_id = (select auth.uid()));

create policy tutor_verification_select_admin
  on public.tutor_verification for select
  to authenticated
  using (private.is_admin());

create policy tutor_certificates_select_own
  on public.tutor_certificates for select
  to authenticated
  using (tutor_id = (select auth.uid()));

create policy tutor_certificates_write_own
  on public.tutor_certificates for all
  to authenticated
  using (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  )
  with check (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  );

create policy tutor_certificates_select_admin
  on public.tutor_certificates for select
  to authenticated
  using (private.is_admin());

create policy tutor_qualifications_write_own
  on public.tutor_qualifications for all
  to authenticated
  using (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  )
  with check (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  );

create policy tutor_subjects_write_own
  on public.tutor_subjects for insert
  to authenticated
  with check (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  );

create policy tutor_subjects_delete_own
  on public.tutor_subjects for delete
  to authenticated
  using (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  );

create policy tutor_subject_levels_write_own
  on public.tutor_subject_levels for insert
  to authenticated
  with check (exists (
    select 1 from public.tutor_subjects ts
    where ts.id = tutor_subject_id
      and ts.tutor_id = (select auth.uid())
      and private.is_tutor()
      and private.is_active()
      and private.is_email_verified()
  ));

create policy tutor_subject_levels_delete_own
  on public.tutor_subject_levels for delete
  to authenticated
  using (exists (
    select 1 from public.tutor_subjects ts
    where ts.id = tutor_subject_id
      and ts.tutor_id = (select auth.uid())
  ));

create policy teaching_modes_write_own
  on public.teaching_modes for all
  to authenticated
  using (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  )
  with check (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  );

create policy tutor_service_areas_write_own
  on public.tutor_service_areas for all
  to authenticated
  using (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  )
  with check (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  );

create policy tutor_availability_write_own
  on public.tutor_availability for all
  to authenticated
  using (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  )
  with check (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  );

create policy tutor_unavailability_select_own
  on public.tutor_unavailability for select
  to authenticated
  using (tutor_id = (select auth.uid()) or private.is_admin());

create policy tutor_unavailability_write_own
  on public.tutor_unavailability for all
  to authenticated
  using (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  )
  with check (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  );

-- Admin reads
create policy tutor_qualifications_select_admin
  on public.tutor_qualifications for select
  to authenticated
  using (private.is_admin());
create policy tutor_subjects_select_admin
  on public.tutor_subjects for select
  to authenticated
  using (private.is_admin());
create policy tutor_subject_levels_select_admin
  on public.tutor_subject_levels for select
  to authenticated
  using (private.is_admin());
create policy teaching_modes_select_admin
  on public.teaching_modes for select
  to authenticated
  using (private.is_admin());
create policy tutor_service_areas_select_admin
  on public.tutor_service_areas for select
  to authenticated
  using (private.is_admin());
create policy tutor_availability_select_admin
  on public.tutor_availability for select
  to authenticated
  using (private.is_admin());
create policy tutor_stats_select_admin
  on public.tutor_stats for select
  to authenticated
  using (private.is_admin());

-- Favourites
create policy favourites_select_own
  on public.favourites for select
  to authenticated
  using (student_id = (select auth.uid()) or private.is_admin());

create policy favourites_insert_own
  on public.favourites for insert
  to authenticated
  with check (
    student_id = (select auth.uid())
    and private.is_student()
    and private.is_active()
    and private.is_email_verified()
    and private.is_verified_tutor(tutor_id)
  );

create policy favourites_delete_own
  on public.favourites for delete
  to authenticated
  using (student_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Private storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('certificates', 'certificates', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy avatars_public_read
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'avatars');

create policy avatars_owner_write
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy avatars_owner_update
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy avatars_owner_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy certificates_owner_read
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy certificates_admin_read
  on storage.objects for select
  to authenticated
  using (bucket_id = 'certificates' and private.is_admin());

create policy certificates_owner_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy certificates_owner_update
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy certificates_owner_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ---------------------------------------------------------------------------
-- Comments
-- ---------------------------------------------------------------------------

comment on table public.teaching_modes is
  'One row per tutor per teaching mode. Online and in-person pricing, duration, and arrangements are independent.';
comment on table public.tutor_certificates is
  'Certificate metadata for private documents in the certificates storage bucket. Files are readable by the owner and administrators only.';
comment on function public.search_tutors is
  'Public discovery query. Returns only verified, published, active tutors and safe profile fields.';
