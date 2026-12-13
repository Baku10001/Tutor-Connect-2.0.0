/**
 * Accepts only same-origin absolute paths as post-login destinations.
 * Auth pages are excluded to prevent redirect loops.
 */
export function safeRedirect(value: string | null | undefined, fallback = '/account') {
  if (!value) return fallback
  if (!value.startsWith('/') || value.startsWith('//')) return fallback
  if (value.startsWith('/login') || value.startsWith('/register')) return fallback
  return value
}
