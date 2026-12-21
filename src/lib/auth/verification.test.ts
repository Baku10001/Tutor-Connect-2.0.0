import { beforeEach, describe, expect, it } from 'vitest'

import {
  clearPendingVerification,
  readPendingVerification,
  rememberPendingVerification,
} from '@/lib/auth/verification'

const STORAGE_KEY = 'tutorconnect:pending-verification'

describe('pending email verification storage', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
  })

  it('round-trips the email and non-secret auth user ID for the tab session', () => {
    rememberPendingVerification({ email: 'learner@example.test', userId: 'user-123' })

    expect(readPendingVerification()).toEqual({
      email: 'learner@example.test',
      userId: 'user-123',
    })
  })

  it('ignores malformed or incomplete stored values', () => {
    for (const raw of ['', 'not json', '{}', '{"email":"a@b.test","userId":""}', 'null']) {
      window.sessionStorage.setItem(STORAGE_KEY, raw)
      expect(readPendingVerification()).toBeNull()
    }
  })

  it('clears the remembered pending sign-up', () => {
    rememberPendingVerification({ email: 'learner@example.test', userId: 'user-123' })
    clearPendingVerification()

    expect(window.sessionStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(readPendingVerification()).toBeNull()
  })
})
