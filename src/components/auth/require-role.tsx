import { Navigate, Outlet } from 'react-router-dom'

import { PageLoader } from '@/components/common/page-loader'
import { useAuth } from '@/providers/auth-provider'
import type { AppRole } from '@/types/auth'

const roleHome: Record<AppRole, string> = {
  student: '/student',
  tutor: '/tutor',
  admin: '/admin',
}

type RequireRoleProps = {
  allow: AppRole[]
}

/**
 * Route-level authorization. This is a usability guard, never the security
 * boundary: every table and RPC is still protected by RLS and database checks.
 */
export function RequireRole({ allow }: RequireRoleProps) {
  const { role, status } = useAuth()

  if (status === 'loading') return <PageLoader />
  if (!role) return <Navigate to="/account" replace />
  if (!allow.includes(role)) return <Navigate to={roleHome[role]} replace />

  return <Outlet />
}
