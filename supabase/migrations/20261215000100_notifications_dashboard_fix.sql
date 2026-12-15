-- Live QA found that the dashboard aggregates used `select *` on
-- public.notifications. That table intentionally grants column-level SELECT to
-- authenticated users (dedupe_key stays internal), so `select *` fails with
-- "permission denied for table notifications" even for the row owner.
--
-- Replace both dashboard functions with explicit, granted column lists. The
-- functions remain security invoker so RLS still applies to every read.

create or replace function public.get_student_dashboard()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'upcoming_count', (
      select count(*) from public.bookings b
      where b.student_id = (select auth.uid())
        and b.status in ('accepted', 'rescheduled')
        and b.starts_at >= now()
    ),
    'pending_count', (
      select count(*) from public.bookings b
      where b.student_id = (select auth.uid())
        and b.status = 'pending'
    ),
    'completed_count', (
      select count(*) from public.bookings b
      where b.student_id = (select auth.uid())
        and b.status = 'completed'
    ),
    'favourite_count', (
      select count(*) from public.favourites f
      where f.student_id = (select auth.uid())
    ),
    'unread_notifications', (
      select count(*) from public.notifications n
      where n.user_id = (select auth.uid()) and n.read_at is null
    ),
    'next_session', (
      select jsonb_build_object(
        'booking_id', b.id,
        'subject_name', b.subject_name,
        'tutor_name', p.full_name,
        'tutor_id', b.tutor_id,
        'starts_at', b.starts_at,
        'ends_at', b.ends_at,
        'teaching_mode', b.teaching_mode,
        'status', b.status,
        'total_price', b.total_price,
        'currency', b.currency,
        'location_type', b.location_type
      )
      from public.bookings b
      join public.profiles p on p.id = b.tutor_id
      where b.student_id = (select auth.uid())
        and b.status in ('accepted', 'rescheduled')
        and b.starts_at >= now()
      order by b.starts_at
      limit 1
    ),
    'recent_notifications', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', n.id,
        'type', n.type,
        'title', n.title,
        'body', n.body,
        'href', n.href,
        'read_at', n.read_at,
        'created_at', n.created_at
      ) order by n.created_at desc)
      from (
        select id, type, title, body, href, read_at, created_at
        from public.notifications
        where user_id = (select auth.uid())
        order by created_at desc
        limit 5
      ) n
    ), '[]'::jsonb)
  );
$$;

create or replace function public.get_tutor_dashboard()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'pending_count', (
      select count(*) from public.bookings b
      where b.tutor_id = (select auth.uid()) and b.status = 'pending'
    ),
    'upcoming_count', (
      select count(*) from public.bookings b
      where b.tutor_id = (select auth.uid())
        and b.status in ('accepted', 'rescheduled')
        and b.starts_at >= now()
    ),
    'today_count', (
      select count(*) from public.bookings b
      where b.tutor_id = (select auth.uid())
        and b.status in ('accepted', 'rescheduled')
        and b.starts_at >= date_trunc('day', now())
        and b.starts_at < date_trunc('day', now()) + interval '1 day'
    ),
    'completed_count', (
      select count(*) from public.bookings b
      where b.tutor_id = (select auth.uid()) and b.status = 'completed'
    ),
    'active_students', (
      select count(distinct b.student_id) from public.bookings b
      where b.tutor_id = (select auth.uid())
        and b.status in ('accepted', 'rescheduled', 'completed')
    ),
    'month_value', coalesce((
      select sum(b.total_price) from public.bookings b
      where b.tutor_id = (select auth.uid())
        and b.status = 'completed'
        and b.completed_at >= date_trunc('month', now())
    ), 0),
    'average_rating', coalesce(st.average_rating, 0),
    'review_count', coalesce(st.review_count, 0),
    'verification_status', tp.verification_status,
    'is_published', tp.is_published,
    'profile_completion_pct', tp.profile_completion_pct,
    'unread_notifications', (
      select count(*) from public.notifications n
      where n.user_id = (select auth.uid()) and n.read_at is null
    ),
    'next_session', (
      select jsonb_build_object(
        'booking_id', b.id,
        'subject_name', b.subject_name,
        'student_name', p.full_name,
        'student_id', b.student_id,
        'starts_at', b.starts_at,
        'ends_at', b.ends_at,
        'teaching_mode', b.teaching_mode,
        'status', b.status,
        'total_price', b.total_price,
        'currency', b.currency,
        'location_type', b.location_type
      )
      from public.bookings b
      join public.profiles p on p.id = b.student_id
      where b.tutor_id = (select auth.uid())
        and b.status in ('accepted', 'rescheduled')
        and b.starts_at >= now()
      order by b.starts_at
      limit 1
    ),
    'recent_notifications', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', n.id,
        'type', n.type,
        'title', n.title,
        'body', n.body,
        'href', n.href,
        'read_at', n.read_at,
        'created_at', n.created_at
      ) order by n.created_at desc)
      from (
        select id, type, title, body, href, read_at, created_at
        from public.notifications
        where user_id = (select auth.uid())
        order by created_at desc
        limit 5
      ) n
    ), '[]'::jsonb)
  )
  from public.tutor_profiles tp
  left join public.tutor_stats st on st.tutor_id = tp.user_id
  where tp.user_id = (select auth.uid());
$$;

revoke all on function public.get_student_dashboard() from public;
revoke all on function public.get_tutor_dashboard() from public;
grant execute on function public.get_student_dashboard() to authenticated;
grant execute on function public.get_tutor_dashboard() to authenticated;

comment on function public.get_student_dashboard() is
  'Single aggregate read for the student overview. RLS applies to every underlying table.';
comment on function public.get_tutor_dashboard() is
  'Single aggregate read for the tutor overview. Earnings are informational only; no payment is processed.';
