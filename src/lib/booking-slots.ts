import { addMinutes, format, getDay, parseISO } from 'date-fns'
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz'

import type { AvailableSlot, BusySlot } from '@/types/bookings'
import type { TutorAvailability, UnavailabilityRecord } from '@/types/marketplace'

type BuildSlotsInput = {
  date: string
  timezone: string
  modeId: string
  durationMinutes: number
  availability: TutorAvailability[]
  busy: BusySlot[]
  unavailability?: UnavailabilityRecord[]
  now?: Date
  stepMinutes?: number
}

function minutesFromTime(value: string) {
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function overlaps(start: Date, end: Date, rangeStart: Date, rangeEnd: Date) {
  return start < rangeEnd && end > rangeStart
}

/**
 * Builds candidate start times from a tutor's recurring availability, then
 * removes past times, blocked periods, and existing bookings. The database
 * re-checks everything in `create_booking`; this function only shapes the UI.
 */
export function buildAvailableSlots({
  date,
  timezone,
  modeId,
  durationMinutes,
  availability,
  busy,
  unavailability = [],
  now = new Date(),
  stepMinutes = 30,
}: BuildSlotsInput): AvailableSlot[] {
  if (!date || !modeId || durationMinutes <= 0) return []

  let dayOfWeek: number
  try {
    dayOfWeek = getDay(parseISO(`${date}T12:00:00`))
  } catch {
    return []
  }

  const daySlots = availability.filter((slot) => {
    if (slot.teaching_mode_id !== modeId || slot.day_of_week !== dayOfWeek) return false
    if (slot.valid_from && date < slot.valid_from) return false
    if (slot.valid_to && date > slot.valid_to) return false
    return true
  })
  if (daySlots.length === 0) return []

  const busyRanges = busy.map((range) => ({
    start: new Date(range.starts_at),
    end: new Date(range.ends_at),
  }))
  for (const blocked of unavailability) {
    if (blocked.teaching_mode_id && blocked.teaching_mode_id !== modeId) continue
    busyRanges.push({ start: new Date(blocked.starts_at), end: new Date(blocked.ends_at) })
  }

  const earliest = new Date(now.getTime() + 15 * 60_000)
  const results = new Map<string, AvailableSlot>()

  for (const slot of daySlots) {
    const rangeStartMinutes = minutesFromTime(slot.start_time)
    const rangeEndMinutes = minutesFromTime(slot.end_time)

    for (
      let cursor = rangeStartMinutes;
      cursor + durationMinutes <= rangeEndMinutes;
      cursor += Math.max(15, stepMinutes)
    ) {
      const hours = String(Math.floor(cursor / 60)).padStart(2, '0')
      const minutes = String(cursor % 60).padStart(2, '0')
      const startsAt = fromZonedTime(`${date}T${hours}:${minutes}:00`, timezone)
      if (Number.isNaN(startsAt.getTime())) continue
      const endsAt = addMinutes(startsAt, durationMinutes)
      if (startsAt < earliest) continue
      if (busyRanges.some((range) => overlaps(startsAt, endsAt, range.start, range.end))) continue

      const key = startsAt.toISOString()
      if (!results.has(key)) {
        results.set(key, {
          startsAt: key,
          endsAt: endsAt.toISOString(),
          label: formatInTimeZone(startsAt, timezone, 'h:mm a'),
        })
      }
    }
  }

  return Array.from(results.values()).sort(
    (left, right) => new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime(),
  )
}

export function nextAvailableDateLabel(timezone: string, date = new Date()) {
  try {
    return formatInTimeZone(date, timezone, 'EEEE, d MMMM')
  } catch {
    return format(date, 'EEEE, d MMMM')
  }
}

export function isoDateFromDate(date: Date) {
  return format(date, 'yyyy-MM-dd')
}
