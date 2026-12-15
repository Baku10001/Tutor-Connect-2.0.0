import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { App } from '@/App'
import { isSupabaseConfigured } from '@/lib/supabase/client'

describe('application shell', () => {
  it(
    'renders the public landing page without authentication',
    async () => {
      render(<App />)

      expect(
        await screen.findByRole(
          'heading',
          { level: 1, name: /learn without limits/i },
          { timeout: 5_000 },
        ),
      ).toBeInTheDocument()
      expect(screen.getAllByRole('link', { name: 'TutorConnect home' }).length).toBeGreaterThan(0)
      expect(screen.getAllByRole('link', { name: /find tutors/i }).length).toBeGreaterThan(0)
      expect(
        screen.getByText(
          isSupabaseConfigured
            ? /phase 2 · secure accounts connected/i
            : /phase 2 · account backend not configured/i,
        ),
      ).toBeInTheDocument()
    },
    20_000,
  )
})
