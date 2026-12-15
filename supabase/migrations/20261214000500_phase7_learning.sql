-- TutorConnect Phase 7: learning materials, assignments, progress records,
-- reviews, and rating aggregation.
--
-- Apply after 20261214000400_phase6_messaging.sql.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.material_type as enum ('pdf', 'note', 'presentation', 'assignment', 'other');
create type public.material_visibility as enum ('private', 'students', 'specific');
create type public.assignment_status as enum ('draft', 'published', 'closed');
create type public.submission_status as enum ('submitted', 'graded', 'returned');
create type public.moderation_status as enum ('visible', 'hidden', 'flagged');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.learning_materials (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutor_profiles (user_id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete set null,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 2 and 200),
  description text check (description is null or char_length(description) <= 2000),
  material_type public.material_type not null,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 26214400),
  visibility public.material_visibility not null default 'specific',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index learning_materials_tutor_idx
  on public.learning_materials (tutor_id, subject_id, created_at desc);
create index learning_materials_booking_idx on public.learning_materials (booking_id);

create table public.student_materials (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.learning_materials (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  shared_by uuid not null references public.profiles (id) on delete cascade,
  shared_at timestamptz not null default now(),
  unique (material_id, student_id)
);

create index student_materials_student_idx on public.student_materials (student_id);

create table public.progress_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete set null,
  subject_id uuid references public.subjects (id) on delete set null,
  recorded_on date not null default current_date,
  topics_covered text check (topics_covered is null or char_length(topics_covered) <= 4000),
  lesson_summary text check (lesson_summary is null or char_length(lesson_summary) <= 4000),
  strengths text check (strengths is null or char_length(strengths) <= 4000),
  areas_for_improvement text
    check (areas_for_improvement is null or char_length(areas_for_improvement) <= 4000),
  homework text check (homework is null or char_length(homework) <= 4000),
  assessment_results jsonb,
  tutor_comments text check (tutor_comments is null or char_length(tutor_comments) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (student_id <> tutor_id)
);

create index progress_records_student_idx
  on public.progress_records (student_id, recorded_on desc);
create index progress_records_tutor_idx
  on public.progress_records (tutor_id, recorded_on desc);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete set null,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 2 and 200),
  description text check (description is null or char_length(description) <= 4000),
  instructions text check (instructions is null or char_length(instructions) <= 4000),
  due_at timestamptz,
  attachment_path text,
  status public.assignment_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (student_id <> tutor_id)
);

create index assignments_student_idx on public.assignments (student_id, due_at);
create index assignments_tutor_idx on public.assignments (tutor_id, created_at desc);

create table public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  content text check (content is null or char_length(content) <= 10000),
  attachment_path text,
  submitted_at timestamptz not null default now(),
  score numeric(5, 2) check (score is null or score >= 0),
  feedback text check (feedback is null or char_length(feedback) <= 4000),
  status public.submission_status not null default 'submitted',
  graded_by uuid references public.profiles (id) on delete set null,
  graded_at timestamptz,
  unique (assignment_id, student_id),
  check (content is not null or attachment_path is not null)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  review_text text check (review_text is null or char_length(review_text) <= 2000),
  is_featured boolean not null default false,
  moderation_status public.moderation_status not null default 'visible',
  moderated_by uuid references public.profiles (id) on delete set null,
  moderated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (student_id <> tutor_id)
);

create index reviews_tutor_idx
  on public.reviews (tutor_id, moderation_status, created_at desc);
create index reviews_rating_idx on public.reviews (rating);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function private.teaches_student(p_tutor_id uuid, p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.bookings b
    where b.tutor_id = p_tutor_id
      and b.student_id = p_student_id
      and b.status in ('accepted', 'rescheduled', 'completed')
  );
$$;

create or replace function private.can_access_material(p_material_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.learning_materials m
    where m.id = p_material_id
      and (
        m.tutor_id = (select auth.uid())
        or private.is_admin()
        or (
          m.visibility = 'students'::public.material_visibility
          and exists (
            select 1 from public.bookings b
            where b.tutor_id = m.tutor_id
              and b.student_id = (select auth.uid())
              and b.status in ('accepted', 'rescheduled', 'completed')
          )
        )
        or (
          m.visibility = 'specific'::public.material_visibility
          and exists (
            select 1 from public.student_materials sm
            where sm.material_id = m.id and sm.student_id = (select auth.uid())
          )
        )
      )
  );
