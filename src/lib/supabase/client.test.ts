import { describe, expect, it } from 'vitest'

import { isUsableSupabaseConfig } from '@/lib/supabase/client'

// Header: {"alg":"HS256","typ":"JWT"}
const jwt = (payload: object) =>
  `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${btoa(JSON.stringify(payload))}.signature`

describe('isUsableSupabaseConfig', () => {
  it('accepts an https project URL and a publishable key', () => {
    expect(
      isUsableSupabaseConfig('https://project.supabase.co', 'sb_publishable_public'),
    ).toBe(true)
  })

  it('accepts a local Supabase URL over http', () => {
    expect(isUsableSupabaseConfig('http://127.0.0.1:54321', 'sb_publishable_local')).toBe(
      true,
    )
    expect(isUsableSupabaseConfig('http://localhost:54321', 'sb_publishable_local')).toBe(
      true,
    )
  })

  it('rejects missing values', () => {
    expect(isUsableSupabaseConfig(undefined, 'sb_publishable_public')).toBe(false)
    expect(isUsableSupabaseConfig('https://project.supabase.co', '')).toBe(false)
    expect(isUsableSupabaseConfig('  ', '  ')).toBe(false)
  })

  it('rejects invalid and insecure remote URLs', () => {
    expect(isUsableSupabaseConfig('not-a-url', 'sb_publishable_public')).toBe(false)
    expect(isUsableSupabaseConfig('http://project.supabase.co', 'sb_publishable_public')).toBe(
      false,
    )
  })

  it('rejects server secrets in both current and legacy formats', () => {
    expect(
      isUsableSupabaseConfig('https://project.supabase.co', 'sb_secret_danger'),
    ).toBe(false)
    expect(
      isUsableSupabaseConfig(
        'https://project.supabase.co',
        jwt({ role: 'service_role', iss: 'supabase' }),
      ),
    ).toBe(false)
  })

  it('accepts a legacy anon JWT, which is browser-safe', () => {
    expect(
      isUsableSupabaseConfig(
        'https://project.supabase.co',
        jwt({ role: 'anon', iss: 'supabase' }),
      ),
    ).toBe(true)
  })
})
