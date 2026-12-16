import { describe, expect, it } from 'vitest'

import { normalizeNotificationHref } from '@/lib/notifications'

describe('normalizeNotificationHref', () => {
  it('rewrites legacy role-prefixed message links to the real conversation route', () => {
    const id = '3f5e23db-1c42-44be-8bf0-99ed48b6a900'
    expect(normalizeNotificationHref(`/tutor/messages/${id}`)).toBe(
      `/messages?conversation=${id}`,
    )
    expect(normalizeNotificationHref(`/student/messages/${id}`)).toBe(
      `/messages?conversation=${id}`,
    )
  })

  it('keeps valid internal routes and rejects external or malformed links', () => {
    expect(normalizeNotificationHref('/student/bookings')).toBe('/student/bookings')
    expect(normalizeNotificationHref('/messages?conversation=abc')).toBe(
      '/messages?conversation=abc',
    )
    expect(normalizeNotificationHref('https://example.com')).toBeNull()
    expect(normalizeNotificationHref('//evil.example/path')).toBeNull()
    expect(normalizeNotificationHref(null)).toBeNull()
  })
})
