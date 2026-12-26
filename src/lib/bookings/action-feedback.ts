import type { BookingStatus } from '@/types/bookings'

export type BookingAction = 'accept' | 'reject' | 'cancel' | 'complete'

export type BookingActionFeedback = {
  type: 'success' | 'error'
  message: string
}

export function getBookingActionFeedback(
  action: BookingAction,
  result: BookingStatus | undefined,
): BookingActionFeedback {
  if (
    (action === 'accept' && result !== 'accepted') ||
    (action === 'reject' && result !== 'rejected')
  ) {
    return {
      type: 'error',
      message:
        result === 'cancelled'
          ? 'This request had expired or its session time had passed; it was closed.'
          : 'This request is no longer pending.',
    }
  }

  return {
    type: 'success',
    message:
      action === 'accept'
        ? 'Booking accepted. The student has been notified.'
        : action === 'reject'
          ? 'Booking declined with a recorded reason.'
          : action === 'cancel'
            ? 'Booking cancelled.'
            : 'Session marked complete. The student can now leave a review.',
  }
}
