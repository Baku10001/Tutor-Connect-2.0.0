import type {
  AvailabilityRecord,
  DirectoryFilters,
  EducationLevelOption,
  ServiceAreaRecord,
  SubjectOption,
  TeachingMode,
  TutorAvailability,
  TutorCertificateRecord,
  TutorModeConfig,
  TutorProfile,
  TutorQualification,
  TutorReview,
  TutorServiceArea,
  TutorSummary,
  TutorWorkspace,
  TutorWorkspaceSubject,
  UnavailabilityRecord,
} from '@/types/marketplace'
import { getSupabaseClient } from '@/lib/supabase/client'
import { safeStorageName, throwIfError } from '@/lib/supabase/data'
import type { PostgrestError } from '@supabase/supabase-js'

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

export async function fetchCatalog(): Promise<{
  subjects: SubjectOption[]
  levels: EducationLevelOption[]
}> {
  const supabase = getSupabaseClient()
  const [subjectsResult, levelsResult] = await Promise.all([
    supabase
      .from('subjects')
      .select('id, name, slug, icon, category_id')
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('education_levels')
      .select('id, name, slug, sort_order')
      .eq('is_active', true)
      .order('sort_order'),
  ])
  throwIfError(subjectsResult.error, 'Could not load subjects.')
  throwIfError(levelsResult.error, 'Could not load education levels.')
  return {
    subjects: (subjectsResult.data ?? []) as SubjectOption[],
    levels: (levelsResult.data ?? []) as EducationLevelOption[],
  }
}

function normalizeSummary(row: Record<string, unknown>): TutorSummary {
  return {
    tutor_id: String(row.tutor_id),
    full_name: String(row.full_name ?? 'Tutor'),
    avatar_url: (row.avatar_url as string | null) ?? null,
    headline: (row.headline as string | null) ?? null,
    city: (row.city as string | null) ?? null,
    area: (row.area as string | null) ?? null,
    experience_years: Number(row.experience_years ?? 0),
    average_rating: Number(row.average_rating ?? 0),
    review_count: Number(row.review_count ?? 0),
    completed_sessions: Number(row.completed_sessions ?? 0),
    online_rate: row.online_rate === null || row.online_rate === undefined ? null : Number(row.online_rate),
    in_person_rate:
      row.in_person_rate === null || row.in_person_rate === undefined
        ? null
        : Number(row.in_person_rate),
    currency: String(row.currency ?? 'NPR'),
    subjects: (row.subjects as string[] | null) ?? [],
    levels: (row.levels as string[] | null) ?? [],
    modes: (row.modes as string[] | null) ?? [],
    available_days: ((row.available_days as number[] | null) ?? []).map(Number),
    profile_created_at: String(row.profile_created_at ?? new Date().toISOString()),
    total_count: Number(row.total_count ?? 0),
  }
}

function optionalNumber(value: string) {
  if (!value.trim()) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export async function searchTutors(filters: DirectoryFilters, pageSize = 9) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('search_tutors', {
    p_query: filters.query.trim() || null,
    p_subject_id: filters.subjectId || null,
    p_education_level_id: filters.educationLevelId || null,
    p_mode: filters.mode || null,
    p_min_price: optionalNumber(filters.minPrice),
    p_max_price: optionalNumber(filters.maxPrice),
    p_min_experience: optionalNumber(filters.minExperience),
    p_min_rating: optionalNumber(filters.minRating),
    p_city: filters.city.trim() || null,
    p_day_of_week: filters.dayOfWeek === '' ? null : Number(filters.dayOfWeek),
    p_sort: filters.sort,
    p_page: filters.page,
    p_page_size: pageSize,
  })
  throwIfError(error, 'Could not load the tutor directory.')
  const rows = (data ?? []) as Record<string, unknown>[]
  return {
    tutors: rows.map(normalizeSummary),
    total: rows[0] ? Number(rows[0].total_count ?? 0) : 0,
  }
}

