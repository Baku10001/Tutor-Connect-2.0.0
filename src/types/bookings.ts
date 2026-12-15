import type { TeachingMode } from '@/types/marketplace'

export type BookingStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'cancelled'
  | 'completed'
  | 'rescheduled'

export type LocationType = 'online' | 'student_place' | 'tutor_place' | 'external'

export type Booking = {
  id: string
  student_id: string
  tutor_id: string
  teaching_mode_id: string | null
  teaching_mode: TeachingMode
  subject_id: string | null
  subject_name: string
  education_level_id: string | null
  starts_at: string
  ends_at: string
  duration_minutes: number
  timezone: string
  status: BookingStatus
  agreed_hourly_rate: number
  currency: string
  total_price: number
  student_notes: string | null
  tutor_notes: string | null
  location_type: LocationType
  location_text: string | null
  meeting_url: string | null
  cancellation_reason: string | null
  cancelled_by: string | null
  rescheduled_from_booking_id: string | null
  expires_at: string | null
  accepted_at: string | null
  completed_at: string | null
  cancelled_at: string | null
  created_at: string
  updated_at: string
}

export type BookingListItem = Booking & {
  counterpart_name: string
  counterpart_avatar_url: string | null
  review_id: string | null
  review_rating: number | null
  classroom_status: 'scheduled' | 'live' | 'ended' | 'cancelled' | null
  classroom_url: string | null
  reschedule_request: RescheduleRequest | null
}

export type BookingEvent = {
  id: string
  booking_id: string
  actor_id: string | null
  event_type: string
  from_status: BookingStatus | null
  to_status: BookingStatus | null
  metadata: Record<string, unknown>
  created_at: string
}

export type RescheduleRequest = {
  id: string
  booking_id: string
  requested_by: string
  proposed_starts_at: string
  proposed_ends_at: string
  reason: string | null
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled'
  created_at: string
}

export type NotificationType =
  | 'booking_request'
  | 'booking_accepted'
  | 'booking_rejected'
  | 'booking_cancelled'
  | 'booking_rescheduled'
  | 'booking_completed'
  | 'new_message'
  | 'upcoming_session'
  | 'new_review'
  | 'review_moderated'
  | 'account_status'
  | 'system'

export type Notification = {
  id: string
  user_id: string
  type: NotificationType
  title: string
  body: string | null
  href: string | null
  entity_type: string | null
  entity_id: string | null
  read_at: string | null
  created_at: string
}

export type DashboardSession = {
  booking_id: string
  subject_name: string
  starts_at: string
  ends_at: string
  teaching_mode: TeachingMode
  status: BookingStatus
  total_price: number
  currency: string
  location_type: LocationType
  tutor_id?: string
  tutor_name?: string
  student_id?: string
  student_name?: string
}

export type StudentDashboard = {
  upcoming_count: number
  pending_count: number
  completed_count: number
  favourite_count: number
  unread_notifications: number
  next_session: DashboardSession | null
  recent_notifications: Notification[]
}

export type TutorDashboard = {
  pending_count: number
  upcoming_count: number
  today_count: number
  completed_count: number
  active_students: number
  month_value: number
  average_rating: number
  review_count: number
  verification_status: 'draft' | 'pending' | 'verified' | 'rejected'
  is_published: boolean
  profile_completion_pct: number
  unread_notifications: number
  next_session: DashboardSession | null
  recent_notifications: Notification[]
}

export type BusySlot = {
  starts_at: string
  ends_at: string
}

export type AvailableSlot = {
  startsAt: string
  endsAt: string
  label: string
}

export const bookingStatusLabels: Record<BookingStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Declined',
  cancelled: 'Cancelled',
  completed: 'Completed',
  rescheduled: 'Rescheduled',
}

export const bookingStatusVariants: Record<
  BookingStatus,
  'warning' | 'success' | 'destructive' | 'secondary' | 'cyan' | 'outline'
> = {
  pending: 'warning',
  accepted: 'success',
  rejected: 'destructive',
  cancelled: 'secondary',
  completed: 'cyan',
  rescheduled: 'outline',
}

export const locationLabels: Record<LocationType, string> = {
  online: 'Online',
  student_place: 'Tutor travels to the student',
  tutor_place: 'Student visits the tutor',
  external: 'Agreed external location',
}
