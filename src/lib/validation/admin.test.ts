import { describe, expect, it, vi } from 'vitest'

import { createAccountSchema, generateTemporaryPassword } from '@/lib/validation/admin'
import { passwordSchema } from '@/lib/validation/common'

describe('createAccountSchema', () => {
  it('accepts a valid student account payload', () => {
    const result = createAccountSchema.safeParse({
      fullName: 'Sita Rai',
      email: 'sita@example.com',
      role: 'student',
      password: 'StudentPass123',
      phone: '+977 9800000000',
      city: 'Kathmandu',
    })

    expect(result.success).toBe(true)
  })

  it('rejects an administrator role and weak passwords', () => {
    expect(
      createAccountSchema.safeParse({
        fullName: 'Sita Rai',
        email: 'sita@example.com',
        role: 'admin',
        password: 'StudentPass123',
        phone: '',
        city: '',
      }).success,
    ).toBe(false)

    expect(
      createAccountSchema.safeParse({
        fullName: 'Sita Rai',
        email: 'sita@example.com',
        role: 'tutor',
        password: 'onlyletters',
        phone: '',
        city: '',
      }).success,
    ).toBe(false)
  })
})

describe('generateTemporaryPassword', () => {
  it('always satisfies the shared password policy', () => {
    for (let index = 0; index < 25; index += 1) {
      const password = generateTemporaryPassword()
      expect(passwordSchema.safeParse(password).success).toBe(true)
      expect(password.length).toBeGreaterThanOrEqual(8)
    }
  })

  it('respects the requested minimum and maximum lengths', () => {
    expect(generateTemporaryPassword(1).length).toBeGreaterThanOrEqual(8)
    expect(generateTemporaryPassword(200).length).toBeLessThanOrEqual(64)
  })

  it('uses rejection sampling instead of modulo on out-of-range draws', () => {
    const original = globalThis.crypto.getRandomValues
    let calls = 0
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation((array) => {
      calls += 1
      ;(array as Uint32Array)[0] = calls === 1 ? 0xffffffff : 0
      return array
    })

    try {
      const password = generateTemporaryPassword(8)
      // One rejected draw followed by eight accepted draws plus any
      // policy-enforcement replacements.
      expect(calls).toBeGreaterThanOrEqual(9)
      expect(passwordSchema.safeParse(password).success).toBe(true)
    } finally {
      spy.mockRestore()
      expect(globalThis.crypto.getRandomValues).toBe(original)
    }
  })
})