export async function fetchTutorProfile(tutorId: string): Promise<TutorProfile | null> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('get_tutor_profile', { p_tutor_id: tutorId })
  throwIfError(error, 'Could not load this tutor profile.')
  if (!data) return null
  const row = data as Record<string, unknown>
  return {
    ...(row as unknown as TutorProfile),
    experience_years: Number(row.experience_years ?? 0),
    average_rating: Number(row.average_rating ?? 0),
    review_count: Number(row.review_count ?? 0),
    completed_sessions: Number(row.completed_sessions ?? 0),
    total_students: Number(row.total_students ?? 0),
    is_favourite: Boolean(row.is_favourite),
    qualifications: (row.qualifications as TutorQualification[]) ?? [],
    verified_certificates: (row.verified_certificates as TutorProfile['verified_certificates']) ?? [],
    subjects: ((row.subjects as TutorProfile['subjects']) ?? []).map((subject) => ({
      ...subject,
      levels: subject.levels ?? [],
    })),
    modes: ((row.modes as TutorProfile['modes']) ?? []).map((mode) => ({
      ...mode,
      hourly_rate: Number(mode.hourly_rate ?? 0),
      travel_fee: Number(mode.travel_fee ?? 0),
    })),
    service_areas: ((row.service_areas as TutorServiceArea[]) ?? []).map((area) => ({
      ...area,
      travel_fee: Number(area.travel_fee ?? 0),
    })),
    availability: ((row.availability as TutorAvailability[]) ?? []).map((slot) => ({
      ...slot,
      day_of_week: Number(slot.day_of_week),
    })),
  }
}

export async function fetchTutorReviews(tutorId: string, page = 1, pageSize = 6) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('get_tutor_reviews', {
    p_tutor_id: tutorId,
    p_page: page,
    p_page_size: pageSize,
  })
  throwIfError(error, 'Could not load tutor reviews.')
  const rows = (data ?? []) as TutorReview[]
  return {
    reviews: rows.map((row) => ({ ...row, rating: Number(row.rating), total_count: Number(row.total_count) })),
    total: rows[0]?.total_count ?? 0,
  }
}

export async function fetchTutorSummaries(tutorIds: string[]) {
  if (tutorIds.length === 0) return []
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('search_tutors', {
    p_tutor_ids: tutorIds,
    p_page: 1,
    p_page_size: Math.min(Math.max(tutorIds.length, 1), 48),
    p_sort: 'rating',
  })
  throwIfError(error, 'Could not load the selected tutors.')
  return ((data ?? []) as Record<string, unknown>[]).map(normalizeSummary)
}

export async function fetchFavouriteTutorIds(studentId: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('favourites')
    .select('tutor_id')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
  throwIfError(error, 'Could not load your saved tutors.')
  return ((data ?? []) as { tutor_id: string }[]).map((row) => row.tutor_id)
}

export async function addFavourite(studentId: string, tutorId: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase
    .from('favourites')
    .insert({ student_id: studentId, tutor_id: tutorId })
  throwIfError(error, 'Could not save this tutor.')
}

export async function removeFavourite(studentId: string, tutorId: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase
    .from('favourites')
    .delete()
    .eq('student_id', studentId)
    .eq('tutor_id', tutorId)
  throwIfError(error, 'Could not remove this saved tutor.')
}

/* --------------------------------------------------------------------------
 * Tutor workspace
 * ----------------------------------------------------------------------- */

function normalizeQualification(row: Record<string, unknown>): TutorQualification {
  return {
    id: String(row.id),
    institution: String(row.institution ?? ''),
    qualification: String(row.qualification ?? ''),
    field_of_study: (row.field_of_study as string | null) ?? null,
    start_year: row.start_year === null ? null : Number(row.start_year),
    end_year: row.end_year === null ? null : Number(row.end_year),
    description: (row.description as string | null) ?? null,
  }
}

