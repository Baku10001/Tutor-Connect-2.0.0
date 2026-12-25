import type {
  Booking,
  BookingEvent,
  BookingListItem,
  BookingStatus,
  BusySlot,
  Notification,
  RescheduleRequest,
  StudentDashboard,
  TutorDashboard,
} from '@/types/bookings'
import type { TutorStudent } from '@/types/learning'
import { getSupabaseClient } from '@/lib/supabase/client'
import { throwIfError } from '@/lib/supabase/data'

function nestedOne<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

export async function fetchStudentDashboard(): Promise<StudentDashboard> {
  const supabase = getSupabaseClient()
  await syncUpcomingSessionNotifications()
  const { data, error } = await supabase.rpc('get_student_dashboard')
  throwIfError(error, 'Could not load the student overview.')
  return data as StudentDashboard
}

export async function fetchTutorDashboard(): Promise<TutorDashboard> {
  const supabase = getSupabaseClient()
  await syncUpcomingSessionNotifications()
  const { data, error } = await supabase.rpc('get_tutor_dashboard')
  throwIfError(error, 'Could not load the tutor overview.')
  return data as TutorDashboard
}

export async function fetchStudentBookings(studentId: string): Promise<BookingListItem[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('bookings')
    .select('*, reviews(id, rating), classrooms(status, room_url)')
    .eq('student_id', studentId)
    .order('starts_at', { ascending: false })
  throwIfError(error, 'Could not load your bookings.')

  const rows = (data ?? []) as (Booking & {
    reviews: { id: string; rating: number }[] | null
    classrooms: { status: BookingListItem['classroom_status']; room_url: string | null }[] | null
  })[]
  if (rows.length === 0) return []

  const counterpartIds = Array.from(new Set(rows.map((row) => row.tutor_id)))
  const [profilesResult, rescheduleResult] = await Promise.all([
    supabase.from('profiles').select('id, full_name, avatar_url').in('id', counterpartIds),
    supabase
      .from('booking_reschedule_requests')
      .select('*')
      .in(
        'booking_id',
        rows.map((row) => row.id),
      )
      .eq('status', 'pending'),
  ])
  throwIfError(profilesResult.error, 'Could not load the tutor names on your bookings.')
  throwIfError(rescheduleResult.error, 'Could not load pending reschedule requests.')

  const profiles = new Map(
    ((profilesResult.data ?? []) as { id: string; full_name: string; avatar_url: string | null }[]).map(
      (profile) => [profile.id, profile],
    ),
  )
  const reschedules = new Map(
    ((rescheduleResult.data ?? []) as RescheduleRequest[]).map((request) => [
      request.booking_id,
      request,
    ]),
  )

  return rows.map((row) => {
    const review = nestedOne(row.reviews)
    const classroom = nestedOne(row.classrooms)
    const tutor = profiles.get(row.tutor_id)
    return {
      ...row,
      agreed_hourly_rate: Number(row.agreed_hourly_rate),
      total_price: Number(row.total_price),
      counterpart_name: tutor?.full_name ?? 'Tutor',
      counterpart_avatar_url: tutor?.avatar_url ?? null,
      review_id: review?.id ?? null,
      review_rating: review ? Number(review.rating) : null,
      classroom_status: classroom?.status ?? null,
      classroom_url: classroom?.room_url ?? null,
      reschedule_request: reschedules.get(row.id) ?? null,
    }
  })
}

