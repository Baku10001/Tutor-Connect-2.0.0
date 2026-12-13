import { LogOut, RefreshCw, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { toast } from 'sonner'

import { Container } from '@/components/common/container'
import { PageLoader } from '@/components/common/page-loader'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/providers/auth-provider'

function AccountState({
  title,
  description,
  onRetry,
  retrying,
}: {
  title: string
  description: string
  onRetry?: () => void
  retrying?: boolean
}) {
  const { signOut } = useAuth()

  async function handleSignOut() {
    try {
      await signOut()
    } catch {
      toast.error('Could not sign out. Refresh the page and try again.')
    }
  }

  return (
    <div className="py-16 sm:py-20">
      <Container>
        <div className="mx-auto max-w-xl rounded-[2rem] border border-border/80 bg-white p-8 text-center shadow-lift sm:p-10">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <ShieldAlert className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-brand-ink">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{description}</p>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            {onRetry ? (
              <Button type="button" variant="outline" onClick={onRetry} disabled={retrying}>
                <RefreshCw aria-hidden="true" />
                {retrying ? 'Retrying…' : 'Try again'}
              </Button>
            ) : null}
            <Button type="button" variant="dark" onClick={() => void handleSignOut()}>
              <LogOut aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </div>
      </Container>
    </div>
  )
}

export function RequireAuth() {
  const { status, user, profile, error, isEmailVerified, refreshProfile } = useAuth()
  const location = useLocation()
  const [refreshing, setRefreshing] = useState(false)

  if (status === 'loading') return <PageLoader />

  if (status === 'unconfigured' || status === 'unauthenticated') {
    const redirectTo = encodeURIComponent(`${location.pathname}${location.search}`)
    return <Navigate to={`/login?redirectTo=${redirectTo}`} replace />
  }

  if (!isEmailVerified) {
    return <Navigate to="/verify-email" replace state={{ email: user?.email }} />
  }

  if (error || !profile) {
    return (
      <AccountState
        title="Your account profile is unavailable"
        description={
          error ??
          'The account exists, but its profile could not be loaded. Try again before signing out.'
        }
        retrying={refreshing}
        onRetry={() => {
          setRefreshing(true)
          void refreshProfile().finally(() => setRefreshing(false))
        }}
      />
    )
  }

  if (profile.account_status !== 'active') {
    return (
      <AccountState
        title="This account is not active"
        description="Suspended or deleted accounts cannot access protected pages. If you believe this is a mistake, contact support once a monitored address is published."
      />
    )
  }

  return <Outlet />
}