export async function fetchTutorWorkspace(userId: string): Promise<TutorWorkspace> {
  const supabase = getSupabaseClient()
  const [
    profileResult,
    tutorResult,
    qualificationsResult,
    certificatesResult,
    subjectsResult,
    modesResult,
    areasResult,
    availabilityResult,
    unavailabilityResult,
    verificationResult,
    statsResult,
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('full_name, avatar_url, city, area, timezone')
      .eq('id', userId)
      .maybeSingle(),
    supabase.from('tutor_profiles').select('*').eq('user_id', userId).maybeSingle(),
    supabase
      .from('tutor_qualifications')
      .select('*')
      .eq('tutor_id', userId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('tutor_certificates')
      .select('*')
      .eq('tutor_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('tutor_subjects')
      .select('id, subject_id, subjects(name, slug)')
      .eq('tutor_id', userId),
    supabase.from('teaching_modes').select('*').eq('tutor_id', userId),
    supabase
      .from('tutor_service_areas')
      .select('*')
      .eq('tutor_id', userId)
      .order('created_at', { ascending: true }),
    supabase
      .from('tutor_availability')
      .select('*')
      .eq('tutor_id', userId)
      .order('day_of_week', { ascending: true })
      .order('start_time', { ascending: true }),
    supabase
      .from('tutor_unavailability')
      .select('*')
      .eq('tutor_id', userId)
      .gte('ends_at', new Date().toISOString())
      .order('starts_at', { ascending: true }),
    supabase
      .from('tutor_verification')
      .select('submitted_at, verified_at, rejection_reason')
      .eq('tutor_id', userId)
      .maybeSingle(),
    supabase
      .from('tutor_stats')
      .select('average_rating, review_count, completed_sessions, total_students')
      .eq('tutor_id', userId)
      .maybeSingle(),
  ])

  const errors: (PostgrestError | null)[] = [
    profileResult.error,
    tutorResult.error,
    qualificationsResult.error,
    certificatesResult.error,
    subjectsResult.error,
    modesResult.error,
    areasResult.error,
    availabilityResult.error,
    unavailabilityResult.error,
    verificationResult.error,
    statsResult.error,
  ]
  const firstError = errors.find(Boolean)
  if (firstError) throwIfError(firstError, 'Could not load your tutor workspace.')
  if (!profileResult.data || !tutorResult.data) {
    throw new Error('The tutor profile row is missing. Contact an administrator to repair the account.')
  }

  const subjectRows = (subjectsResult.data ?? []) as unknown as {
    id: string
    subject_id: string
    subjects: { name: string; slug: string } | { name: string; slug: string }[] | null
  }[]
  const subjectIds = subjectRows.map((row) => row.id)
  let levelRows: {
    tutor_subject_id: string
    education_level_id: string
    education_levels:
      | { name: string; slug: string }
      | { name: string; slug: string }[]
      | null
  }[] = []
  if (subjectIds.length > 0) {
    const { data, error } = await supabase
      .from('tutor_subject_levels')
      .select('tutor_subject_id, education_level_id, education_levels(name, slug)')
      .in('tutor_subject_id', subjectIds)
    throwIfError(error, 'Could not load subject levels.')
    levelRows = data ?? []
  }

  const subjects: TutorWorkspaceSubject[] = subjectRows.map((row) => {
    const subject = firstRelation(row.subjects)
    return {
      id: row.id,
      subject_id: row.subject_id,
      name: subject?.name ?? 'Subject',
      slug: subject?.slug ?? '',
      levels: levelRows
        .filter((level) => level.tutor_subject_id === row.id)
        .map((level) => {
          const educationLevel = firstRelation(level.education_levels)
          return {
            id: level.education_level_id,
            name: educationLevel?.name ?? 'Level',
            slug: educationLevel?.slug ?? '',
          }
        }),
    }
  })

  const tutor = tutorResult.data as Record<string, unknown>
  const stats = (statsResult.data ?? {}) as Record<string, unknown>
  const verification = (verificationResult.data ?? {}) as Record<string, unknown>

  return {
    base: {
      full_name: String(profileResult.data.full_name ?? ''),
      avatar_url: (profileResult.data.avatar_url as string | null) ?? null,
      city: (profileResult.data.city as string | null) ?? null,
      area: (profileResult.data.area as string | null) ?? null,
      timezone: String(profileResult.data.timezone ?? 'Asia/Kathmandu'),
    },
    tutor: {
      user_id: userId,
      headline: (tutor.headline as string | null) ?? null,
      bio: (tutor.bio as string | null) ?? null,
      teaching_methodology: (tutor.teaching_methodology as string | null) ?? null,
      experience_years: Number(tutor.experience_years ?? 0),
      intro_video_url: (tutor.intro_video_url as string | null) ?? null,
      is_published: Boolean(tutor.is_published),
      verification_status: (tutor.verification_status as TutorWorkspace['tutor']['verification_status']) ?? 'draft',
      profile_completion_pct: Number(tutor.profile_completion_pct ?? 0),
      created_at: String(tutor.created_at ?? new Date().toISOString()),
    },
    qualificationRows: ((qualificationsResult.data ?? []) as Record<string, unknown>[]).map(
      normalizeQualification,
    ),
    certificates: (certificatesResult.data ?? []) as TutorCertificateRecord[],
    subjects,
    modes: ((modesResult.data ?? []) as TutorModeConfig[]).map((mode) => ({
      ...mode,
      hourly_rate: mode.hourly_rate === null ? null : Number(mode.hourly_rate),
      travel_fee: Number(mode.travel_fee ?? 0),
    })),
    serviceAreas: (areasResult.data ?? []) as ServiceAreaRecord[],
    availability: (availabilityResult.data ?? []) as AvailabilityRecord[],
    unavailability: (unavailabilityResult.data ?? []) as UnavailabilityRecord[],
    verification: {
      submitted_at: (verification.submitted_at as string | null) ?? null,
      verified_at: (verification.verified_at as string | null) ?? null,
      rejection_reason: (verification.rejection_reason as string | null) ?? null,
    },
    stats: {
      average_rating: Number(stats.average_rating ?? 0),
      review_count: Number(stats.review_count ?? 0),
      completed_sessions: Number(stats.completed_sessions ?? 0),
      total_students: Number(stats.total_students ?? 0),
    },
  }
}

export async function updateProfileBasics(
  userId: string,
  values: {
    full_name: string
    city: string | null
    area: string | null
    timezone: string
  },
) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('profiles').update(values).eq('id', userId)
  throwIfError(error, 'Could not save your profile details.')
}

