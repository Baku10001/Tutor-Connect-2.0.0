import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PageLoader } from '@/components/common/page-loader'

describe('PageLoader', () => {
  it('announces that a lazy route is loading', () => {
    render(<PageLoader />)

    expect(screen.getByRole('status')).toHaveTextContent(/loading tutorconnect/i)
    expect(screen.getByText(/loading tutorconnect/i)).toBeVisible()
  })
})
