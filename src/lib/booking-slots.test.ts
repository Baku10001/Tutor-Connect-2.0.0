import { describe, expect, it } from 'vitest'

import { buildAvailableSlots, isoDateFromDate, nextAvailableDateLabel } from '@/lib/booking-slots'
import type { TutorAvailability, UnavailabilityRecord } from '@/types/marketplace'

const availability: TutorAvailability = {
  id: 'availability-1',
  teaching_mode_id: 'mode-1',
  day_of_week: 1,
  start_time: '09:00',
  end_time: '12:00',
  timezone: 'UTC',
  valid_from: null,
  valid_to: null,
}

const now = new Date('2026-06-01T07:00:00.000Z')

describe('buildAvailableSlots', () => {
  it('builds candidate starts inside recurring availability', () => {
    const slots = buildAvailableSlots({
      date: '2026-06-01',
      timezone: 'UTC',
      modeId: 'mode-1',
      durationMinutes: 60,
      availability: [availability],
      busy: [],
      now,
    })

    expect(slots.map((slot) => slot.startsAt)).toEqual([
      '2026-06-01T09:00:00.000Z',
      '2026-06-01T09:30:00.000Z',
      '2026-06-01T10:00:00.000Z',
      '2026-06-01T10:30:00.000Z',
      '2026-06-01T11:00:00.000Z',
    ])
    expect(slots[0]?.label).toBe('9:00 AM')
  })

  it('removes sessions that overlap an existing booking', () => {
    const slots = buildAvailableSlots({
      date: '2026-06-01',
      timezone: 'UTC',
      modeId: 'mode-1',
      durationMinutes: 60,
      availability: [availability],
      busy: [
        {
          starts_at: '2026-06-01T10:00:00.000Z',
          ends_at: '2026-06-01T11:00:00.000Z',
        },
      ],
      now,
    })

    expect(slots.map((slot) => slot.startsAt)).toEqual([
      '2026-06-01T09:00:00.000Z',
      '2026-06-01T11:00:00.000Z',
    ])
  })

  it('removes mode-specific blocked periods and ignores other modes', () => {
    const otherModeBlock: UnavailabilityRecord = {
      id: 'block-1',
      tutor_id: 'tutor-1',
      teaching_mode_id: 'mode-2',
      starts_at: '2026-06-01T09:00:00.000Z',
      ends_at: '2026-06-01T12:00:00.000Z',
      reason: null,
    }
    const matchingBlock: UnavailabilityRecord = {
      ...otherModeBlock,
      id: 'block-2',
      teaching_mode_id: 'mode-1',
      starts_at: '2026-06-01T11:00:00.000Z',
      ends_at: '2026-06-01T12:00:00.000Z',
    }

    const ignored = buildAvailableSlots({
      date: '2026-06-01',
      timezone: 'UTC',
      modeId: 'mode-1',
      durationMinutes: 60,
      availability: [availability],
      busy: [],
      unavailability: [otherModeBlock],
      now,
    })
    expect(ignored).toHaveLength(5)

    const blocked = buildAvailableSlots({
      date: '2026-06-01',
      timezone: 'UTC',
      modeId: 'mode-1',
      durationMinutes: 60,
      availability: [availability],
      busy: [],
      unavailability: [matchingBlock],
      now,
    })
    expect(blocked.map((slot) => slot.startsAt)).not.toContain('2026-06-01T11:00:00.000Z')
  })

  it('removes past start times and respects the fifteen-minute lead time', () => {
    const slots = buildAvailableSlots({
      date: '2026-06-01',
      timezone: 'UTC',
      modeId: 'mode-1',
      durationMinutes: 60,
      availability: [availability],
      busy: [],
      now: new Date('2026-06-01T09:10:00.000Z'),
    })

    expect(slots.map((slot) => slot.startsAt)).toEqual([
      '2026-06-01T09:30:00.000Z',
      '2026-06-01T10:00:00.000Z',
      '2026-06-01T10:30:00.000Z',
      '2026-06-01T11:00:00.000Z',
    ])
  })

  it('converts local availability into the tutor timezone', () => {
    const kathmanduAvailability: TutorAvailability = {
      ...availability,
      start_time: '10:00',
      end_time: '11:00',
      timezone: 'Asia/Kathmandu',
    }

    const slots = buildAvailableSlots({
      date: '2026-06-01',
      timezone: 'Asia/Kathmandu',
      modeId: 'mode-1',
      durationMinutes: 60,
      availability: [kathmanduAvailability],
      busy: [],
      now: new Date('2026-06-01T00:00:00.000Z'),
    })

    expect(slots).toHaveLength(1)
    expect(slots[0]?.startsAt).toBe('2026-06-01T04:15:00.000Z')
  })

  it('returns no slots for a different weekday or unknown mode', () => {
    expect(
      buildAvailableSlots({
        date: '2026-06-02',
        timezone: 'UTC',
        modeId: 'mode-1',
        durationMinutes: 60,
        availability: [availability],
        busy: [],
        now,
      }),
    ).toEqual([])

    expect(
      buildAvailableSlots({
        date: '2026-06-01',
        timezone: 'UTC',
        modeId: 'mode-2',
        durationMinutes: 60,
        availability: [availability],
        busy: [],
        now,
      }),
    ).toEqual([])
  })
})

describe('date helpers', () => {
  it('formats a plain ISO date', () => {
    expect(isoDateFromDate(new Date(2026, 5, 1))).toBe('2026-06-01')
  })

  it('formats the next available date in a valid timezone', () => {
    expect(nextAvailableDateLabel('UTC', new Date('2026-06-01T12:00:00.000Z'))).toBe(
      'Monday, 1 June',
    )
  })
})
