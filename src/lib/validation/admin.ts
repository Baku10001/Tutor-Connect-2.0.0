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

function randomIndex(max: number) {
  const limit = Math.floor(0x1_0000_0000 / max) * max
  const buffer = new Uint32Array(1)
  let value = 0
  do {
    globalThis.crypto.getRandomValues(buffer)
    value = buffer[0] ?? 0
  } while (value >= limit)
  return value % max
}

export function generateTemporaryPassword(length = 16) {
  const size = Math.max(8, Math.min(length, 64))
  const value = Array.from({ length: size }, () => passwordAlphabet[randomIndex(passwordAlphabet.length)]!)

  if (!value.some((character) => /[A-Za-z]/.test(character))) {
    value[0] = letterAlphabet[randomIndex(letterAlphabet.length)]!
  }
  if (!value.some((character) => /[0-9]/.test(character))) {
    value[1] = digitAlphabet[randomIndex(digitAlphabet.length)]!
  }

  return value.join('')
}
