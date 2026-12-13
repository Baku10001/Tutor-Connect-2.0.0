import { describe, expect, it } from 'vitest'

import { parseAuthCallbackError } from '@/lib/auth/callback'

describe('parseAuthCallbackError', () => {
  it('returns null for a normal URL', () => {
    expect(parseAuthCallbackError('', '')).toBeNull()
    expect(parseAuthCallbackError('?redirectTo=%2Faccount', '#section')).toBeNull()
  })

  it('reads an expired error from the query string', () => {
    const error = parseAuthCallbackError(
      '?error=access_denied&error_code=otp_expired&error_description=Link+expired',
      '',
    )

    expect(error?.code).toBe('otp_expired')
    expect(error?.message).toContain('expired or was already used')
  })

  it('reads an error from the hash fragment', () => {
    const error = parseAuthCallbackError(
      '',
      '#error=access_denied&error_code=bad_code_verifier&error_description=Verifier+missing',
    )

    expect(error?.code).toBe('bad_code_verifier')
    expect(error?.message).toContain('different browser')
  })

  it('uses safe fallback copy for unknown codes', () => {
    const error = parseAuthCallbackError('?error_code=something_new', '')
    expect(error?.message).toBe('This authentication link could not be used. Request a new one.')
  })
})
