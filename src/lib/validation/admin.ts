import { z } from 'zod'

import { emailSchema, fullNameSchema, passwordSchema, phoneSchema } from '@/lib/validation/common'

export const createAccountSchema = z.object({
  fullName: fullNameSchema,
  email: emailSchema,
  role: z.enum(['student', 'tutor']),
  password: passwordSchema,
  phone: phoneSchema,
  city: z.string().trim().max(120, 'City cannot exceed 120 characters.'),
})

export type CreateAccountValues = z.infer<typeof createAccountSchema>

const passwordAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'

/**
 * Generates a temporary password that satisfies the shared password policy.
 * The administrator shares it privately; the account owner changes it later.
 */
const letterAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const digitAlphabet = '23456789'

export function generateTemporaryPassword(length = 16) {
  const size = Math.max(8, Math.min(length, 64))
  const bytes = new Uint32Array(size)
  globalThis.crypto.getRandomValues(bytes)
  const value = Array.from(bytes, (byte) => passwordAlphabet[byte % passwordAlphabet.length])

  if (!value.some((character) => /[A-Za-z]/.test(character))) {
    value[0] = letterAlphabet[bytes[0] % letterAlphabet.length]
  }
  if (!value.some((character) => /[0-9]/.test(character))) {
    value[1] = digitAlphabet[bytes[1] % digitAlphabet.length]
  }

  return value.join('')
}
