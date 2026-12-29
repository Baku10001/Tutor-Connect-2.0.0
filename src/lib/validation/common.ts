import { z } from 'zod'

/**
 * Shared validation primitives.
 *
 * These schemas are the single source of truth for form types. The database
 * remains authoritative: client validation is a usability aid, not security.
 */

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email address.')
  .max(254, 'Email addresses cannot exceed 254 characters.')
  .email('Enter a valid email address.')

export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(72, 'Passwords cannot exceed 72 characters.')
  .regex(/[A-Za-z]/, 'Include at least one letter.')
  .regex(/[0-9]/, 'Include at least one number.')

export const fullNameSchema = z
  .string()
  .trim()
  .min(2, 'Enter your full name.')
  .max(120, 'Names cannot exceed 120 characters.')
  .regex(/^[\p{L}\p{M}\s'.-]+$/u, 'Use letters, spaces, apostrophes, periods, or hyphens.')

export const phoneSchema = z
  .string()
  .trim()
  .max(20, 'Phone numbers cannot exceed 20 characters.')
  .regex(/^\+?[\d\s().-]{7,20}$/, 'Enter a valid phone number.')
  .or(z.literal(''))

export const timezoneSchema = z.string().refine(
  (value) => {
    try {
      new Intl.DateTimeFormat(undefined, { timeZone: value })
      return true
    } catch {
      return false
    }
  },
  { message: 'Choose a valid timezone.' },
)

export const bookingNoteSchema = z
  .string()
  .trim()
  .max(1_000, 'Notes cannot exceed 1,000 characters.')

export const profileNameSchema = z
  .string()
  .trim()
  .min(2, 'Use at least 2 characters.')
  .max(120)

export const profilePhoneSchema = z
  .string()
  .trim()
  .max(20)
  .refine((value) => value === '' || /^[+0-9 ()-]{7,20}$/.test(value), {
    message: 'Use 7–20 digits and standard phone symbols.',
  })

export const profileEmailSchema = z
  .string()
  .trim()
  .max(254)
  .refine((value) => value === '' || z.string().email().safeParse(value).success, {
    message: 'Enter a valid email address.',
  })

export type Email = z.infer<typeof emailSchema>
export type Password = z.infer<typeof passwordSchema>
export type FullName = z.infer<typeof fullNameSchema>
