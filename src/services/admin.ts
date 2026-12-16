import type {
  AdminAction,
  AdminBooking,
  AdminDashboardStats,
  AdminReview,
  AdminSubject,
  AdminTutorVerification,
  AdminTutorVerificationDetail,
  AdminUser,
  ContentReport,
  PlatformSetting,
  ReportStatus,
  ReportTargetType,
} from '@/types/admin'
import type { TutorCertificateRecord, TutorQualification } from '@/types/marketplace'
import { getSupabaseClient } from '@/lib/supabase/client'
import { throwIfError } from '@/lib/supabase/data'

export async function fetchAdminStats(): Promise<AdminDashboardStats> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('admin_dashboard_stats')
  throwIfError(error, 'Could not load the administration overview.')
  return data as AdminDashboardStats
}

export async function fetchAdminVerifications(options: {
  status?: string
  search?: string
  page?: number
  pageSize?: number
}) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('admin_list_tutor_verifications', {
    p_status: options.status || 'pending',
    p_search: options.search?.trim() || null,
    p_page: options.page ?? 1,
    p_page_size: options.pageSize ?? 20,
  })
  throwIfError(error, 'Could not load the verification queue.')
  const rows = (data ?? []) as AdminTutorVerification[]
  return {
    rows: rows.map((row) => ({
      ...row,
      experience_years: Number(row.experience_years),
      profile_completion_pct: Number(row.profile_completion_pct),
      qualification_count: Number(row.qualification_count),
      verified_certificate_count: Number(row.verified_certificate_count),
      total_count: Number(row.total_count),
    })),
    total: rows[0]?.total_count ?? 0,
  }
}

export async function fetchAdminTutorDetail(
  tutorId: string,
): Promise<AdminTutorVerificationDetail> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('admin_get_tutor_verification_detail', {
    p_tutor_id: tutorId,
  })
  throwIfError(error, 'Could not load the tutor profile.')
  if (!data) throw new Error('Tutor profile not found.')
  const row = data as Record<string, unknown>
  return {
    ...(row as unknown as AdminTutorVerificationDetail),
    experience_years: Number(row.experience_years ?? 0),
    profile_completion_pct: Number(row.profile_completion_pct ?? 0),
    average_rating: Number(row.average_rating ?? 0),
    review_count: Number(row.review_count ?? 0),
    completed_sessions: Number(row.completed_sessions ?? 0),
    total_students: Number(row.total_students ?? 0),
    qualifications: (row.qualifications as AdminTutorVerificationDetail['qualifications']) ?? [],
    certificates: (
      (row.certificates as AdminTutorVerificationDetail['certificates']) ?? []
    ).map((certificate) => ({
      ...certificate,
      size_bytes: Number(certificate.size_bytes ?? 0),
    })),
    subjects: ((row.subjects as AdminTutorVerificationDetail['subjects']) ?? []).map(
      (subject) => ({
        ...subject,
        levels: subject.levels ?? [],
      }),
    ),
    modes: ((row.modes as AdminTutorVerificationDetail['modes']) ?? []).map((mode) => ({
      ...mode,
      hourly_rate: mode.hourly_rate === null || mode.hourly_rate === undefined
        ? null
        : Number(mode.hourly_rate),
      max_travel_km:
        mode.max_travel_km === null || mode.max_travel_km === undefined
          ? null
          : Number(mode.max_travel_km),
      travel_fee: Number(mode.travel_fee ?? 0),
      default_duration_minutes: Number(mode.default_duration_minutes ?? 0),
      min_duration_minutes: Number(mode.min_duration_minutes ?? 0),
      max_duration_minutes: Number(mode.max_duration_minutes ?? 0),
      duration_step_minutes: Number(mode.duration_step_minutes ?? 0),
      max_students_per_session: Number(mode.max_students_per_session ?? 0),
    })),
    service_areas: (
      (row.service_areas as AdminTutorVerificationDetail['service_areas']) ?? []
    ).map((area) => ({
      ...area,
      travel_fee: Number(area.travel_fee ?? 0),
      radius_km: area.radius_km === null || area.radius_km === undefined ? null : Number(area.radius_km),
    })),
    availability: (
      (row.availability as AdminTutorVerificationDetail['availability']) ?? []
    ).map((slot) => ({
      ...slot,
      day_of_week: Number(slot.day_of_week),
    })),
  }
}

export async function reviewTutorVerification(
  tutorId: string,
  decision: 'approve' | 'reject' | 'reset',
  reason?: string,
) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('admin_review_tutor', {
    p_tutor_id: tutorId,
    p_decision: decision,
    p_reason: reason?.trim() || null,
  })
  throwIfError(error, 'Could not update the verification decision.')
}

