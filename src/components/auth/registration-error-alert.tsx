import { Link } from 'react-router-dom'

import { FormAlert } from '@/components/auth/form-alert'

type RegistrationErrorAlertProps = {
  message: string | null
  existingAccount: boolean
}

export function RegistrationErrorAlert({
  message,
  existingAccount,
}: RegistrationErrorAlertProps) {
  if (!message) return null

  return (
    <FormAlert>
      {message}
      {existingAccount ? (
        <>
          {' '}
          <Link to="/login" className="font-semibold underline underline-offset-2">
            Go to log in
          </Link>
          .
        </>
      ) : null}
    </FormAlert>
  )
}
