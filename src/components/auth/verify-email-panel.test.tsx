import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { VerifyEmailPanel } from '@/components/auth/verify-email-panel'

const authState = vi.hoisted(() => ({
  value: {
    status: 'unauthenticated' as 'loading' | 'authenticated' | 'unauthenticated' | 'unconfigured',
    user: null as { id: string; email?: string } | null,
    isEmailVerified: false,
    refreshUser: vi.fn(async () => {}),
  },
}))

const authLib = vi.hoisted(() => ({
  checkEmailVerificationStatus: vi.fn(),
  resendVerificationEmail: vi.fn(),
}))

vi.mock('@/providers/auth-provider', () => ({
  useAuth: () => authState.value,
}))

vi.mock('@/lib/supabase/client', () => ({
  isSupabaseConfigured: true,
}))

vi.mock('@/lib/supabase/auth', () => authLib)

function renderPanel() {
  return render(
    <MemoryRouter initialEntries={['/verify-email']}>
      <VerifyEmailPanel />
    </MemoryRouter>,
  )
}

describe('VerifyEmailPanel automatic confirmation refresh', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.sessionStorage.clear()
    authState.value = {
      status: 'unauthenticated',
      user: null,
      isEmailVerified: false,
      refreshUser: vi.fn(async () => {}),
    }
    authLib.checkEmailVerificationStatus.mockReset()
    authLib.resendVerificationEmail.mockReset()
    authLib.resendVerificationEmail.mockResolvedValue({ error: null })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('polls the confirmation status for a pending sign-up and flips without a reload', async () => {
    window.sessionStorage.setItem(
      'tutorconnect:pending-verification',
      JSON.stringify({ email: 'learner@example.test', userId: 'pending-user-1' }),
    )
    authLib.checkEmailVerificationStatus.mockResolvedValueOnce(false).mockResolvedValueOnce(true)

    renderPanel()
    await act(async () => {})

    expect(screen.getByRole('heading', { name: 'Check your inbox' })).toBeInTheDocument()
    expect(
      screen.getByText(/updates automatically once the address is confirmed/i),
    ).toBeInTheDocument()
    expect(authLib.checkEmailVerificationStatus).toHaveBeenCalledWith('pending-user-1')
    expect(authLib.checkEmailVerificationStatus).toHaveBeenCalledTimes(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000)
    })

    expect(screen.getByRole('heading', { name: 'Email confirmed' })).toBeInTheDocument()
    expect(
      screen.getByText(/learner@example\.test is confirmed\. Log in to continue to your account/i),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /continue to log in/i })).toHaveAttribute(
      'href',
      '/login',
    )
    expect(authLib.checkEmailVerificationStatus).toHaveBeenCalledTimes(2)
  })

  it('re-reads a signed-in unverified user from the auth server on the polling interval', async () => {
    const refreshUser = vi.fn(async () => {
      if (refreshUser.mock.calls.length >= 2) {
        setVerified(true)
      }
    })
    let setVerified: (value: boolean) => void = () => {}

    function SignedInHarness() {
      const [verified, setVerifiedState] = useState(false)
      setVerified = setVerifiedState
      authState.value = {
        status: 'authenticated',
        user: { id: 'signed-in-1', email: 'pending@example.test' },
        isEmailVerified: verified,
        refreshUser,
      }
      return <VerifyEmailPanel />
    }

    render(
      <MemoryRouter initialEntries={['/verify-email']}>
        <SignedInHarness />
      </MemoryRouter>,
    )
    await act(async () => {})

    expect(screen.getByRole('heading', { name: 'Check your inbox' })).toBeInTheDocument()
    expect(screen.getByText(/signed in as/i)).toHaveTextContent('pending@example.test')
    expect(refreshUser).toHaveBeenCalledTimes(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000)
    })

    expect(screen.getByRole('heading', { name: 'Email confirmed' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /continue to your account/i })).toHaveAttribute(
      'href',
      '/account',
    )
    expect(refreshUser).toHaveBeenCalledTimes(2)
  })

  it('lets a pending sign-up request another verification email', async () => {
    window.sessionStorage.setItem(
      'tutorconnect:pending-verification',
      JSON.stringify({ email: 'learner@example.test', userId: 'pending-user-2' }),
    )
    authLib.checkEmailVerificationStatus.mockResolvedValue(false)

    renderPanel()
    await act(async () => {})

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /resend verification email/i }))
    })

    expect(authLib.resendVerificationEmail).toHaveBeenCalledWith('learner@example.test')
    expect(screen.getByText(/a new verification link was sent/i)).toHaveTextContent(
      'learner@example.test',
    )
    expect(screen.getByRole('button', { name: /resend in 60s/i })).toBeDisabled()
  })
})