export async function fetchTutorCredentials(tutorId: string) {
  const supabase = getSupabaseClient()
  const [qualificationsResult, certificatesResult] = await Promise.all([
    supabase
      .from('tutor_qualifications')
      .select('*')
      .eq('tutor_id', tutorId)
      .order('sort_order'),
    supabase
      .from('tutor_certificates')
      .select('*')
      .eq('tutor_id', tutorId)
      .order('created_at', { ascending: false }),
  ])
  throwIfError(qualificationsResult.error, 'Could not load the tutor qualifications.')
  throwIfError(certificatesResult.error, 'Could not load the tutor certificates.')
  return {
    qualifications: (qualificationsResult.data ?? []) as TutorQualification[],
    certificates: (certificatesResult.data ?? []) as TutorCertificateRecord[],
  }
}

export async function createCertificateUrl(path: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.storage
    .from('certificates')
    .createSignedUrl(path, 60 * 10)
  throwIfError(error, 'Could not open the certificate file.')
  if (!data?.signedUrl) throw new Error('The certificate link could not be created.')
  return data.signedUrl
}

export async function setCertificateVerification(certificateId: string, verified: boolean) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('admin_set_certificate_verification', {
    p_certificate_id: certificateId,
    p_verified: verified,
  })
  throwIfError(error, 'Could not update the certificate verification.')
  return Boolean(data)
}

export async function fetchAdminUsers(options: {
  search?: string
  role?: string
  status?: string
  page?: number
  pageSize?: number
}) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('admin_list_users', {
    p_search: options.search?.trim() || null,
    p_role: options.role || null,
    p_status: options.status || null,
    p_page: options.page ?? 1,
    p_page_size: options.pageSize ?? 25,
  })
  throwIfError(error, 'Could not load user accounts.')
  const rows = (data ?? []) as AdminUser[]
  return { rows: rows.map((row) => ({ ...row, total_count: Number(row.total_count) })), total: rows[0]?.total_count ?? 0 }
}

export async function setUserStatus(userId: string, status: 'active' | 'suspended' | 'deleted', reason?: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('admin_set_user_status', {
    p_user_id: userId,
    p_status: status,
    p_reason: reason?.trim() || null,
  })
  throwIfError(error, 'Could not update the account status.')
}

export async function setUserRole(userId: string, role: 'student' | 'tutor') {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('admin_set_user_role', {
    p_user_id: userId,
    p_role: role,
  })
  throwIfError(error, 'Could not update the account role.')
}

export type CreateAdminUserInput = {
  fullName: string
  email: string
  password: string
  role: 'student' | 'tutor'
  phone?: string
  city?: string
}

export type CreatedAdminUser = {
  id: string
  email: string
  full_name: string
  role: 'student' | 'tutor'
}

async function readFunctionErrorMessage(error: unknown) {
  if (!error || typeof error !== 'object') return null
  const context = 'context' in error ? (error as { context?: unknown }).context : null
  if (!context || typeof context !== 'object' || !('json' in context)) return null
  const response = context as { json?: unknown }
  if (typeof response.json !== 'function') return null
  try {
    const payload = (await (response.json as () => Promise<unknown>)()) as { error?: unknown }
    return typeof payload?.error === 'string' && payload.error.trim() ? payload.error.trim() : null
  } catch {
    return null
  }
}

/**
 * Creates an email-confirmed student or tutor account through the
 * `admin-create-account` Edge Function. The server verifies that the caller is
 * an active administrator; the browser never receives a service-role key.
 */
export type CreateAdminUserResult = {
  user: CreatedAdminUser
  partial: boolean
  warning: string | null
}

export async function createAdminUser(input: CreateAdminUserInput): Promise<CreateAdminUserResult> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.functions.invoke<{
    user?: CreatedAdminUser
    status?: string
    warning?: string
    issues?: string[]
  }>(
    'admin-create-account',
    {
      body: {
        fullName: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        password: input.password,
        role: input.role,
        phone: input.phone?.trim() || undefined,
        city: input.city?.trim() || undefined,
      },
    },
  )

  if (error) {
    const functionMessage = await readFunctionErrorMessage(error)
    if (functionMessage) throw new Error(functionMessage)
    if (error.name === 'FunctionsFetchError') {
      throw new Error(
        'Could not reach the account creation service. Check your connection and try again.',
      )
    }
    throw new Error('Could not create the account. Check the details and try again.')
  }

  const user = data?.user
  if (!user?.id) {
    throw new Error('The account was created but no details were returned. Refresh the user list.')
  }
  const warning = typeof data?.warning === 'string' && data.warning.trim() ? data.warning.trim() : null
  const partial = data?.status === 'partial' || Boolean(warning)
  return {
    user,
    partial,
    warning: partial
      ? (warning ?? 'Account created, but some setup could not be completed. Review the account before sharing credentials.')
      : null,
  }
}

