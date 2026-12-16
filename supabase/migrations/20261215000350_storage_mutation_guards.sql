-- Storage writes must follow the same active-account guards as row mutations.
-- This is a separate follow-up migration to keep the security policy changes
-- easy to audit.

drop policy if exists avatars_owner_write on storage.objects;
create policy avatars_owner_write
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_active()
  );
drop policy if exists avatars_owner_update on storage.objects;
create policy avatars_owner_update
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_active()
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_active()
  );
drop policy if exists avatars_owner_delete on storage.objects;
create policy avatars_owner_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_active()
  );

drop policy if exists certificates_owner_delete_unverified on storage.objects;
create policy certificates_owner_delete_unverified
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
    and exists (
      select 1 from public.tutor_certificates c
      where c.tutor_id = (select auth.uid())
        and c.storage_path = storage.objects.name
        and c.is_verified = false
    )
  );

drop policy if exists materials_owner_insert on storage.objects;
create policy materials_owner_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'materials'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  );
drop policy if exists materials_owner_delete on storage.objects;
create policy materials_owner_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'materials'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_tutor()
    and private.is_active()
    and private.is_email_verified()
  );

drop policy if exists submissions_student_insert on storage.objects;
create policy submissions_student_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'assignment-submissions'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_student()
    and private.is_active()
    and private.is_email_verified()
    and private.can_access_assignment(private.try_uuid((storage.foldername(name))[2]))
  );
drop policy if exists submissions_student_delete on storage.objects;
create policy submissions_student_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'assignment-submissions'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_student()
    and private.is_active()
    and private.is_email_verified()
  );

drop policy if exists message_attachments_insert on storage.objects;
create policy message_attachments_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'message-attachments'
    and private.is_active()
    and private.is_email_verified()
    and private.can_access_conversation(private.try_uuid((storage.foldername(name))[1]))
  );
drop policy if exists message_attachments_delete on storage.objects;
create policy message_attachments_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'message-attachments'
    and private.is_active()
    and private.is_email_verified()
    and private.can_access_conversation(private.try_uuid((storage.foldername(name))[1]))
  );