export async function fetchTutorBookings(tutorId: string): Promise<BookingListItem[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('bookings')
    .select('*, reviews(id, rating), classrooms(status, room_url)')
    .eq('tutor_id', tutorId)
    .order('starts_at', { ascending: false })
  throwIfError(error, 'Could not load the booking list.')

  const rows = (data ?? []) as (Booking & {
    reviews: { id: string; rating: number }[] | null
    classrooms: { status: BookingListItem['classroom_status']; room_url: string | null }[] | null
  })[]
  if (rows.length === 0) return []

  const counterpartIds = Array.from(new Set(rows.map((row) => row.student_id)))
  const [profilesResult, rescheduleResult] = await Promise.all([
    supabase.from('profiles').select('id, full_name, avatar_url').in('id', counterpartIds),
    supabase
      .from('booking_reschedule_requests')
      .select('*')
      .in(
        'booking_id',
        rows.map((row) => row.id),
      )
      .eq('status', 'pending'),
  ])
  throwIfError(profilesResult.error, 'Could not load the student names on your bookings.')
  throwIfError(rescheduleResult.error, 'Could not load pending reschedule requests.')

  const profiles = new Map(
    ((profilesResult.data ?? []) as { id: string; full_name: string; avatar_url: string | null }[]).map(
      (profile) => [profile.id, profile],
    ),
  )
  const reschedules = new Map(
    ((rescheduleResult.data ?? []) as RescheduleRequest[]).map((request) => [
      request.booking_id,
      request,
    ]),
  )

  return rows.map((row) => {
    const review = nestedOne(row.reviews)
    const classroom = nestedOne(row.classrooms)
    const student = profiles.get(row.student_id)
    return {
      ...row,
      agreed_hourly_rate: Number(row.agreed_hourly_rate),
      total_price: Number(row.total_price),
      counterpart_name: student?.full_name ?? 'Student',
      counterpart_avatar_url: student?.avatar_url ?? null,
      review_id: review?.id ?? null,
      review_rating: review ? Number(review.rating) : null,
      classroom_status: classroom?.status ?? null,
      classroom_url: classroom?.room_url ?? null,
      reschedule_request: reschedules.get(row.id) ?? null,
    }
  })
}

export async function fetchBooking(bookingId: string): Promise<Booking | null> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.from('bookings').select('*').eq('id', bookingId).maybeSingle()
  throwIfError(error, 'Could not load this booking.')
  if (!data) return null
  return {
    ...(data as Booking),
    agreed_hourly_rate: Number((data as Booking).agreed_hourly_rate),
    total_price: Number((data as Booking).total_price),
  }
}

export async function fetchBookingEvents(bookingId: string): Promise<BookingEvent[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('booking_events')
    .select('*')
    .eq('booking_id', bookingId)
    .order('created_at', { ascending: true })
  throwIfError(error, 'Could not load the booking history.')
  return (data ?? []) as BookingEvent[]
}

export async function createBooking(values: {
  tutorId: string
  teachingModeId: string
  subjectId: string
  educationLevelId: string | null
  startsAt: string
  durationMinutes: number
  locationType: 'online' | 'student_place' | 'tutor_place' | 'external'
  locationText: string | null
  studentNotes: string | null
}) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('create_booking', {
    p_tutor_id: values.tutorId,
    p_teaching_mode_id: values.teachingModeId,
    p_subject_id: values.subjectId,
    p_education_level_id: values.educationLevelId,
    p_starts_at: values.startsAt,
    p_duration_minutes: values.durationMinutes,
    p_location_type: values.locationType,
    p_location_text: values.locationText,
    p_student_notes: values.studentNotes,
  })
  throwIfError(error, 'Could not create the booking request.')
  return data as string
}

export async function respondToBooking(
  bookingId: string,
  action: 'accept' | 'reject',
  reason?: string,
): Promise<BookingStatus> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('respond_to_booking', {
    p_booking_id: bookingId,
    p_action: action,
    p_reason: reason?.trim() || null,
  })
  throwIfError(error, 'Could not respond to the booking request.')
  return data as BookingStatus
}

export async function cancelBooking(bookingId: string, reason?: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('cancel_booking', {
    p_booking_id: bookingId,
    p_reason: reason?.trim() || null,
  })
  throwIfError(error, 'Could not cancel the booking.')
}

