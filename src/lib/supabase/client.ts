import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

/**
 * A Supabase key must never be a server secret. New Supabase projects use the
 * `sb_secret_` prefix; legacy projects use a JWT whose `role` claim is
 * `service_role`. Either value would bypass RLS if it reached the browser.
 */
function isServerSecretKey(key: string) {
  if (key.startsWith('sb_secret_')) return true
  if (!key.includes('.')) return false

  try {
    const payload = key.split('.')[1]
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    const claims = JSON.parse(atob(padded)) as { role?: unknown }
    return claims.role === 'service_role'
  } catch {
    return false
  }
}

function isBrowserSafeSupabaseUrl(value: string) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:') return true
    return (
      url.protocol === 'http:' &&
      (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
    )
  } catch {
    return false
  }
}

/**
 * True only when the URL is valid and the key is safe to expose. Invalid,
 * insecure, or server-secret values are treated as "not configured" so the app
 * disables account forms instead of sending a secret to the browser.
 */
export function isUsableSupabaseConfig(
  urlValue: string | undefined,
  keyValue: string | undefined,
) {
  const url = urlValue?.trim()
  const key = keyValue?.trim()
  if (!url || !key) return false
  return isBrowserSafeSupabaseUrl(url) && !isServerSecretKey(key)
}

export const isSupabaseConfigured = isUsableSupabaseConfig(
  supabaseUrl,
  supabasePublishableKey,
)

let client: SupabaseClient | null = null

export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured || !supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      'Supabase is not configured with a browser-safe URL and publishable key. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.',
    )
  }

  client ??= createClient(supabaseUrl, supabasePublishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
  })

  return client
}
