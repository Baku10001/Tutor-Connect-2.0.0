import type { AuthError } from '@supabase/supabase-js'

type AuthErrorLike = AuthError | Error | null | undefined

const friendlyMessages: Record<string, string> = {
  invalid_credentials: 'Email or password is incorrect.',
  email_not_confirmed: 'Confirm your email address before signing in. You can request a new link below.',
  user_already_exists: 'An account may already exist for this email. Try logging in or resetting your password.',
  email_exists: 'An account may already exist for this email. Try logging in or resetting your password.',
  weak_password: 'Choose a stronger password with at least 8 characters, including a letter and a number.',
  over_email_send_rate_limit: 'Too many emails have been requested. Wait a minute, then try again.',
  over_request_rate_limit: 'Too many attempts. Wait a minute, then try again.',
  same_password: 'Choose a password that is different from your current password.',
  otp_expired: 'This link has expired or was already used. Request a new one.',
  bad_code_verifier: 'This link could not be verified. Request a new one.',
  session_not_found: 'Your session has expired. Sign in again.',
  signup_disabled: 'New account registration is currently disabled.',
  email_address_invalid: 'Enter a valid email address.',
  validation_failed: 'Check the highlighted fields and try again.',
  provider_disabled: 'This sign-in method is not enabled.',
  user_not_found: 'Email or password is incorrect.',
}

export function getAuthErrorMessage(
  error: AuthErrorLike,
  fallback = 'The request could not be completed. Check the form and try again.',
) {
  if (!error) return fallback

  const code = 'code' in error && typeof error.code === 'string' ? error.code : null
  if (code && friendlyMessages[code]) return friendlyMessages[code]

  const message = error.message?.toLowerCase() ?? ''
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Could not reach the authentication service. Check your connection and try again.'
  }
  if (message.includes('email not confirmed')) {
    return friendlyMessages.email_not_confirmed
  }
  if (message.includes('invalid login credentials')) {
    return friendlyMessages.invalid_credentials
  }
  if (message.includes('error sending confirmation email')) {
    return 'The server could not send the verification email because email delivery is not configured yet. Ask an administrator to create your account, or try again once SMTP is connected.'
  }
  if (message.includes('error sending recovery email')) {
    return 'The server could not send the password reset email because email delivery is not configured yet. Ask an administrator for help.'
  }
  if (message.includes('database error saving new user')) {
    return 'The account database is not ready yet. An administrator needs to apply the Supabase migration before registration can work.'
  }
  if (message.includes('rate limit') || message.includes('too many requests')) {
    return 'Too many attempts. Wait a minute, then try again.'
  }

  return fallback
}

export function isEmailNotConfirmed(error: AuthErrorLike) {
  if (!error) return false
  const code = 'code' in error && typeof error.code === 'string' ? error.code : null
  return code === 'email_not_confirmed' || error.message?.toLowerCase().includes('email not confirmed') === true
}

export function isExistingAccountError(error: AuthErrorLike) {
  if (!error) return false
  const code = 'code' in error && typeof error.code === 'string' ? error.code : null
  if (code === 'user_already_exists' || code === 'email_exists') return true

  const message = error.message?.toLowerCase() ?? ''
  return (
    message.includes('already registered') ||
    message.includes('already exists') ||
    message.includes('user already')
  )
}

export function isExpiredLinkError(error: AuthErrorLike) {
  if (!error) return false
  const code = 'code' in error && typeof error.code === 'string' ? error.code : null
  return code === 'otp_expired' || code === 'bad_code_verifier' || code === 'session_not_found'
}

export function isRateLimitError(error: AuthErrorLike) {
  if (!error) return false
  const code = 'code' in error && typeof error.code === 'string' ? error.code : null
  return code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit'
}
