import { describe, expect, it } from 'vitest'

import { safeRedirect } from '@/lib/auth/redirect'

describe('safeRedirect', () => {
  it('keeps a same-origin path and query string', () => {
    expect(safeRedirect('/find-tutors?mode=online')).toBe('/find-tutors?mode=online')
  })

  it('falls back when no destination is provided', () => {
    expect(safeRedirect(null)).toBe('/account')
    expect(safeRedirect(undefined, '/find-tutors')).toBe('/find-tutors')
  })

  it('rejects absolute and protocol-relative destinations', () => {
    expect(safeRedirect('https://example.com')).toBe('/account')
    expect(safeRedirect('//example.com')).toBe('/account')
  })

  it('rejects auth pages to prevent redirect loops', () => {
    expect(safeRedirect('/login')).toBe('/account')
    expect(safeRedirect('/login?redirectTo=/account')).toBe('/account')
    expect(safeRedirect('/register/tutor')).toBe('/account')
  })

  it('rejects values that are not absolute paths', () => {
    expect(safeRedirect('account')).toBe('/account')
    expect(safeRedirect('../account')).toBe('/account')
  })
})
