import { describe, expect, it } from 'vitest'

import {
  getAuthErrorMessage,
  isEmailNotConfirmed,
  isExistingAccountError,
  isExpiredLinkError,
  isRateLimitError,
} from '@/lib/supabase/errors'

function authError(message: string, code?: string) {
  return Object.assign(new Error(message), { name: 'AuthError', code })
}

describe('getAuthErrorMessage', () => {
  it('maps known Supabase error codes', () => {
    expect(getAuthErrorMessage(authError('anything', 'invalid_credentials'))).toBe(
      'Email or password is incorrect.',
    )
    expect(getAuthErrorMessage(authError('anything', 'weak_password'))).toContain('stronger password')
    expect(getAuthErrorMessage(authError('anything', 'over_email_send_rate_limit'))).toContain(
      'Too many emails',
    )
  })

  it('maps common messages when no code is present', () => {
    expect(getAuthErrorMessage(authError('Invalid login credentials'))).toBe(
      'Email or password is incorrect.',
    )
    expect(getAuthErrorMessage(authError('Email not confirmed'))).toContain('Confirm your email')
    expect(getAuthErrorMessage(authError('Database error saving new user'))).toContain(
      'database is not ready',
    )
    expect(getAuthErrorMessage(authError('Error sending confirmation email'))).toContain(
      'email delivery is not configured',
    )
    expect(getAuthErrorMessage(authError('Error sending recovery email'))).toContain(
      'password reset email',
    )
    expect(getAuthErrorMessage(authError('Failed to fetch'))).toContain('Could not reach')
  })

  it('does not leak raw error text through the fallback', () => {
    expect(getAuthErrorMessage(authError('relation "public.profiles" does not exist'))).toBe(
      'The request could not be completed. Check the form and try again.',
    )
    expect(getAuthErrorMessage(null, 'Try again later.')).toBe('Try again later.')
  })
})

describe('auth error predicates', () => {
  it('recognises an unconfirmed email', () => {
    expect(isEmailNotConfirmed(authError('Email not confirmed'))).toBe(true)
    expect(isEmailNotConfirmed(authError('anything', 'email_not_confirmed'))).toBe(true)
    expect(isEmailNotConfirmed(authError('Invalid login credentials'))).toBe(false)
  })

  it('recognises an existing account', () => {
    expect(isExistingAccountError(authError('anything', 'user_already_exists'))).toBe(true)
    expect(isExistingAccountError(authError('anything', 'email_exists'))).toBe(true)
    expect(isExistingAccountError(authError('User already registered'))).toBe(true)
    expect(isExistingAccountError(authError('Invalid login credentials'))).toBe(false)
    expect(isExistingAccountError(null)).toBe(false)
  })

  it('recognises expired links and rate limits', () => {
    expect(isExpiredLinkError(authError('anything', 'otp_expired'))).toBe(true)
    expect(isExpiredLinkError(authError('anything', 'bad_code_verifier'))).toBe(true)
    expect(isRateLimitError(authError('anything', 'over_request_rate_limit'))).toBe(true)
    expect(isRateLimitError(authError('anything', 'invalid_credentials'))).toBe(false)
  })
})
