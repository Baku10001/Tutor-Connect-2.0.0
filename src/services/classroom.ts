import { getSupabaseClient } from '@/lib/supabase/client'
import { throwIfError } from '@/lib/supabase/data'
import type { Booking } from '@/types/bookings'

export type ClassroomRow = {
  id: string
  booking_id: string
  provider: 'external' | 'jitsi' | 'livekit'
  room_name: string | null
  room_url: string | null
  status: 'scheduled' | 'live' | 'ended' | 'cancelled'
  started_at: string | null
  ended_at: string | null
  created_at: string
  updated_at: string
}

export type ClassroomContext = {
  booking: Booking
  classroom: ClassroomRow | null
  participants: { id: string; full_name: string; avatar_url: string | null }[]
}

export async function fetchClassroomContext(bookingId: string): Promise<ClassroomContext | null> {
  const supabase = getSupabaseClient()
  const { data: booking, error: bookingError } = await supabase
    .from('bookings')
    .select('*')
    .eq('id', bookingId)
    .maybeSingle()
  throwIfError(bookingError, 'Could not load the session.')
  if (!booking) return null

  const [classroomResult, profilesResult] = await Promise.all([
    supabase.from('classrooms').select('*').eq('booking_id', bookingId).maybeSingle(),
    supabase
      .from('profiles')
      .select('id, full_name, avatar_url')
      .in('id', [(booking as Booking).student_id, (booking as Booking).tutor_id]),
  ])
  throwIfError(classroomResult.error, 'Could not load the classroom.')
  throwIfError(profilesResult.error, 'Could not load the session participants.')

  return {
    booking: booking as Booking,
    classroom: (classroomResult.data as ClassroomRow | null) ?? null,
    participants: (profilesResult.data ?? []) as ClassroomContext['participants'],
  }
}

export async function setClassroomLink(bookingId: string, roomUrl: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('set_classroom_link', {
    p_booking_id: bookingId,
    p_room_url: roomUrl,
  })
  throwIfError(error, 'Could not save the meeting link.')
}

export async function createJitsiRoom(bookingId: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('create_jitsi_room', {
    p_booking_id: bookingId,
  })
  throwIfError(error, 'Could not create the Jitsi room.')
  return data as ClassroomRow
}

export async function startClassroom(bookingId: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('start_classroom', { p_booking_id: bookingId })
  throwIfError(error, 'Could not start the classroom.')
  return data as ClassroomRow['status']
}

export async function endClassroom(bookingId: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('end_classroom', { p_booking_id: bookingId })
  throwIfError(error, 'Could not end the classroom.')
  return data as ClassroomRow['status']
}
