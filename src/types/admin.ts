import type { AccountStatus, AppRole } from '@/types/auth'
import type { BookingStatus } from '@/types/bookings'
import type { ModerationStatus } from '@/types/learning'
import type { TeachingMode, VerificationStatus } from '@/types/marketplace'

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
