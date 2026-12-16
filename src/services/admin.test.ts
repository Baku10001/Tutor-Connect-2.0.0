import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockInvoke, mockRpc } = vi.hoisted(() => ({
  mockInvoke: vi.fn(),
  mockRpc: vi.fn(),
}))

vi.mock('@/lib/supabase/client', () => ({
  getSupabaseClient: () => ({ functions: { invoke: mockInvoke }, rpc: mockRpc }),
}))

import { createAdminUser, fetchAdminTutorDetail } from '@/services/admin'

const input = {
  fullName: 'Sita Rai',
  email: 'sita@example.com',
  password: 'StudentPass123',
  role: 'tutor' as const,
  phone: '+977 9800000000',
  city: 'Kathmandu',
}

describe('createAdminUser', () => {
  beforeEach(() => {
    mockInvoke.mockReset()
    mockRpc.mockReset()
  })

  it('invokes the account function with normalized values and returns the created user', async () => {
    mockInvoke.mockResolvedValue({
      data: {
        user: {
          id: '3f5e23db-1c42-44be-8bf0-99ed48b6a900',
          email: 'sita@example.com',
          full_name: 'Sita Rai',
          role: 'tutor',
        },
      },
      error: null,
    })

    const created = await createAdminUser({
      ...input,
      fullName: '  Sita Rai  ',
      email: ' Sita@Example.com ',
      phone: '  ',
      city: ' Kathmandu ',
    })

    expect(mockInvoke).toHaveBeenCalledWith('admin-create-account', {
      body: {
        fullName: 'Sita Rai',
        email: 'sita@example.com',
        password: 'StudentPass123',
        role: 'tutor',
        phone: undefined,
        city: 'Kathmandu',
      },
    })
    expect(created).toEqual({
      user: {
        id: '3f5e23db-1c42-44be-8bf0-99ed48b6a900',
        email: 'sita@example.com',
        full_name: 'Sita Rai',
        role: 'tutor',
      },
      partial: false,
      warning: null,
    })
  })

  it('surfaces a partial setup warning instead of reporting unqualified success', async () => {
    mockInvoke.mockResolvedValue({
      data: {
        status: 'partial',
        user: {
          id: '3f5e23db-1c42-44be-8bf0-99ed48b6a900',
          email: 'sita@example.com',
          full_name: 'Sita Rai',
          role: 'tutor',
        },
        warning: 'Account created, but the following could not be completed: admin audit trail.',
        issues: ['audit'],
      },
      error: null,
    })

    const created = await createAdminUser(input)

    expect(created.partial).toBe(true)
    expect(created.warning).toContain('admin audit trail')
    expect(created.user.id).toBe('3f5e23db-1c42-44be-8bf0-99ed48b6a900')
  })

  it('treats a legacy warning response without status as partial', async () => {
    mockInvoke.mockResolvedValue({
      data: {
        user: {
          id: '3f5e23db-1c42-44be-8bf0-99ed48b6a900',
          email: 'sita@example.com',
          full_name: 'Sita Rai',
          role: 'tutor',
        },
        warning: 'Account created, but some optional setup could not be completed.',
      },
      error: null,
    })

    const created = await createAdminUser(input)

    expect(created.partial).toBe(true)
    expect(created.warning).toBe(
      'Account created, but some optional setup could not be completed.',
    )
  })

  it('surfaces the server error message returned by the Edge Function', async () => {
    mockInvoke.mockResolvedValue({
      data: null,
      error: Object.assign(new Error('Edge Function returned a non-2xx status code'), {
        name: 'FunctionsHttpError',
        context: {
          json: async () => ({ error: 'An account already exists for this email address.' }),
        },
      }),
    })

    await expect(createAdminUser(input)).rejects.toThrow(
      'An account already exists for this email address.',
    )
  })

  it('reports a reachability message when the function cannot be reached', async () => {
    mockInvoke.mockResolvedValue({
      data: null,
      error: Object.assign(new Error('Failed to send a request to the Edge Function'), {
        name: 'FunctionsFetchError',
      }),
    })

    await expect(createAdminUser(input)).rejects.toThrow(
      'Could not reach the account creation service. Check your connection and try again.',
    )
  })

  it('rejects a mismatched response without a created account id', async () => {
    mockInvoke.mockResolvedValue({ data: {}, error: null })

    await expect(createAdminUser(input)).rejects.toThrow(
      'The account was created but no details were returned. Refresh the user list.',
    )
  })
})

describe('fetchAdminTutorDetail', () => {
  beforeEach(() => {
    mockRpc.mockReset()
  })

  it('calls the admin detail RPC and normalizes numeric fields and missing arrays', async () => {
    mockRpc.mockResolvedValue({
      data: {
        tutor_id: '11111111-1111-4111-8111-111111111111',
        full_name: 'Pending Tutor',
        experience_years: '4',
        profile_completion_pct: '80',
        average_rating: '0',
        review_count: '0',
        completed_sessions: '0',
        total_students: '0',
        certificates: [
          {
            id: 'cert-1',
            title: 'Degree',
            storage_path: 'tutor/certificate.pdf',
            is_verified: false,
          },
        ],
        modes: [
          {
            id: 'mode-1',
            mode: 'online',
            hourly_rate: '1500.00',
            currency: 'NPR',
            travel_fee: '0',
            max_travel_km: null,
            default_duration_minutes: '60',
            min_duration_minutes: '30',
            max_duration_minutes: '120',
            duration_step_minutes: '30',
            max_students_per_session: '1',
          },
        ],
        subjects: [{ id: 'subject-row-1', subject_id: 'subject-1', name: 'Maths' }],
      },
      error: null,
    })

    const detail = await fetchAdminTutorDetail('11111111-1111-4111-8111-111111111111')

    expect(mockRpc).toHaveBeenCalledWith('admin_get_tutor_verification_detail', {
      p_tutor_id: '11111111-1111-4111-8111-111111111111',
    })
    expect(detail.experience_years).toBe(4)
    expect(detail.profile_completion_pct).toBe(80)
    expect(detail.qualifications).toEqual([])
    expect(detail.certificates[0]).toMatchObject({
      title: 'Degree',
      size_bytes: 0,
      is_verified: false,
    })
    expect(detail.modes[0]).toMatchObject({
      hourly_rate: 1500,
      max_travel_km: null,
      max_students_per_session: 1,
    })
    expect(detail.subjects[0].levels).toEqual([])
    expect(detail.service_areas).toEqual([])
    expect(detail.availability).toEqual([])
  })

  it('surfaces RPC errors with the admin detail fallback message', async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: { message: 'Administrator access is required.' },
    })

    await expect(fetchAdminTutorDetail('missing')).rejects.toThrow(
      'Administrator access is required.',
    )
  })
})