export async function fetchContact(userId: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('profile_contacts')
    .select('phone, alternate_email')
    .eq('user_id', userId)
    .maybeSingle()
  throwIfError(error, 'Could not load your contact details.')
  return (data as { phone: string | null; alternate_email: string | null } | null) ?? {
    phone: null,
    alternate_email: null,
  }
}

export async function saveContact(
  userId: string,
  values: { phone: string | null; alternateEmail: string | null },
) {
  const supabase = getSupabaseClient()
  // The signup trigger creates the single profile_contacts row; authenticated
  // users only have column-level UPDATE privileges on it, so upserting (which
  // requires INSERT) always failed.
  const { error } = await supabase
    .from('profile_contacts')
    .update({ phone: values.phone, alternate_email: values.alternateEmail })
    .eq('user_id', userId)
  throwIfError(error, 'Could not save your contact details.')
}

export async function updateTutorProfile(
  userId: string,
  values: {
    headline: string | null
    bio: string | null
    teaching_methodology: string | null
    experience_years: number
    intro_video_url: string | null
  },
) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('tutor_profiles').update(values).eq('user_id', userId)
  throwIfError(error, 'Could not save your tutor profile.')
}

export async function saveQualification(
  tutorId: string,
  values: {
    id?: string
    institution: string
    qualification: string
    field_of_study: string | null
    start_year: number | null
    end_year: number | null
    description: string | null
  },
) {
  const supabase = getSupabaseClient()
  const payload = {
    tutor_id: tutorId,
    institution: values.institution,
    qualification: values.qualification,
    field_of_study: values.field_of_study,
    start_year: values.start_year,
    end_year: values.end_year,
    description: values.description,
  }
  if (values.id) {
    const { error } = await supabase
      .from('tutor_qualifications')
      .update(payload)
      .eq('id', values.id)
      .eq('tutor_id', tutorId)
    throwIfError(error, 'Could not update the qualification.')
  } else {
    const { error } = await supabase.from('tutor_qualifications').insert(payload)
    throwIfError(error, 'Could not add the qualification.')
  }
}

