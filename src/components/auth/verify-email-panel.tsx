import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, MailCheck, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router-dom'
import { toast } from 'sonner'

import { AuthCard } from '@/components/auth/auth-card'
import { AuthField } from '@/components/auth/auth-field'
import { FormAlert } from '@/components/auth/form-alert'
import { SubmitButton } from '@/components/auth/submit-button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { getAuthCallbackError } from '@/lib/auth/callback'
import {
  clearPendingVerification,
  readPendingVerification,
  rememberPendingVerification,
} from '@/lib/auth/verification'
import { checkEmailVerificationStatus, resendVerificationEmail } from '@/lib/supabase/auth'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { getAuthErrorMessage } from '@/lib/supabase/errors'
import { useAuth } from '@/providers/auth-provider'
import {
  resendVerificationSchema,
  type ResendVerificationValues,
} from '@/lib/validation/auth'

type VerifyRouteState = { email?: string; userId?: string } | null

export function VerifyEmailPanel() {
  const { status, user, isEmailVerified, refreshUser } = useAuth()
  const location = useLocation()
  const routeState = location.state as VerifyRouteState
  const [storedPending] = useState(() => readPendingVerification())
  const backendReady = isSupabaseConfigured
  const routeEmail = routeState?.email?.trim() || null
  const routeUserId = routeState?.userId?.trim() || null
  const fallbackPending =
    storedPending &&
    (!routeEmail || storedPending.email.toLowerCase() === routeEmail.toLowerCase())
      ? storedPending
      : null
  const accountEmail = user?.email ?? routeEmail ?? fallbackPending?.email ?? ''
  const pendingUserId = user?.id ?? routeUserId ?? fallbackPending?.userId ?? null
  const [confirmedElsewhere, setConfirmedElsewhere] = useState(false)
  const confirmed = isEmailVerified || confirmedElsewhere
  const [callbackError] = useState(() => getAuthCallbackError())
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ResendVerificationValues>({
    resolver: zodResolver(resendVerificationSchema),
    defaultValues: { email: accountEmail },
  })

  useEffect(() => {
    reset({ email: accountEmail })
  }, [accountEmail, reset])

  useEffect(() => {
    if (accountEmail && routeUserId) {
      rememberPendingVerification({ email: accountEmail, userId: routeUserId })
    }
  }, [accountEmail, routeUserId])

  useEffect(() => {
    if (status === 'authenticated' && isEmailVerified) {
      clearPendingVerification()
    }
  }, [isEmailVerified, status])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((current) => current - 1), 1_000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  // Confirming the address from another device updates the auth server only.
  // A signed-in tab re-reads its user; a pending sign-up tab polls the narrow
  // confirmation-status RPC using the auth user ID returned at sign-up. Both
  // also re-check when the tab regains focus, so the screen updates without a
  // manual refresh.
  useEffect(() => {
    if (!backendReady || status === 'loading' || confirmed) return

    const signedInUserId = status === 'authenticated' ? user?.id : null
    const userId = signedInUserId ?? pendingUserId
    if (!userId) return

    let active = true
    let checking = false

    const check = async () => {
      if (!active || checking) return
      checking = true

      try {
        if (signedInUserId) {
          await refreshUser()
        } else {
          const verified = await checkEmailVerificationStatus(userId)
          if (active && verified) setConfirmedElsewhere(true)
        }
      } catch {
        // A transient network failure should not disturb the verification screen.
      } finally {
        checking = false
      }
    }

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void check()
    }, 5_000)
    const handleFocus = () => {
      void check()
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void check()
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibility)
    void check()

    return () => {
      active = false
      window.clearInterval(interval)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [backendReady, confirmed, pendingUserId, refreshUser, status, user?.id])

  async function onSubmit(values: ResendVerificationValues) {
    setServerError(null)

    try {
      const { error } = await resendVerificationEmail(values.email)
      if (error) {
        setServerError(getAuthErrorMessage(error))
        return
      }

      setSentTo(values.email)
      setCooldown(60)
      toast.success('Verification email sent.')
    } catch (error) {
      setServerError(
        getAuthErrorMessage(
          error instanceof Error ? error : null,
          'Could not send the verification email. Check your connection and try again.',
        ),
      )
    }
  }

  if (status === 'loading') {
    return (
      <AuthCard title="Check your inbox" description="Confirming your account status.">
        <div className="space-y-3" role="status" aria-label="Checking email verification">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-13 w-full rounded-full" />
        </div>
      </AuthCard>
    )
  }

  if (!backendReady) {
    return (
      <AuthCard
        title="Email verification is unavailable"
        description="Connect the authentication backend before verification links can be sent."
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          This page is ready, but no verification email can be delivered without a configured
          Supabase project and SMTP provider.
        </p>
        <p className="mt-4 text-xs">
          <Link to="/login" className="font-semibold text-brand-violet hover:underline">
            Return to log in
          </Link>
        </p>
      </AuthCard>
    )
  }

  if (confirmed) {
    const signedIn = status === 'authenticated'
    const confirmedEmail = user?.email ?? accountEmail

    return (
      <AuthCard title="Email confirmed" description="Your address is verified.">
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-green-200 bg-green-50/70 p-6 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-green-700 shadow-sm">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-sm font-bold text-brand-ink">
            Your account is ready
          </p>
          <p className="mt-1.5 max-w-xs text-[11px] leading-relaxed text-muted-foreground">
            {confirmedEmail
              ? `${confirmedEmail} is confirmed. ${
                  signedIn
                    ? 'Protected account features are now available.'
                    : 'Log in to continue to your account.'
                }`
              : signedIn
                ? 'Your email is confirmed. Protected account features are now available.'
                : 'Your email is confirmed. Sign in to continue.'}
          </p>
        </div>

        <Link
          to={signedIn ? '/account' : '/login'}
          state={signedIn ? undefined : { email: confirmedEmail || undefined }}
          className="mt-5 flex h-11 w-full items-center justify-center rounded-full bg-brand-gradient text-sm font-semibold text-white shadow-glow transition-all hover:brightness-105"
        >
          {signedIn ? 'Continue to your account' : 'Continue to log in'}
        </Link>
      </AuthCard>
    )
  }

  const authenticated = status === 'authenticated' && Boolean(accountEmail)
  const awaitingConfirmation =
    authenticated || Boolean(pendingUserId) || Boolean(sentTo)
  const pollingForConfirmation = Boolean(pendingUserId)

  return (
    <AuthCard
      title={awaitingConfirmation ? 'Check your inbox' : 'Verify your email'}
      description={
        awaitingConfirmation
          ? `A verification link was sent to ${accountEmail}.`
          : 'Enter the address used to create your account.'
      }
    >
      <div className="mb-5 flex flex-col items-center rounded-2xl border border-dashed border-brand-lavender/60 bg-brand-paper p-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-brand-violet shadow-sm">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <p className="mt-4 font-display text-sm font-bold text-brand-ink">
          {awaitingConfirmation ? 'Verification link sent' : 'Confirm your address'}
        </p>
        <p className="mt-1.5 max-w-xs text-[11px] leading-relaxed text-muted-foreground">
          Links expire and can only be used once. Check your spam folder before requesting another
          message.
        </p>
        {pollingForConfirmation ? (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-brand-violet">
            <span className="relative flex size-1.5" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-violet/60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-1.5 rounded-full bg-brand-violet" />
            </span>
            This page updates automatically once the address is confirmed, even from another device.
          </p>
        ) : null}
      </div>

      {callbackError && !sentTo ? (
        <div className="mb-4">
          <FormAlert>{callbackError.message}</FormAlert>
        </div>
      ) : null}

      {sentTo ? (
        <div
          role="status"
          className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3.5 text-xs leading-relaxed text-green-900"
        >
          A new verification link was sent to <strong className="font-semibold">{sentTo}</strong>.
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError ? <FormAlert>{serverError}</FormAlert> : null}

        {authenticated ? (
          <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-brand-paper p-3.5">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-violet" aria-hidden="true" />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Signed in as <strong className="font-semibold text-brand-ink">{accountEmail}</strong>.
              Verification must be completed for this address.
            </p>
          </div>
        ) : (
          <AuthField
            label="Email address"
            htmlFor="verify-email"
            error={errors.email?.message}
          >
            <Input
              id="verify-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              disabled={!backendReady}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'verify-email-error' : undefined}
              {...register('email')}
            />
          </AuthField>
        )}

        <SubmitButton
          pending={isSubmitting}
          pendingLabel="Sending…"
          disabled={!backendReady || cooldown > 0}
          icon={<MailCheck aria-hidden="true" />}
        >
          {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend verification email'}
        </SubmitButton>

        <p className="text-center text-xs">
          <Link to="/login" className="font-semibold text-muted-foreground hover:text-brand-violet">
            Return to log in
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}
