-- Admin verification profile detail.
--
-- get_tutor_profile() intentionally returns only verified, published, active
-- tutors. Administrators reviewing a pending, rejected, or draft tutor need
-- the full submitted profile (including unverified certificates, disabled
-- modes, and availability dates) without publishing it. This RPC is
-- admin-gated and returns a single JSON payload for the review dialog.

create or replace function public.admin_get_tutor_verification_detail(p_tutor_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  perform private.require_admin();

  select jsonb_build_object(
    'tutor_id', tp.user_id,
    'full_name', p.full_name,
    'avatar_url', p.avatar_url,
    'email', u.email::text,
    'headline', tp.headline,
    'bio', tp.bio,
    'teaching_methodology', tp.teaching_methodology,
    'experience_years', tp.experience_years,
    'intro_video_url', tp.intro_video_url,
    'city', p.city,
    'area', p.area,
    'timezone', p.timezone,
    'account_status', p.account_status,
    'role', ur.role,
    'verification_status', tp.verification_status,
    'is_published', tp.is_published,
    'profile_completion_pct', tp.profile_completion_pct,
    'submitted_at', tv.submitted_at,
    'verified_at', tv.verified_at,
    'rejection_reason', tv.rejection_reason,
    'admin_notes', tv.admin_notes,
    'created_at', tp.created_at,
    'average_rating', coalesce(st.average_rating, 0),
    'review_count', coalesce(st.review_count, 0),
    'completed_sessions', coalesce(st.completed_sessions, 0),
    'total_students', coalesce(st.total_students, 0),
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
    'certificates', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'title', c.title,
        'issuer', c.issuer,
        'issued_at', c.issued_at,
        'storage_path', c.storage_path,
        'file_name', c.file_name,
        'mime_type', c.mime_type,
        'size_bytes', c.size_bytes,
        'is_verified', c.is_verified,
        'created_at', c.created_at
      ) order by c.created_at desc)
      from public.tutor_certificates c
      where c.tutor_id = tp.user_id
    ), '[]'::jsonb),
    'subjects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', ts.id,
        'subject_id', ts.subject_id,
        'name', s.name,
        'slug', s.slug,
        'icon', s.icon,
        'is_active', s.is_active,
        'levels', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', el.id,
            'name', el.name,
            'slug', el.slug
          ) order by el.sort_order, el.name)
          from public.tutor_subject_levels tsl
          join public.education_levels el on el.id = tsl.education_level_id
          where tsl.tutor_subject_id = ts.id
        ), '[]'::jsonb)
      ) order by s.name)
      from public.tutor_subjects ts
      join public.subjects s on s.id = ts.subject_id
      where ts.tutor_id = tp.user_id
    ), '[]'::jsonb),
    'modes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', tm.id,
        'mode', tm.mode,
        'is_enabled', tm.is_enabled,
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
      where tm.tutor_id = tp.user_id
    ), '[]'::jsonb),
    'service_areas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', tsa.id,
        'teaching_mode_id', tsa.teaching_mode_id,
        'city', tsa.city,
        'area', tsa.area,
        'radius_km', tsa.radius_km,
        'travel_fee', tsa.travel_fee,
        'is_active', tsa.is_active
      ) order by tsa.city, tsa.area)
      from public.tutor_service_areas tsa
      where tsa.tutor_id = tp.user_id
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
        'valid_to', av.valid_to,
        'is_active', av.is_active
      ) order by av.day_of_week, av.start_time)
      from public.tutor_availability av
      where av.tutor_id = tp.user_id
    ), '[]'::jsonb)
  )
  into v_result
  from public.tutor_profiles tp
  join public.profiles p on p.id = tp.user_id
  join public.user_roles ur on ur.user_id = tp.user_id
  left join auth.users u on u.id = tp.user_id
  left join public.tutor_stats st on st.tutor_id = tp.user_id
  left join public.tutor_verification tv on tv.tutor_id = tp.user_id
  where tp.user_id = p_tutor_id;

  if v_result is null then
    raise exception 'Tutor profile not found.';
  end if;

  return v_result;
end;
$$;

revoke all on function public.admin_get_tutor_verification_detail(uuid) from public, anon, authenticated;
grant execute on function public.admin_get_tutor_verification_detail(uuid) to authenticated;

comment on function public.admin_get_tutor_verification_detail(uuid) is
  'Admin-only full profile payload for reviewing pending or rejected tutor applications.';
