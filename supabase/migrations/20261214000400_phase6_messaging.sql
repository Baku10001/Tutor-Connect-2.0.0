-- TutorConnect Phase 6: private one-to-one messaging, read state, attachments,
-- unread counts, and realtime publication.
--
-- Apply after 20261214000300_phase5_dashboards.sql.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.message_type as enum ('text', 'image', 'file', 'system');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete set null,
  last_message_at timestamptz,
  last_message_preview text check (last_message_preview is null or char_length(last_message_preview) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, tutor_id),
  check (student_id <> tutor_id)
);

create index conversations_last_message_idx
  on public.conversations (last_message_at desc nulls last);

create table public.conversation_participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index conversation_participants_user_idx
  on public.conversation_participants (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  content text check (content is null or char_length(content) <= 4000),
  message_type public.message_type not null default 'text',
  attachment_path text,
  attachment_name text,
  attachment_mime text,
  attachment_size_bytes bigint check (
    attachment_size_bytes is null or (attachment_size_bytes > 0 and attachment_size_bytes <= 10485760)
  ),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  check (
    (content is not null and char_length(btrim(content)) > 0)
    or attachment_path is not null
    or message_type = 'system'::public.message_type
  ),
  check (
    message_type = 'text'::public.message_type
    or attachment_path is not null
  )
);

create index messages_conversation_idx
  on public.messages (conversation_id, created_at desc);
create index messages_sender_idx on public.messages (sender_id);
create index messages_unread_idx on public.messages (conversation_id)
  where read_at is null;

-- ---------------------------------------------------------------------------
-- Helpers and triggers
-- ---------------------------------------------------------------------------

create or replace function private.can_access_conversation(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_participants cp
    where cp.conversation_id = p_conversation_id
      and cp.user_id = (select auth.uid())
  );
$$;

create or replace function private.try_uuid(p_value text)
returns uuid
language plpgsql
immutable
security invoker
set search_path = ''
as $$
begin
  return p_value::uuid;
exception
  when others then
    return null;
end;
$$;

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
  if not found then
    raise exception 'Conversation not found.';
  end if;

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
    case when v_other = v_conversation.tutor_id
      then '/tutor/messages/' || new.conversation_id::text
      else '/student/messages/' || new.conversation_id::text end,
    'conversation',
    new.conversation_id,
    'message:' || new.conversation_id::text
  );

  return new;
end;
$$;

create trigger messages_handle_new
  after insert on public.messages
  for each row execute function private.handle_new_message();

create trigger conversations_set_updated_at
  before update on public.conversations
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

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
  if p_tutor_id = v_uid then
    raise exception 'You cannot start a conversation with yourself.';
  end if;
  if not exists (
    select 1 from public.profiles where id = p_tutor_id and account_status = 'active'
  ) then
    raise exception 'This tutor account is not available for messaging.';
  end if;

  if p_booking_id is not null then
    select * into v_booking from public.bookings where id = p_booking_id;
    if not found then
      raise exception 'Booking not found.';
    end if;
    if v_booking.student_id <> v_uid or v_booking.tutor_id <> p_tutor_id then
      raise exception 'That booking does not belong to this student and tutor.';
    end if;
    if v_booking.status not in ('accepted', 'rescheduled', 'completed') then
      raise exception 'Messaging from a booking requires an accepted or completed session.';
    end if;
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

create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not private.can_access_conversation(p_conversation_id) then
    raise exception 'Conversation not found.';
  end if;

  update public.conversation_participants
  set last_read_at = now()
  where conversation_id = p_conversation_id and user_id = v_uid;

  update public.messages
  set read_at = now()
  where conversation_id = p_conversation_id
    and sender_id <> v_uid
    and read_at is null;
end;
$$;