export async function deleteQualification(tutorId: string, id: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase
    .from('tutor_qualifications')
    .delete()
    .eq('id', id)
    .eq('tutor_id', tutorId)
  throwIfError(error, 'Could not remove the qualification.')
}

export async function uploadCertificateFile(userId: string, file: File) {
  const supabase = getSupabaseClient()
  const path = `${userId}/${crypto.randomUUID()}-${safeStorageName(file.name)}`
  const { error } = await supabase.storage.from('certificates').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })
  throwIfError(error, 'Could not upload the certificate.')
  return path
}

export async function createCertificateUrl(path: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.storage
    .from('certificates')
    .createSignedUrl(path, 60 * 10)
  throwIfError(error, 'Could not open the certificate file.')
  if (!data) throw new Error('The certificate link could not be created.')
  return data.signedUrl
}

export async function saveCertificate(
  tutorId: string,
  values: {
    title: string
    issuer: string | null
    issued_at: string | null
    storage_path: string
    file_name: string
    mime_type: string
    size_bytes: number
  },
) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('tutor_certificates').insert({
    tutor_id: tutorId,
    title: values.title,
    issuer: values.issuer,
    issued_at: values.issued_at,
    storage_path: values.storage_path,
    file_name: values.file_name,
    mime_type: values.mime_type,
    size_bytes: values.size_bytes,
  })
  throwIfError(error, 'Could not save the certificate details.')
}

export async function deleteCertificate(tutorId: string, certificate: TutorCertificateRecord) {
  const supabase = getSupabaseClient()
  const { error: storageError } = await supabase.storage
    .from('certificates')
    .remove([certificate.storage_path])
  if (storageError) throwIfError(storageError, 'Could not remove the certificate file.')
  const { error } = await supabase
    .from('tutor_certificates')
    .delete()
    .eq('id', certificate.id)
    .eq('tutor_id', tutorId)
  throwIfError(error, 'Could not remove the certificate record.')
}

export async function addTutorSubject(tutorId: string, subjectId: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('tutor_subjects')
    .insert({ tutor_id: tutorId, subject_id: subjectId })
    .select('id')
    .maybeSingle()
  throwIfError(error, 'Could not add the subject.')
  return data?.id as string | undefined
}

export async function removeTutorSubject(tutorId: string, tutorSubjectId: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase
    .from('tutor_subjects')
    .delete()
    .eq('id', tutorSubjectId)
    .eq('tutor_id', tutorId)
  throwIfError(error, 'Could not remove the subject.')
}

export async function saveSubjectLevels(tutorSubjectId: string, levelIds: string[]) {
  const supabase = getSupabaseClient()
  const { error: deleteError } = await supabase
    .from('tutor_subject_levels')
    .delete()
    .eq('tutor_subject_id', tutorSubjectId)
  throwIfError(deleteError, 'Could not update subject levels.')
  if (levelIds.length === 0) return
  const { error } = await supabase.from('tutor_subject_levels').insert(
    levelIds.map((educationLevelId) => ({
      tutor_subject_id: tutorSubjectId,
      education_level_id: educationLevelId,
    })),
  )
  throwIfError(error, 'Could not save subject levels.')
}

export async function saveTeachingMode(
  tutorId: string,
  mode: TeachingMode,
  values: Omit<TutorModeConfig, 'id' | 'tutor_id' | 'mode' | 'currency'> & { currency?: string; hourly_rate: number | null },
) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('teaching_modes').upsert(
    {
      tutor_id: tutorId,
      mode,
      currency: values.currency ?? 'NPR',
      is_enabled: values.is_enabled,
      hourly_rate: values.hourly_rate,
      default_duration_minutes: values.default_duration_minutes,
      min_duration_minutes: values.min_duration_minutes,
      max_duration_minutes: values.max_duration_minutes,
      duration_step_minutes: values.duration_step_minutes,
      online_description: values.online_description,
      max_students_per_session: values.max_students_per_session,
      travel_available: values.travel_available,
      student_visits: values.student_visits,
      external_meeting_allowed: values.external_meeting_allowed,
      max_travel_km: values.max_travel_km,
      travel_fee: values.travel_fee,
      service_area_notes: values.service_area_notes,
    },
    { onConflict: 'tutor_id,mode' },
  )
  throwIfError(error, 'Could not save the teaching service.')
}

