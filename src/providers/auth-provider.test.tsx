import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { AuthProvider, useAuth } from '@/providers/auth-provider'

const fake = vi.hoisted(() => {
  const state: { session: unknown; getUserResult: unknown } = {
    session: null,
    getUserResult: null,
  }

  const builder = (result: unknown) => {
    const query = {
      select: () => query,
      eq: () => query,
      maybeSingle: async () => result,
    }
    return query
  }

  const client = {
    auth: {
      getSession: async () => ({ data: { session: state.session }, error: null }),
      getUser: async () => state.getUserResult,
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: () => {} } },
      }),
    },
    from: (table: string) => {
      if (table === 'profiles') {
        return builder({
          data: {
            id: 'user-1',
            full_name: 'Pending Learner',
            avatar_url: null,
            preferred_language: 'en',
            timezone: 'UTC',
            city: null,
            area: null,
            account_status: 'active',
            onboarding_completed_at: null,
            created_at: '2026-12-21T00:00:00Z',
            updated_at: '2026-12-21T00:00:00Z',
          },
          error: null,
        })
      }
      if (table === 'user_roles') {
        return builder({ data: { role: 'student' }, error: null })
      }
      throw new Error(`Unexpected table in auth provider test: ${table}`)
    },
  }

  return { state, client }
})

vi.mock('@/lib/supabase/client', () => ({
  isSupabaseConfigured: true,
  getSupabaseClient: () => fake.client,
}))

const unconfirmedUser = {
  id: 'user-1',
  email: 'pending@example.test',
  email_confirmed_at: null,
  confirmed_at: null,
}

const serverConfirmedUser = {
  ...unconfirmedUser,
  email_confirmed_at: '2026-12-21T00:00:00.000Z',
}

function Probe() {
  const { status, isEmailVerified, refreshUser } = useAuth()
  return (
    <>
      <span data-testid="status">{status}</span>
      <span data-testid="verified">{String(isEmailVerified)}</span>
      <button type="button" onClick={() => void refreshUser()}>
        Refresh user
      </button>
    </>
  )
}

describe('AuthProvider.refreshUser', () => {
  it('picks up server-side email confirmation without a page reload', async () => {
    fake.state.session = {
      access_token: 'token',
      refresh_token: 'refresh',
      token_type: 'bearer',
      expires_in: 3600,
      user: unconfirmedUser,
    }
    fake.state.getUserResult = {
      data: { user: serverConfirmedUser },
      error: null,
    }

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('authenticated')
    })
    expect(screen.getByTestId('verified')).toHaveTextContent('false')

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Refresh user' }))
    })

    expect(screen.getByTestId('status')).toHaveTextContent('authenticated')
    expect(screen.getByTestId('verified')).toHaveTextContent('true')
  })
})
