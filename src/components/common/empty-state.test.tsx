import { Compass } from 'lucide-react'
import { describe, expect, it } from 'vitest'

import { EmptyState } from '@/components/common/empty-state'
import { render, screen } from '@testing-library/react'

describe('EmptyState', () => {
  it('renders an honest empty state with an accessible heading and action', () => {
    render(
      <EmptyState
        icon={Compass}
        title="Nothing here yet"
        description="This space stays empty until real data exists."
        action={<a href="/start">Get started</a>}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Nothing here yet' })).toBeInTheDocument()
    expect(screen.getByText('This space stays empty until real data exists.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/start')
  })
})
