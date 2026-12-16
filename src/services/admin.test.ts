import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockInvoke } = vi.hoisted(() => ({
  mockInvoke: vi.fn(),
}))

vi.mock('@/lib/supabase/client', () => ({
  getSupabaseClient: () => ({ functions: { invoke: mockInvoke } }),
}))

import { createAdminUser } from '@/services/admin'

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
