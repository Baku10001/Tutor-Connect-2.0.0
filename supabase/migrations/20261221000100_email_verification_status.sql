-- Cross-device email confirmation polling for the original sign-up tab.
-- Supabase does not create a session before an address is confirmed, so that
-- tab cannot call auth.getUser(). This narrow capability returns only whether
-- a pending auth user ID has been confirmed, never account details.
-- Applies after 20261215000450_public_tutor_profile_role_gate.sql.

create or replace function public.email_verification_status(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users
    where id = p_user_id
      and email_confirmed_at is not null
  );
$$;

revoke all on function public.email_verification_status(uuid) from public, anon, authenticated;
grant execute on function public.email_verification_status(uuid) to anon, authenticated;
comment on function public.email_verification_status(uuid) is
  'Returns whether the auth user ID supplied by the sign-up response has confirmed its email. Used only to refresh the original verification tab; exposes no profile or credential data.';