export async function addServiceArea(
  tutorId: string,
  teachingModeId: string,
  values: { city: string; area: string | null; radius_km: number | null; travel_fee: number },
) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('tutor_service_areas').insert({
    tutor_id: tutorId,
    teaching_mode_id: teachingModeId,
    city: values.city,
    area: values.area,
    radius_km: values.radius_km,
    travel_fee: values.travel_fee,
  })
  throwIfError(error, 'Could not add the service area.')
}

export async function deleteServiceArea(tutorId: string, id: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase
    .from('tutor_service_areas')
    .delete()
    .eq('id', id)
    .eq('tutor_id', tutorId)
  throwIfError(error, 'Could not remove the service area.')
}

export async function addAvailabilitySlot(
  tutorId: string,
  values: {
    teaching_mode_id: string
    day_of_week: number
    start_time: string
    end_time: string
    timezone: string
  },
) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('tutor_availability').insert({
    tutor_id: tutorId,
    teaching_mode_id: values.teaching_mode_id,
    day_of_week: values.day_of_week,
    start_time: values.start_time,
    end_time: values.end_time,
    timezone: values.timezone,
  })
  throwIfError(error, 'Could not add the availability slot.')
}

export async function deleteAvailabilitySlot(tutorId: string, id: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase
    .from('tutor_availability')
    .delete()
    .eq('id', id)
    .eq('tutor_id', tutorId)
  throwIfError(error, 'Could not remove the availability slot.')
}

export async function addUnavailability(
  tutorId: string,
  values: {
    teaching_mode_id: string | null
    starts_at: string
    ends_at: string
    reason: string | null
  },
) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('tutor_unavailability').insert({
    tutor_id: tutorId,
    teaching_mode_id: values.teaching_mode_id,
    starts_at: values.starts_at,
    ends_at: values.ends_at,
    reason: values.reason,
  })
  throwIfError(error, 'Could not block that time.')
}

export async function deleteUnavailability(tutorId: string, id: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase
    .from('tutor_unavailability')
    .delete()
    .eq('id', id)
    .eq('tutor_id', tutorId)
  throwIfError(error, 'Could not remove the blocked time.')
}

export async function submitTutorVerification() {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('submit_tutor_verification')
  throwIfError(error, 'Could not submit the verification request.')
  return data
}

export async function setTutorPublished(isPublished: boolean) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('publish_tutor_profile', {
    p_is_published: isPublished,
  })
  throwIfError(error, 'Could not update the published state.')
  return Boolean(data)
}

export async function completeTutorOnboarding() {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('complete_tutor_onboarding')
  throwIfError(error, 'Could not complete tutor onboarding.')
  return Number(data)
}

export async function completeStudentOnboarding(educationLevelId: string | null, learningGoals: string | null) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('complete_student_onboarding', {
    p_education_level_id: educationLevelId,
    p_learning_goals: learningGoals,
  })
  throwIfError(error, 'Could not save your onboarding details.')
}

export async function saveAvatarUrl(userId: string, avatarUrl: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase
    .from('profiles')
    .update({ avatar_url: avatarUrl })
    .eq('id', userId)
  throwIfError(error, 'Could not save the profile photo.')
}

export async function uploadAvatar(userId: string, file: File) {
  const supabase = getSupabaseClient()
  const path = `${userId}/${crypto.randomUUID()}-${safeStorageName(file.name)}`
  const { error } = await supabase.storage.from('avatars').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })
  throwIfError(error, 'Could not upload the profile photo.')
  const { data } = supabase.storage.from('avatars').getPublicUrl(path)
  return data.publicUrl
}