create or replace function public.get_conversation_list()
returns table (
  conversation_id uuid,
  student_id uuid,
  tutor_id uuid,
  counterpart_id uuid,
  counterpart_name text,
  counterpart_avatar_url text,
  booking_id uuid,
  last_message_at timestamptz,
  last_message_preview text,
  unread_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    c.id,
    c.student_id,
    c.tutor_id,
    case when c.student_id = (select auth.uid()) then c.tutor_id else c.student_id end,
    case when c.student_id = (select auth.uid()) then tutor.full_name else student.full_name end,
    case when c.student_id = (select auth.uid()) then tutor.avatar_url else student.avatar_url end,
    c.booking_id,
    c.last_message_at,
    c.last_message_preview,
    (
      select count(*)
      from public.messages m
      where m.conversation_id = c.id
        and m.sender_id <> (select auth.uid())
        and m.read_at is null
        and m.deleted_at is null
    )
  from public.conversations c
  join public.profiles student on student.id = c.student_id
  join public.profiles tutor on tutor.id = c.tutor_id
  where c.student_id = (select auth.uid()) or c.tutor_id = (select auth.uid())
  order by c.last_message_at desc nulls last, c.created_at desc;
$$;

create or replace function public.get_unread_message_count()
returns bigint
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*)
  from public.messages m
  join public.conversation_participants cp
    on cp.conversation_id = m.conversation_id and cp.user_id = (select auth.uid())
  where m.sender_id <> (select auth.uid())
    and m.read_at is null
    and m.deleted_at is null;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke all on public.conversations from anon, authenticated;
revoke all on public.conversation_participants from anon, authenticated;
revoke all on public.messages from anon, authenticated;

grant select on public.conversations to authenticated;
grant select on public.conversation_participants to authenticated;
grant select on public.messages to authenticated;
grant insert on public.messages to authenticated;

revoke all on function private.can_access_conversation(uuid) from public;
revoke all on function private.try_uuid(text) from public;
revoke all on function private.handle_new_message() from public;
revoke all on function public.get_or_create_conversation(uuid, uuid) from public;
revoke all on function public.mark_conversation_read(uuid) from public;
revoke all on function public.get_conversation_list() from public;
revoke all on function public.get_unread_message_count() from public;

grant execute on function private.can_access_conversation(uuid) to authenticated;
grant execute on function private.try_uuid(text) to authenticated;
grant execute on function public.get_or_create_conversation(uuid, uuid) to authenticated;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
grant execute on function public.get_conversation_list() to authenticated;
grant execute on function public.get_unread_message_count() to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;

create policy conversations_select_participant
  on public.conversations for select
  to authenticated
  using (private.can_access_conversation(id));

create policy conversations_select_admin
  on public.conversations for select
  to authenticated
  using (private.is_admin());

create policy conversation_participants_select_participant
  on public.conversation_participants for select
  to authenticated
  using (private.can_access_conversation(conversation_id));

create policy conversation_participants_select_admin
  on public.conversation_participants for select
  to authenticated
  using (private.is_admin());

create policy profiles_select_conversation_counterpart
  on public.profiles for select
  to authenticated
  using (exists (
    select 1 from public.conversations c
    where (c.student_id = profiles.id and c.tutor_id = (select auth.uid()))
      or (c.tutor_id = profiles.id and c.student_id = (select auth.uid()))
  ));

create policy messages_select_participant
  on public.messages for select
  to authenticated
  using (private.can_access_conversation(conversation_id));

create policy messages_insert_participant
  on public.messages for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and private.is_active()
    and private.is_email_verified()
    and private.can_access_conversation(conversation_id)
    and deleted_at is null
  );

-- ---------------------------------------------------------------------------
-- Attachment storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'message-attachments',
  'message-attachments',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy message_attachments_read
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'message-attachments'
    and private.can_access_conversation(private.try_uuid((storage.foldername(name))[1]))
  );

create policy message_attachments_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'message-attachments'
    and private.can_access_conversation(private.try_uuid((storage.foldername(name))[1]))
  );

create policy message_attachments_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'message-attachments'
    and private.can_access_conversation(private.try_uuid((storage.foldername(name))[1]))
  );

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.messages;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.conversations;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.notifications;
    exception when duplicate_object then null;
    end;
  end if;
end;
$$;

comment on table public.messages is
  'Private conversation messages. Only conversation participants can read or insert; read receipts are written by a security-definer RPC.';
comment on function public.get_or_create_conversation is
  'Creates or returns the single conversation for a student-tutor pair, optionally linked to an accepted booking.';
