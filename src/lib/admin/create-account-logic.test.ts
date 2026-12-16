import { describe, expect, it } from 'vitest'

import {
  buildPartialWarning,
  parsePayload,
  resolveCors,
} from '../../../supabase/functions/admin-create-account/logic'

describe('admin-create-account logic', () => {
  it('rejects admin roles and accepts normalized student/tutor payloads', () => {
    expect(
      parsePayload({
        fullName: 'Sita Rai',
        email: 'teacher@example.com',
        password: 'TeacherPass123',
        role: 'admin',
      }).ok,
    ).toBe(false)

    const parsed = parsePayload({
      fullName: ' Sita Rai ',
      email: ' Sita@Example.com ',
      password: 'StudentPass123',
      role: 'tutor',
      phone: '  ',
      city: ' Kathmandu ',
    })
    expect(parsed).toEqual({
      ok: true,
      value: {
        fullName: 'Sita Rai',
        email: 'sita@example.com',
        password: 'StudentPass123',
        role: 'tutor',
        phone: null,
        city: 'Kathmandu',
      },
    })
  })

  it('uses configured CORS allowlist entries and rejects other browser origins', () => {
    const allowed = resolveCors('https://app.example.com', 'https://app.example.com, https://staging.example.com')
    expect(allowed.allowed).toBe(true)
    expect(allowed.headers['Access-Control-Allow-Origin']).toBe('https://app.example.com')
    expect(allowed.headers.Vary).toBe('Origin')

    const blocked = resolveCors('https://evil.example.com', 'https://app.example.com')
    expect(blocked.allowed).toBe(false)
    expect(blocked.headers['Access-Control-Allow-Origin']).toBeUndefined()

    const serverCall = resolveCors(null, 'https://app.example.com')
    expect(serverCall.allowed).toBe(true)
  })

  it('falls back to wildcard only when no allowlist is configured', () => {
    expect(resolveCors('https://any.example', undefined).headers['Access-Control-Allow-Origin']).toBe(
      '*',
    )
    expect(resolveCors('https://any.example', '  ').headers['Access-Control-Allow-Origin']).toBe('*')
  })

  it('builds a clear partial warning covering all failed setup steps', () => {
    expect(buildPartialWarning(['role_profile'])).toBe(
      'Account created, but the following could not be completed: role-specific profile. Review the account before sharing credentials.',
    )
    expect(buildPartialWarning(['audit', 'profile', 'audit'])).toBe(
      'Account created, but the following could not be completed: admin audit trail and profile record. Review the account before sharing credentials.',
    )
  })
})