$$;

create or replace function private.can_access_assignment(p_assignment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.assignments a
    where a.id = p_assignment_id
      and (
        a.tutor_id = (select auth.uid())
        or a.student_id = (select auth.uid())
        or private.is_admin()
      )
  );
$$;

create or replace function private.can_access_submission(p_assignment_id uuid, p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.assignments a
    where a.id = p_assignment_id
      and (
        a.tutor_id = (select auth.uid())
        or (a.student_id = p_student_id and p_student_id = (select auth.uid()))
        or private.is_admin()
      )
  );
$$;

create or replace function private.protect_submission_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if private.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if v_uid is null or new.student_id <> v_uid then
      raise exception 'Only the assigned student can submit this assignment.';
    end if;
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
      or new.student_id <> old.student_id
    then
      raise exception 'Tutors may only grade a submission, not change the student work.';
    end if;
  else
    raise exception 'Not allowed to change this submission.';
  end if;

  return new;
end;
$$;

create trigger assignment_submissions_protect
  before insert or update on public.assignment_submissions
  for each row execute function private.protect_submission_fields();

create or replace function private.recalc_tutor_stats(p_tutor_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.tutor_stats (tutor_id) values (p_tutor_id)
  on conflict (tutor_id) do nothing;

  update public.tutor_stats
  set average_rating = coalesce((
        select round(avg(r.rating)::numeric, 2)
        from public.reviews r
        where r.tutor_id = p_tutor_id
          and r.moderation_status = 'visible'::public.moderation_status
      ), 0),
      review_count = (
        select count(*) from public.reviews r
        where r.tutor_id = p_tutor_id
          and r.moderation_status = 'visible'::public.moderation_status
      ),
      completed_sessions = (
        select count(*) from public.bookings b
        where b.tutor_id = p_tutor_id and b.status = 'completed'
      ),
      total_students = (
        select count(distinct b.student_id) from public.bookings b
        where b.tutor_id = p_tutor_id
          and b.status in ('accepted', 'rescheduled', 'completed')
      )
  where tutor_id = p_tutor_id;
end;
$$;

create or replace function private.sync_review_stats()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tutor_id uuid;
begin
  if tg_op = 'DELETE' then
    v_tutor_id := old.tutor_id;
  else
    v_tutor_id := new.tutor_id;
  end if;
  perform private.recalc_tutor_stats(v_tutor_id);
  return coalesce(new, old);
end;
$$;

create trigger reviews_sync_stats
  after insert or update or delete on public.reviews
  for each row execute function private.sync_review_stats();

create or replace function private.sync_booking_stats()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.recalc_tutor_stats(new.tutor_id);
  return new;
end;
$$;

create trigger bookings_sync_stats
  after update of status on public.bookings
  for each row execute function private.sync_booking_stats();

-- ---------------------------------------------------------------------------
-- Review RPCs
-- ---------------------------------------------------------------------------

create or replace function public.submit_review(
  p_booking_id uuid,
  p_rating smallint,
  p_review_text text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_booking public.bookings%rowtype;
  v_review_id uuid;
  v_text text := nullif(btrim(p_review_text), '');
begin
  if v_uid is null then
    raise exception 'Sign in to review a tutor.';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Choose a rating between 1 and 5.';
  end if;
  if v_text is not null and char_length(v_text) > 2000 then
    raise exception 'Review text cannot exceed 2000 characters.';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id;
  if not found then
    raise exception 'Booking not found.';
  end if;
  if v_booking.student_id <> v_uid then
    raise exception 'Only the student from this booking can leave a review.';
  end if;
  if v_booking.status <> 'completed' then
    raise exception 'Reviews open only after a completed session.';
  end if;
  if exists (select 1 from public.reviews where booking_id = p_booking_id) then
    raise exception 'This session has already been reviewed.';
  end if;

  insert into public.reviews (booking_id, student_id, tutor_id, rating, review_text)
  values (p_booking_id, v_uid, v_booking.tutor_id, p_rating, v_text)
  returning id into v_review_id;

  perform private.notify_user(
    v_booking.tutor_id,
    'new_review'::public.notification_type,
    'New review',
    format('A student left a %s-star review for a completed session.', p_rating),
    '/tutor/reviews',
    'review',
    v_review_id,
    'review:' || v_review_id::text
  );

  return v_review_id;
end;
$$;

create or replace function public.get_tutor_reviews(
  p_tutor_id uuid,
  p_page integer default 1,
  p_page_size integer default 10
)
returns table (
  review_id uuid,
  rating smallint,
  review_text text,
  created_at timestamptz,
  student_name text,
  total_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.id,
    r.rating,
    r.review_text,
    r.created_at,
    left(split_part(s.full_name, ' ', 1), 40),
    count(*) over ()
  from public.reviews r
  join public.profiles s on s.id = r.student_id
  join public.tutor_profiles tp on tp.user_id = r.tutor_id
  join public.profiles t on t.id = r.tutor_id
  where r.tutor_id = p_tutor_id
    and r.moderation_status = 'visible'::public.moderation_status
    and tp.verification_status = 'verified'::public.verification_status
    and tp.is_published = true
    and t.account_status = 'active'::public.account_status
  order by r.created_at desc
  limit greatest(1, least(coalesce(p_page_size, 10), 30))
  offset (greatest(coalesce(p_page, 1), 1) - 1)
    * greatest(1, least(coalesce(p_page_size, 10), 30));
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke all on public.learning_materials from anon, authenticated;
revoke all on public.student_materials from anon, authenticated;
revoke all on public.progress_records from anon, authenticated;
revoke all on public.assignments from anon, authenticated;
revoke all on public.assignment_submissions from anon, authenticated;
revoke all on public.reviews from anon, authenticated;

grant select, insert, update, delete on public.learning_materials to authenticated;
grant select, insert, delete on public.student_materials to authenticated;
grant select, insert, update, delete on public.progress_records to authenticated;
grant select, insert, update, delete on public.assignments to authenticated;
grant select, insert, update on public.assignment_submissions to authenticated;
grant select on public.reviews to authenticated;
grant update (moderation_status, moderated_by, moderated_at) on public.reviews to authenticated;

revoke all on function private.teaches_student(uuid, uuid) from public;
revoke all on function private.can_access_material(uuid) from public;
revoke all on function private.can_access_assignment(uuid) from public;
revoke all on function private.can_access_submission(uuid, uuid) from public;
revoke all on function private.recalc_tutor_stats(uuid) from public;
revoke all on function private.sync_review_stats() from public;
revoke all on function private.sync_booking_stats() from public;
revoke all on function public.submit_review(uuid, smallint, text) from public;
revoke all on function public.get_tutor_reviews(uuid, integer, integer) from public;

grant execute on function private.teaches_student(uuid, uuid) to authenticated;
grant execute on function private.can_access_material(uuid) to authenticated;
grant execute on function private.can_access_assignment(uuid) to authenticated;
grant execute on function private.can_access_submission(uuid, uuid) to authenticated;
grant execute on function public.submit_review(uuid, smallint, text) to authenticated;
grant execute on function public.get_tutor_reviews(uuid, integer, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.learning_materials enable row level security;
alter table public.student_materials enable row level security;
alter table public.progress_records enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.reviews enable row level security;

create policy learning_materials_select_accessible
  on public.learning_materials for select
  to authenticated
  using (private.can_access_material(id));

create policy learning_materials_write_tutor
  on public.learning_materials for all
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

create policy learning_materials_select_admin
  on public.learning_materials for select
  to authenticated
  using (private.is_admin());

create policy student_materials_select_accessible
  on public.student_materials for select
  to authenticated
  using (
    student_id = (select auth.uid())
    or private.is_admin()
    or exists (
      select 1 from public.learning_materials m
      where m.id = material_id and m.tutor_id = (select auth.uid())
    )
  );

create policy student_materials_write_tutor
  on public.student_materials for insert
  to authenticated
  with check (
    shared_by = (select auth.uid())
    and exists (
      select 1 from public.learning_materials m
      where m.id = material_id and m.tutor_id = (select auth.uid())
    )
    and private.teaches_student((select auth.uid()), student_id)
  );

create policy student_materials_delete_tutor
  on public.student_materials for delete
  to authenticated
  using (
    exists (
      select 1 from public.learning_materials m
      where m.id = material_id and m.tutor_id = (select auth.uid())
    )
  );

create policy progress_records_select_student
  on public.progress_records for select
  to authenticated
  using (student_id = (select auth.uid()));

create policy progress_records_select_tutor
  on public.progress_records for select
  to authenticated
  using (tutor_id = (select auth.uid()));

create policy progress_records_select_admin
  on public.progress_records for select
  to authenticated
  using (private.is_admin());

create policy progress_records_write_tutor
  on public.progress_records for all
  to authenticated
  using (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
    and private.teaches_student((select auth.uid()), student_id)
  )
  with check (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
    and private.teaches_student((select auth.uid()), student_id)
  );

create policy assignments_select_student
  on public.assignments for select
  to authenticated
  using (student_id = (select auth.uid()) and status <> 'draft'::public.assignment_status);

create policy assignments_select_tutor
  on public.assignments for select
  to authenticated
  using (tutor_id = (select auth.uid()));

create policy assignments_select_admin
  on public.assignments for select
  to authenticated
  using (private.is_admin());

create policy assignments_write_tutor
  on public.assignments for all
  to authenticated
  using (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
    and private.teaches_student((select auth.uid()), student_id)
  )
  with check (
    tutor_id = (select auth.uid())
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
    and private.teaches_student((select auth.uid()), student_id)
  );

create policy submissions_select_student
  on public.assignment_submissions for select
  to authenticated
  using (student_id = (select auth.uid()));

create policy submissions_select_tutor
  on public.assignment_submissions for select
  to authenticated
  using (exists (
    select 1 from public.assignments a
    where a.id = assignment_id and a.tutor_id = (select auth.uid())
  ));

create policy submissions_select_admin
  on public.assignment_submissions for select
  to authenticated
  using (private.is_admin());

create policy submissions_insert_student
  on public.assignment_submissions for insert
  to authenticated
  with check (
    student_id = (select auth.uid())
    and private.is_student()
    and private.is_active()
    and private.is_email_verified()
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id
        and a.student_id = (select auth.uid())
        and a.status = 'published'::public.assignment_status
    )
    and status = 'submitted'::public.submission_status
  );

create policy submissions_update_student
  on public.assignment_submissions for update
  to authenticated
  using (
    student_id = (select auth.uid())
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
    and status = 'submitted'::public.submission_status
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id
        and a.student_id = (select auth.uid())
        and a.status = 'published'::public.assignment_status
    )
  );

create policy submissions_update_tutor
  on public.assignment_submissions for update
  to authenticated
  using (exists (
    select 1 from public.assignments a
    where a.id = assignment_id and a.tutor_id = (select auth.uid())
  ))
  with check (
    student_id = (
      select a.student_id from public.assignments a
      where a.id = assignment_id and a.tutor_id = (select auth.uid())
    )
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id and a.tutor_id = (select auth.uid())
    )
  );

create policy reviews_select_public_visible
  on public.reviews for select
  to authenticated
  using (moderation_status = 'visible'::public.moderation_status);

create policy reviews_select_student
  on public.reviews for select
  to authenticated
  using (student_id = (select auth.uid()));

create policy reviews_select_tutor
  on public.reviews for select
  to authenticated
  using (tutor_id = (select auth.uid()));

create policy reviews_select_admin
  on public.reviews for select
  to authenticated
  using (private.is_admin());

create policy reviews_update_admin
  on public.reviews for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'materials',
    'materials',
    false,
    26214400,
    array[
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      'image/jpeg',
      'image/png'
    ]
  ),
  (
    'assignment-submissions',
    'assignment-submissions',
    false,
    20971520,
    array[
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'image/jpeg',
      'image/png'
    ]
  )
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy materials_owner_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'materials'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_tutor()
  );

create policy materials_owner_read
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'materials'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or private.can_access_material(private.try_uuid((storage.foldername(name))[2]))
    )
  );

create policy materials_owner_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'materials'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy submissions_student_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'assignment-submissions'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.can_access_assignment(private.try_uuid((storage.foldername(name))[2]))
  );

create policy submissions_read_participant
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'assignment-submissions'
    and private.can_access_assignment(private.try_uuid((storage.foldername(name))[2]))
  );

create policy submissions_student_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'assignment-submissions'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

comment on table public.reviews is
  'One review per completed booking. Ratings are aggregated into tutor_stats; hidden reviews do not count.';
comment on function public.submit_review is
  'Creates a review only for the student of a completed booking, then recalculates the tutor aggregate through a trigger.';
