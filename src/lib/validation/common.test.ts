import { describe, expect, it } from 'vitest'

import {
  bookingNoteSchema,
  emailSchema,
  fullNameSchema,
  passwordSchema,
  phoneSchema,
  timezoneSchema,
} from '@/lib/validation/common'

describe('validation primitives', () => {
  it('normalises and accepts a valid email address', () => {
    expect(emailSchema.parse('  learner@example.com  ')).toBe('learner@example.com')
  })

  it('rejects malformed email addresses', () => {
    expect(emailSchema.safeParse('not-an-email').success).toBe(false)
  })

  it('requires letters and numbers in passwords', () => {
    expect(passwordSchema.safeParse('onlyletters').success).toBe(false)
    expect(passwordSchema.safeParse('12345678').success).toBe(false)
    expect(passwordSchema.safeParse('learn2grow').success).toBe(true)
  })

  it('accepts international names and rejects digits', () => {
    expect(fullNameSchema.safeParse("Zoë O'Connor-Smith").success).toBe(true)
    expect(fullNameSchema.safeParse('Student 42').success).toBe(false)
  })

  it('allows an empty optional phone number but rejects invalid text', () => {
    expect(phoneSchema.safeParse('').success).toBe(true)
    expect(phoneSchema.safeParse('+44 20 7946 0958').success).toBe(true)
    expect(phoneSchema.safeParse('call me').success).toBe(false)
  })

  it('validates IANA timezones', () => {
    expect(timezoneSchema.safeParse('Europe/London').success).toBe(true)
    expect(timezoneSchema.safeParse('Mars/Olympus_Mons').success).toBe(false)
  })

  it('caps booking notes at 1,000 characters', () => {
    expect(bookingNoteSchema.safeParse('a'.repeat(1_000)).success).toBe(true)
    expect(bookingNoteSchema.safeParse('a'.repeat(1_001)).success).toBe(false)
  })
})
