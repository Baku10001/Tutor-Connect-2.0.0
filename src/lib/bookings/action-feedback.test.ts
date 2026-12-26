import { describe, expect, it } from 'vitest'

import { getBookingActionFeedback } from './action-feedback'

describe('getBookingActionFeedback', () => {
  it('reports an expired accept as an error instead of success', () => {
    expect(getBookingActionFeedback('accept', 'cancelled')).toEqual({
      type: 'error',
      message: 'This request had expired or its session time had passed; it was closed.',
    })
  })

  it('reports a successful accept as success', () => {
    expect(getBookingActionFeedback('accept', 'accepted')).toEqual({
      type: 'success',
      message: 'Booking accepted. The student has been notified.',
    })
  })

  it('reports a response that is no longer pending as an error', () => {
    expect(getBookingActionFeedback('reject', 'accepted')).toEqual({
      type: 'error',
      message: 'This request is no longer pending.',
    })
  })
})
