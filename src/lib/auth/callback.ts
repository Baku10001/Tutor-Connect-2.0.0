export type AuthCallbackError = {
  code: string | null
  description: string | null
  message: string
}

const callbackMessages: Record<string, string> = {
  otp_expired: 'This link has expired or was already used. Request a new one.',
  access_denied: 'This link is no longer valid. Request a new one.',
  bad_code_verifier:
    'This link was opened in a different browser or device. Request a new link in the browser you are using.',
  server_error: 'The authentication service could not complete this link. Request a new one.',
  flow_state_expired: 'This link has expired. Request a new one.',
  flow_state_not_found: 'This link is no longer valid. Request a new one.',
}

/**
 * Supabase returns auth-link failures in either the query string or the hash.
 * Only fixed, user-safe copy is shown; the raw description is not rendered.
 */
export function parseAuthCallbackError(
  search: string,
  hash: string,
): AuthCallbackError | null {
  const query = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  const fragment = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash)

  const code = query.get('error_code') ?? fragment.get('error_code')
  const error = query.get('error') ?? fragment.get('error')
  const description = query.get('error_description') ?? fragment.get('error_description')

  if (!code && !error && !description) return null

  const normalized = (code ?? error ?? '').toLowerCase()
  const message =
    callbackMessages[normalized] ??
    'This authentication link could not be used. Request a new one.'

  return { code: code ?? error, description, message }
}

export function getAuthCallbackError() {
  if (typeof window === 'undefined') return null
  return parseAuthCallbackError(window.location.search, window.location.hash)
}
