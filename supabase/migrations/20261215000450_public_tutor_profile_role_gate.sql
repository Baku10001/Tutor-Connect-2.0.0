-- Require the authoritative tutor role for public tutor-profile payloads.
-- Applies after 20261215000400_booking_rules_fix.sql.

-- Preserve the existing payload query behind a revoked implementation name,
-- then expose it only through a role-aware wrapper. The underlying function is
-- not callable through PostgREST by anon/authenticated clients.
alter function public.get_tutor_profile(uuid) rename to get_tutor_profile_unchecked;
revoke all on function public.get_tutor_profile_unchecked(uuid) from public, anon, authenticated;

create function public.get_tutor_profile(p_tutor_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_verified_tutor(p_tutor_id) then
    return null;
  end if;
  return public.get_tutor_profile_unchecked(p_tutor_id);
end;
$$;

revoke all on function public.get_tutor_profile(uuid) from public, anon, authenticated;
grant execute on function public.get_tutor_profile(uuid) to anon, authenticated;
comment on function public.get_tutor_profile(uuid) is
  'Public tutor profile payload. Returns only active, published, verified profiles owned by an account whose authoritative role is tutor.';
