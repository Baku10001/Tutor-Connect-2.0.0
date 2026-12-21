const PENDING_VERIFICATION_KEY = 'tutorconnect:pending-verification'

export type PendingVerification = {
  email: string
  userId: string
}

function isPendingVerification(value: unknown): value is PendingVerification {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<PendingVerification>
  return (
    typeof candidate.email === 'string' &&
    candidate.email.length > 0 &&
    typeof candidate.userId === 'string' &&
    candidate.userId.length > 0
  )
}

/**
 * Remembers the account created in this tab so the verification screen can
 * keep checking the auth server after navigation or a reload. Only the email
 * and non-secret auth user ID are stored, scoped to the browser tab session.
 */
export function rememberPendingVerification(value: PendingVerification) {
  if (typeof window === 'undefined') return

  try {
    window.sessionStorage.setItem(PENDING_VERIFICATION_KEY, JSON.stringify(value))
  } catch {
    // sessionStorage can be unavailable in hardened browser modes.
  }
}

export function readPendingVerification(): PendingVerification | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.sessionStorage.getItem(PENDING_VERIFICATION_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isPendingVerification(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function clearPendingVerification() {
  if (typeof window === 'undefined') return

  try {
    window.sessionStorage.removeItem(PENDING_VERIFICATION_KEY)
  } catch {
    // Ignore unavailable storage.
  }
}
