import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { LoginPage } from '@/pages/login'
import { AuthProvider } from '@/providers/auth-provider'

vi.mock('@/lib/supabase/client', () => ({
  isSupabaseConfigured: false,
  getSupabaseClient: () => {
    throw new Error('Supabase is not configured for this test.')
  },
}))

describe('login page without a configured backend', () => {
  it('names the missing backend and disables credential entry', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(screen.getByText(/authentication backend is not configured/i)).toBeInTheDocument()
    expect(screen.getByText(/account forms stay disabled/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/email address/i)).toBeDisabled()
    expect(screen.getByLabelText(/^password$/i)).toBeDisabled()
    expect(screen.getByRole('button', { name: /^log in$/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /show password/i })).toBeDisabled()
    expect(screen.queryByText(/registration is not live yet/i)).not.toBeInTheDocument()
  })
})
