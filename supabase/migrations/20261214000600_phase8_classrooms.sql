-- TutorConnect Phase 8: provider-agnostic online classroom records.
--
-- The approved production-safe path is an external meeting link that the tutor
-- supplies. A free Jitsi room can be generated as a fallback, but the public
-- meet.jit.si service is not guaranteed infrastructure and is labelled as such
-- in the interface. Embedded video remains behind an explicit provider review.

create type public.classroom_status as enum ('scheduled', 'live', 'ended', 'cancelled');

create table public.classrooms (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  provider text not null default 'external'
    check (provider in ('external', 'jitsi', 'livekit')),
  room_name text,
  room_url text,
  status public.classroom_status not null default 'scheduled',
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index classrooms_status_idx on public.classrooms (status, created_at desc);

create or replace function private.classroom_booking(p_booking_id uuid)
returns public.bookings
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to manage the classroom.';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id;
  if not found then
    raise exception 'Booking not found.';
  end if;
  if v_booking.student_id <> (select auth.uid())
    and v_booking.tutor_id <> (select auth.uid()) then
    raise exception 'Only booking participants can access this classroom.';
  end if;
  if v_booking.teaching_mode <> 'online'::public.teaching_mode then
    raise exception 'Only online bookings have a virtual classroom.';
  end if;
  if v_booking.status not in ('accepted', 'rescheduled', 'completed') then
    raise exception 'The classroom opens after the tutor accepts the booking.';
  end if;
  return v_booking;
end;
$$;

create or replace function public.set_classroom_link(
  p_booking_id uuid,
  p_room_url text
)
returns public.classrooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_booking public.bookings%rowtype;
  v_url text := nullif(btrim(p_room_url), '');
  v_classroom public.classrooms%rowtype;
begin
  v_booking := private.classroom_booking(p_booking_id);
  if v_booking.tutor_id <> v_uid then
    raise exception 'Only the tutor can add a meeting link.';
  end if;
  if v_url is null or v_url !~* '^https://[^\s]+$' then
    raise exception 'Enter a secure https:// meeting link.';
  end if;
  if char_length(v_url) > 1000 then
    raise exception 'Meeting links cannot exceed 1000 characters.';
  end if;

  insert into public.classrooms (booking_id, provider, room_url)
  values (p_booking_id, 'external', v_url)
  on conflict (booking_id) do update
    set provider = 'external',
        room_url = excluded.room_url,
        room_name = null,
        updated_at = now()
  returning * into v_classroom;

  perform private.notify_user(
    v_booking.student_id,
    'system'::public.notification_type,
    'Meeting link added',
    'Your tutor added a meeting link to an online session.',
    '/student/bookings',
    'booking',
    p_booking_id,
    'classroom-link:' || p_booking_id::text
  );

  return v_classroom;
end;
$$;

create or replace function public.create_jitsi_room(p_booking_id uuid)
returns public.classrooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_booking public.bookings%rowtype;
  v_room text;
  v_classroom public.classrooms%rowtype;
begin
  v_booking := private.classroom_booking(p_booking_id);
  if v_booking.tutor_id <> v_uid then
    raise exception 'Only the tutor can create a meeting room.';
  end if;

  select * into v_classroom from public.classrooms where booking_id = p_booking_id;
  if found and v_classroom.room_url is not null and v_classroom.provider = 'jitsi' then
    return v_classroom;
  end if;

  v_room := 'TutorConnect-' || replace(p_booking_id::text, '-', '') || '-'
    || encode(extensions.gen_random_bytes(6), 'hex');

  insert into public.classrooms (booking_id, provider, room_name, room_url)
  values (
    p_booking_id,
    'jitsi',
    v_room,
    'https://meet.jit.si/' || v_room
  )
  on conflict (booking_id) do update
    set provider = 'jitsi',
        room_name = excluded.room_name,
        room_url = excluded.room_url,
        updated_at = now()
  returning * into v_classroom;

  perform private.notify_user(
    v_booking.student_id,
    'system'::public.notification_type,
    'Online room ready',
    'A free Jitsi room was created for your session. Open the booking to join.',
    '/student/bookings',
    'booking',
    p_booking_id,
    'classroom-room:' || p_booking_id::text
  );

  return v_classroom;
end;
$$;

create or replace function public.start_classroom(p_booking_id uuid)
returns public.classroom_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
  v_classroom public.classrooms%rowtype;
begin
  v_booking := private.classroom_booking(p_booking_id);
  if now() < v_booking.starts_at - interval '30 minutes' then
    raise exception 'The classroom opens 30 minutes before the session.';
  end if;
  if now() > v_booking.ends_at + interval '2 hours' then
    raise exception 'This session window has closed.';
  end if;

  select * into v_classroom from public.classrooms where booking_id = p_booking_id;
  if not found or v_classroom.room_url is null then
    raise exception 'The tutor has not added a meeting link yet.';
  end if;
  if v_classroom.status = 'ended' then
    raise exception 'This classroom has already ended.';
  end if;

  update public.classrooms
  set status = 'live', started_at = coalesce(started_at, now())
  where booking_id = p_booking_id
  returning * into v_classroom;

  return v_classroom.status;
end;
$$;

create or replace function public.end_classroom(p_booking_id uuid)
returns public.classroom_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_classroom public.classrooms%rowtype;
begin
  perform private.classroom_booking(p_booking_id);

  select * into v_classroom from public.classrooms where booking_id = p_booking_id;
  if not found then
    raise exception 'Classroom not found.';
  end if;
  if v_classroom.status = 'ended' then
    return v_classroom.status;
  end if;

  update public.classrooms
  set status = 'ended', ended_at = now()
  where booking_id = p_booking_id
  returning * into v_classroom;

  return v_classroom.status;
end;
$$;

revoke all on public.classrooms from anon, authenticated;
grant select on public.classrooms to authenticated;

revoke all on function private.classroom_booking(uuid) from public;
revoke all on function public.set_classroom_link(uuid, text) from public;
revoke all on function public.create_jitsi_room(uuid) from public;
revoke all on function public.start_classroom(uuid) from public;
revoke all on function public.end_classroom(uuid) from public;

grant execute on function private.classroom_booking(uuid) to authenticated;
grant execute on function public.set_classroom_link(uuid, text) to authenticated;
grant execute on function public.create_jitsi_room(uuid) to authenticated;
grant execute on function public.start_classroom(uuid) to authenticated;
grant execute on function public.end_classroom(uuid) to authenticated;

alter table public.classrooms enable row level security;

create policy classrooms_select_participant
  on public.classrooms for select
  to authenticated
  using (private.is_booking_participant(booking_id));

create policy classrooms_select_admin
  on public.classrooms for select
  to authenticated
  using (private.is_admin());

comment on table public.classrooms is
  'Provider-agnostic online meeting record. External https links are the production-safe default; Jitsi rooms are a free fallback, not guaranteed infrastructure.';
