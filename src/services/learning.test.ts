import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockRpc } = vi.hoisted(() => ({ mockRpc: vi.fn() }))

vi.mock('@/lib/supabase/client', () => ({
  getSupabaseClient: () => ({ rpc: mockRpc }),
}))

vi.mock('@/lib/supabase/data', () => ({
  safeStorageName: (value: string) => value,
  throwIfError: (error: { message?: string } | null, fallback: string) => {
    if (error) throw new Error(error.message || fallback)
  },
}))

import { fetchTutorReviewRecords } from '@/services/learning'

describe('fetchTutorReviewRecords', () => {
  beforeEach(() => mockRpc.mockReset())

  it('uses the tutor-only RPC and normalizes its student display fields', async () => {
    mockRpc.mockResolvedValue({
      data: [
        {
          id: 'review-1',
          booking_id: 'booking-1',
          student_id: 'student-1',
          tutor_id: 'tutor-1',
          rating: '5',
          review_text: 'Clear explanations.',
          moderation_status: 'visible',
          is_featured: false,
          created_at: '2026-12-01T10:00:00Z',
          student_name: 'Student One',
          student_avatar_url: '/avatar.png',
        },
      ],
      error: null,
    })

    const rows = await fetchTutorReviewRecords('tutor-1')

    expect(mockRpc).toHaveBeenCalledWith('get_tutor_review_records', {
      p_tutor_id: 'tutor-1',
    })
    expect(rows).toEqual([
      expect.objectContaining({
        student_id: 'student-1',
        rating: 5,
        student: { full_name: 'Student One', avatar_url: '/avatar.png' },
      }),
    ])
  })

  it('surfaces errors from the secure review-record RPC', async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: 'Not allowed.' } })
    await expect(fetchTutorReviewRecords('other-tutor')).rejects.toThrow('Not allowed.')
  })
})
