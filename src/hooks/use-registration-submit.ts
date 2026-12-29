import type { AuthResponse } from '@supabase/supabase-js'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { rememberPendingVerification } from '@/lib/auth/verification'
import { getAuthErrorMessage, isExistingAccountError } from '@/lib/supabase/errors'

type RegistrationValues = { email: string }

export function useRegistrationSubmit<TValues extends RegistrationValues>(
  submit: (values: TValues) => Promise<AuthResponse>,
  signedInSuccessMessage: string,
) {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const [existingAccount, setExistingAccount] = useState(false)

  async function onSubmit(values: TValues) {
    setServerError(null)
    setExistingAccount(false)

    try {
      const { data, error } = await submit(values)

      if (error) {
        setExistingAccount(isExistingAccountError(error))
        setServerError(getAuthErrorMessage(error))
        return
      }

      if (data.session) {
        toast.success(signedInSuccessMessage)
        navigate('/account', { replace: true })
        return
      }

      const userId = data.user?.id
      if (userId) {
        rememberPendingVerification({ email: values.email, userId })
      }

      toast.success('Account created. Check your email to verify it.')
      navigate('/verify-email', {
        replace: true,
        state: { email: values.email, userId },
      })
    } catch (error) {
      setServerError(
        getAuthErrorMessage(
          error instanceof Error ? error : null,
          'Could not reach the authentication service. Check your connection and try again.',
        ),
      )
    }
  }

  return { serverError, existingAccount, onSubmit }
}
