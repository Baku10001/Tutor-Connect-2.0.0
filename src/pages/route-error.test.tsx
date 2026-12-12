import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { RouteErrorPage } from '@/pages/route-error'

function ThrowingPage(): never {
  throw new Error('Test route failure')
}

describe('RouteErrorPage', () => {
  it('renders recovery controls and focuses the error heading', async () => {
    const router = createMemoryRouter([
      {
        path: '/',
        element: <ThrowingPage />,
        errorElement: <RouteErrorPage />,
      },
    ])

    render(<RouterProvider router={router} />)

    const heading = await screen.findByRole('heading', { name: /this page hit a snag/i })
    expect(heading).toBeInTheDocument()
    expect(heading).toHaveFocus()
    expect(screen.getByRole('button', { name: /reload page/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to home/i })).toHaveAttribute('href', '/')
    expect(screen.getByText(/nothing was saved or changed/i)).toBeInTheDocument()
  })
})
