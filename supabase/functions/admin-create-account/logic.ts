export type CreateAccountPayload = {
  fullName: string
  email: string
  password: string
  role: 'student' | 'tutor'
  phone: string | null
  city: string | null
}

export type SetupIssue =
  | 'city'
  | 'profile'
  | 'role'
  | 'role_profile'
  | 'role_mismatch'
  | 'audit'
  | 'setup'

export const setupIssueLabels: Record<SetupIssue, string> = {
  city: 'profile details',
  profile: 'profile record',
  role: 'role assignment',
  role_profile: 'role-specific profile',
  role_mismatch: 'role assignment (unexpected existing role)',
  audit: 'admin audit trail',
  setup: 'post-create setup',
}

export function buildPartialWarning(issues: SetupIssue[]) {
  const unique = Array.from(new Set(issues))
  const labels = unique.map((issue) => setupIssueLabels[issue] ?? issue)
  const list = labels.length === 1 ? labels[0] : `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`
  return `Account created, but the following could not be completed: ${list}. Review the account before sharing credentials.`
}

export type CorsResolution = {
  allowed: boolean
  headers: Record<string, string>
}

export function resolveCors(
  origin: string | null,
  configuredOrigins: string | undefined,
): CorsResolution {
  const baseHeaders: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-supabase-api-version',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  }
  const allowlist = (configuredOrigins ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  if (allowlist.length === 0) {
    // Backwards-compatible fallback; production should set ALLOWED_ORIGINS.
    return { allowed: true, headers: { ...baseHeaders, 'Access-Control-Allow-Origin': '*' } }
  }

  if (!origin) {
    // Non-browser callers (server-side) do not need CORS headers.
    return { allowed: true, headers: { ...baseHeaders, Vary: 'Origin' } }
  }

  if (allowlist.includes(origin)) {
    return {
      allowed: true,
      headers: {
        ...baseHeaders,
        'Access-Control-Allow-Origin': origin,
        Vary: 'Origin',
      },
    }
  }

  return { allowed: false, headers: { Vary: 'Origin' } }
}

const fullNamePattern = /^[\p{L}\p{M}\s'.-]+$/u
const phonePattern = /^\+?[\d\s().-]{7,20}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function parsePayload(
  body: unknown,
): { ok: true; value: CreateAccountPayload } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Send a valid account request.' }
  }

  const record = body as Record<string, unknown>
  const fullName = typeof record.fullName === 'string' ? record.fullName.trim() : ''
  if (fullName.length < 2 || fullName.length > 120 || !fullNamePattern.test(fullName)) {
    return {
      ok: false,
      error: 'Enter a full name using letters, spaces, apostrophes, periods, or hyphens.',
    }
  }

  const email = typeof record.email === 'string' ? record.email.trim().toLowerCase() : ''
  if (!email || email.length > 254 || !emailPattern.test(email)) {
    return { ok: false, error: 'Enter a valid email address.' }
  }

  const password = typeof record.password === 'string' ? record.password : ''
  if (
    password.length < 8 ||
    password.length > 72 ||
    !/[A-Za-z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    return {
      ok: false,
      error: 'Choose a password with at least 8 characters, including a letter and a number.',
    }
  }

  const role = record.role
  if (role !== 'student' && role !== 'tutor') {
    return { ok: false, error: 'Only student and tutor accounts can be created here.' }
  }

  const rawPhone = typeof record.phone === 'string' ? record.phone.trim() : ''
  if (rawPhone && (rawPhone.length > 20 || !phonePattern.test(rawPhone))) {
    return { ok: false, error: 'Enter a valid phone number.' }
  }

  const rawCity = typeof record.city === 'string' ? record.city.trim() : ''
  if (rawCity.length > 120) {
    return { ok: false, error: 'City cannot exceed 120 characters.' }
  }

  return {
    ok: true,
    value: {
      fullName,
      email,
      password,
      role,
      phone: rawPhone || null,
      city: rawCity || null,
    },
  }
}