export async function completeBooking(bookingId: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('complete_booking', { p_booking_id: bookingId })
  throwIfError(error, 'Could not complete the booking.')
}

export async function requestReschedule(values: {
  bookingId: string
  proposedStartsAt: string
  proposedDurationMinutes: number
  reason: string | null
}) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('reschedule_booking', {
    p_booking_id: values.bookingId,
    p_proposed_starts_at: values.proposedStartsAt,
    p_proposed_duration_minutes: values.proposedDurationMinutes,
    p_reason: values.reason,
  })
  throwIfError(error, 'Could not request a new time.')
}

export async function respondToReschedule(requestId: string, action: 'accept' | 'reject') {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('respond_to_reschedule', {
    p_request_id: requestId,
    p_action: action,
  })
  throwIfError(error, 'Could not respond to the reschedule request.')
}

export async function fetchTutorBusySlots(tutorId: string, from: string, to: string): Promise<BusySlot[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('get_tutor_busy_slots', {
    p_tutor_id: tutorId,
    p_from: from,
    p_to: to,
  })
  throwIfError(error, 'Could not load the tutor calendar.')
  return (data ?? []) as BusySlot[]
}

export async function fetchNotifications(limit = 50): Promise<Notification[]> {
  const supabase = getSupabaseClient()
  await syncUpcomingSessionNotifications()
  const { data, error } = await supabase
    .from('notifications')
    // Column-level grants keep dedupe_key internal, so `select *` is rejected.
    .select('id, user_id, type, title, body, href, entity_type, entity_id, read_at, created_at')
    .order('created_at', { ascending: false })
    .limit(limit)
  throwIfError(error, 'Could not load notifications.')
  return (data ?? []) as Notification[]
}

export async function syncUpcomingSessionNotifications() {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('sync_upcoming_session_notifications')
  throwIfError(error, 'Could not refresh upcoming-session reminders.')
}

export async function fetchUnreadNotificationCount() {
  const supabase = getSupabaseClient()
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .is('read_at', null)
  throwIfError(error, 'Could not count unread notifications.')
  return count ?? 0
}

export async function markNotificationRead(notificationId: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('mark_notification_read', {
    p_notification_id: notificationId,
  })
  throwIfError(error, 'Could not mark the notification as read.')
}

export async function markAllNotificationsRead() {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('mark_all_notifications_read')
  throwIfError(error, 'Could not mark notifications as read.')
}

export async function fetchTutorStudents(tutorId: string): Promise<TutorStudent[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('bookings')
    .select('student_id, starts_at, status')
    .eq('tutor_id', tutorId)
    .in('status', ['accepted', 'rescheduled', 'completed'])
    .order('starts_at', { ascending: false })
  throwIfError(error, 'Could not load your students.')

  const rows = (data ?? []) as { student_id: string; starts_at: string; status: string }[]
  if (rows.length === 0) return []

  const profilesResult = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, city')
    .in('id', Array.from(new Set(rows.map((row) => row.student_id))))
  throwIfError(profilesResult.error, 'Could not load student profiles.')
  const profiles = new Map(
    ((profilesResult.data ?? []) as { id: string; full_name: string; avatar_url: string | null; city: string | null }[]).map(
      (profile) => [profile.id, profile],
    ),
  )

  const aggregate = new Map<string, TutorStudent>()
  for (const row of rows) {
    const profile = profiles.get(row.student_id)
    if (!profile) continue
    const existing = aggregate.get(row.student_id)
    if (existing) {
      existing.sessions += 1
      if (!existing.last_session_at || row.starts_at > existing.last_session_at) {
        existing.last_session_at = row.starts_at
      }
    } else {
      aggregate.set(row.student_id, {
        student_id: row.student_id,
        full_name: profile.full_name,
        avatar_url: profile.avatar_url,
        city: profile.city,
        sessions: 1,
        last_session_at: row.starts_at,
      })
    }
  }
  return Array.from(aggregate.values())
}
