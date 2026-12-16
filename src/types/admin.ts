import type { AccountStatus, AppRole } from '@/types/auth'
import type { BookingStatus } from '@/types/bookings'
import type { ModerationStatus } from '@/types/learning'
import type {
  TeachingMode,
  TutorQualification,
  VerificationStatus,
} from '@/types/marketplace'

export type AdminDashboardStats = {
  total_users: number
  active_users: number
  suspended_users: number
  new_users_30d: number
  tutors_pending: number
  tutors_verified: number
  tutors_published: number
  total_bookings: number
  pending_bookings: number
  completed_bookings: number
  total_reviews: number
  flagged_reviews: number
  open_reports: number
  unread_admin_notifications: number
}

export type AdminTutorVerification = {
  tutor_id: string
  full_name: string
  avatar_url: string | null
  headline: string | null
  city: string | null
  area: string | null
  experience_years: number
  verification_status: VerificationStatus
  is_published: boolean
  profile_completion_pct: number
  submitted_at: string | null
  verified_at: string | null
  rejection_reason: string | null
  qualification_count: number
  verified_certificate_count: number
  total_count: number
}

export type AdminTutorCertificateDetail = {
  id: string
  title: string
  issuer: string | null
  issued_at: string | null
  storage_path: string
  file_name: string
  mime_type: string
  size_bytes: number
  is_verified: boolean
  created_at: string
}

export type AdminTutorSubjectDetail = {
  id: string
  subject_id: string
  name: string
  slug: string
  icon: string | null
  is_active: boolean
  levels: { id: string; name: string; slug: string }[]
}

export type AdminTutorModeDetail = {
  id: string
  mode: TeachingMode
  is_enabled: boolean
  hourly_rate: number | null
  currency: string
  default_duration_minutes: number
  min_duration_minutes: number
  max_duration_minutes: number
  duration_step_minutes: number
  online_description: string | null
  max_students_per_session: number
  travel_available: boolean
  student_visits: boolean
  external_meeting_allowed: boolean
  max_travel_km: number | null
  travel_fee: number
  service_area_notes: string | null
}

export type AdminTutorServiceAreaDetail = {
  id: string
  teaching_mode_id: string
  city: string
  area: string | null
  radius_km: number | null
  travel_fee: number
  is_active: boolean
}

export type AdminTutorAvailabilityDetail = {
  id: string
  teaching_mode_id: string
  day_of_week: number
  start_time: string
  end_time: string
  timezone: string
  valid_from: string | null
  valid_to: string | null
  is_active: boolean
}

export type AdminTutorVerificationDetail = {
  tutor_id: string
  full_name: string
  avatar_url: string | null
  email: string | null
  headline: string | null
  bio: string | null
  teaching_methodology: string | null
  experience_years: number
  intro_video_url: string | null
  city: string | null
  area: string | null
  timezone: string
  account_status: AccountStatus
  role: AppRole
  verification_status: VerificationStatus
  is_published: boolean
  profile_completion_pct: number
  submitted_at: string | null
  verified_at: string | null
  rejection_reason: string | null
  admin_notes: string | null
  created_at: string
  average_rating: number
  review_count: number
  completed_sessions: number
  total_students: number
  qualifications: TutorQualification[]
  certificates: AdminTutorCertificateDetail[]
  subjects: AdminTutorSubjectDetail[]
  modes: AdminTutorModeDetail[]
  service_areas: AdminTutorServiceAreaDetail[]
  availability: AdminTutorAvailabilityDetail[]
}

export type AdminUser = {
  user_id: string
  full_name: string
  email: string | null
  role: AppRole
  account_status: AccountStatus
  city: string | null
  created_at: string
  onboarding_completed_at: string | null
  tutor_verification_status: VerificationStatus | null
  total_count: number
}

export type AdminSubject = {
  id: string
  category_id: string | null
  category_name: string | null
  name: string
  slug: string
  description: string | null
  is_active: boolean
  tutor_count: number
  total_count: number
}

export type AdminBooking = {
  id: string
  student_id: string
  student_name: string
  tutor_id: string
  tutor_name: string
  subject_name: string
  teaching_mode: TeachingMode
  starts_at: string
  ends_at: string
  status: BookingStatus
  total_price: number
  currency: string
  created_at: string
  total_count: number
}

export type AdminReview = {
  id: string
  booking_id: string
  student_id: string
  student_name: string
  tutor_id: string
  tutor_name: string
  rating: number
  review_text: string | null
  moderation_status: ModerationStatus
  is_featured: boolean
  created_at: string
  total_count: number
}

export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed'
export type ReportTargetType = 'user' | 'review' | 'booking' | 'message' | 'profile'

export type ContentReport = {
  id: string
  reporter_id: string
  reporter_name: string
  target_type: ReportTargetType
  target_id: string
  reason: string
  details: string | null
  status: ReportStatus
  resolution_note: string | null
  resolved_by: string | null
  resolved_at: string | null
  created_at: string
  total_count: number
}

export type AdminAction = {
  id: string
  actor_id: string | null
  actor_name: string | null
  action: string
  target_type: string | null
  target_id: string | null
  metadata: Record<string, unknown>
  created_at: string
  total_count: number
}

export type PlatformSetting = {
  key: string
  value: unknown
  description: string | null
  is_public: boolean
  updated_by: string | null
  updated_at: string
}

export const reportStatusLabels: Record<ReportStatus, string> = {
  open: 'Open',
  reviewing: 'Reviewing',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
}