export async function fetchAdminSubjects(options: { search?: string; page?: number; pageSize?: number }) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('admin_list_subjects', {
    p_search: options.search?.trim() || null,
    p_page: options.page ?? 1,
    p_page_size: options.pageSize ?? 100,
  })
  throwIfError(error, 'Could not load subjects.')
  const rows = (data ?? []) as AdminSubject[]
  return { rows: rows.map((row) => ({ ...row, tutor_count: Number(row.tutor_count) })), total: rows[0]?.total_count ?? 0 }
}

export async function fetchSubjectCategories() {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('subject_categories')
    .select('id, name, slug, is_active')
    .order('sort_order')
  throwIfError(error, 'Could not load subject categories.')
  return (data ?? []) as { id: string; name: string; slug: string; is_active: boolean }[]
}

export async function saveSubject(values: {
  id: string | null
  name: string
  slug: string
  categoryId: string | null
  description: string | null
  isActive: boolean
}) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('admin_save_subject', {
    p_id: values.id,
    p_name: values.name,
    p_slug: values.slug,
    p_category_id: values.categoryId,
    p_description: values.description,
    p_is_active: values.isActive,
  })
  throwIfError(error, 'Could not save the subject.')
}

export async function fetchAdminBookings(options: {
  status?: string
  search?: string
  page?: number
  pageSize?: number
}) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('admin_list_bookings', {
    p_status: options.status || null,
    p_search: options.search?.trim() || null,
    p_page: options.page ?? 1,
    p_page_size: options.pageSize ?? 25,
  })
  throwIfError(error, 'Could not load bookings.')
  const rows = (data ?? []) as AdminBooking[]
  return {
    rows: rows.map((row) => ({ ...row, total_price: Number(row.total_price), total_count: Number(row.total_count) })),
    total: rows[0]?.total_count ?? 0,
  }
}

export async function fetchAdminReviews(options: { status?: string; page?: number; pageSize?: number }) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('admin_list_reviews', {
    p_status: options.status || null,
    p_page: options.page ?? 1,
    p_page_size: options.pageSize ?? 25,
  })
  throwIfError(error, 'Could not load reviews.')
  const rows = (data ?? []) as AdminReview[]
  return {
    rows: rows.map((row) => ({ ...row, rating: Number(row.rating), total_count: Number(row.total_count) })),
    total: rows[0]?.total_count ?? 0,
  }
}

export async function moderateReview(
  reviewId: string,
  status: 'visible' | 'hidden' | 'flagged',
  isFeatured: boolean | null,
) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('admin_moderate_review', {
    p_review_id: reviewId,
    p_status: status,
    p_is_featured: isFeatured,
  })
  throwIfError(error, 'Could not update the review.')
}

export async function fetchAdminReports(options: { status?: string; page?: number; pageSize?: number }) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('admin_list_reports', {
    p_status: options.status || null,
    p_page: options.page ?? 1,
    p_page_size: options.pageSize ?? 25,
  })
  throwIfError(error, 'Could not load reports.')
  const rows = (data ?? []) as ContentReport[]
  return { rows: rows.map((row) => ({ ...row, total_count: Number(row.total_count) })), total: rows[0]?.total_count ?? 0 }
}

export async function resolveReport(reportId: string, status: Exclude<ReportStatus, 'open'>, note?: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('admin_resolve_report', {
    p_report_id: reportId,
    p_status: status,
    p_note: note?.trim() || null,
  })
  throwIfError(error, 'Could not update the report.')
}

export async function fetchAdminSettings(): Promise<PlatformSetting[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('admin_list_settings')
  throwIfError(error, 'Could not load platform settings.')
  return (data ?? []) as PlatformSetting[]
}

export async function updateSetting(key: string, value: unknown, isPublic: boolean, description: string | null) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('admin_update_setting', {
    p_key: key,
    p_value: value,
    p_is_public: isPublic,
    p_description: description?.trim() || null,
  })
  throwIfError(error, 'Could not save the platform setting.')
}

export async function fetchAdminAudit(options: { page?: number; pageSize?: number }) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('admin_list_audit', {
    p_page: options.page ?? 1,
    p_page_size: options.pageSize ?? 25,
  })
  throwIfError(error, 'Could not load the audit trail.')
  const rows = (data ?? []) as AdminAction[]
  return { rows: rows.map((row) => ({ ...row, total_count: Number(row.total_count) })), total: rows[0]?.total_count ?? 0 }
}

export type { ReportTargetType }
