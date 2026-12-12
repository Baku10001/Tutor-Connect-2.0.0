import { describe, expect, it } from 'vitest'

import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client'

describe('Supabase configuration guard', () => {
  it('reports an unconfigured client without inventing credentials', () => {
    expect(isSupabaseConfigured).toBe(false)
  })

  it('throws an actionable error when a data client is requested too early', () => {
    expect(() => getSupabaseClient()).toThrow(/Supabase is not configured/i)
  })
})
