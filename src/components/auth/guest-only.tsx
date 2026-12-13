import { Navigate, Outlet } from 'react-router-dom'

import { PageLoader } from '@/components/common/page-loader'
import { useAuth } from '@/providers/auth-provider'

export function GuestOnly() {
  const { status, isEmailVerified } = useAuth()

  if (status === 'loading') return <PageLoader />

  if (status === 'authenticated') {
    return <Navigate to={isEmailVerified ? '/account' : '/verify-email'} replace />
  }

  return <Outlet />
}
