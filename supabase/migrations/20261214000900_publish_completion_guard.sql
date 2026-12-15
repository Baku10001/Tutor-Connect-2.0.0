-- Keep incomplete tutor profiles out of public discovery.
--
-- Publishing already required >= 80% completion in publish_tutor_profile(),
-- but a verified/published tutor could later remove qualifications, subjects,
-- services, or availability and remain visible. This follow-up:
--   * auto-unpublishes a profile when completion recalculation drops it below
--     the same 80% threshold;
--   * rejects any direct attempt to publish or keep published an incomplete
--     profile, as defence in depth.
--
-- Public visibility policies and search_tutors() continue to rely on
-- is_published, so no policy rewrite is needed.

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
  set profile_completion_pct = v_pct,
      is_published = case when v_pct < 80 then false else is_published end
  where user_id = p_tutor_id
    and (
      profile_completion_pct is distinct from v_pct
      or (v_pct < 80 and is_published)
    );
  perform set_config('tutorconnect.system_update', 'off', true);

  return v_pct;
end;
$$;

create or replace function private.enforce_published_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_published
    and coalesce(new.profile_completion_pct, 0) < 80 then
    raise exception 'Complete at least 80%% of the tutor profile before publishing.';
  end if;
  return new;
end;
$$;

drop trigger if exists tutor_profiles_require_completion_to_publish
  on public.tutor_profiles;
create trigger tutor_profiles_require_completion_to_publish
  before insert or update of is_published on public.tutor_profiles
  for each row execute function private.enforce_published_completion();

-- Reconcile any pre-existing rows; this is a no-op for an empty directory.
select private.recalc_tutor_completion(user_id) from public.tutor_profiles;
