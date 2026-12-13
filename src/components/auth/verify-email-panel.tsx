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
import { resendVerificationEmail } from '@/lib/supabase/auth'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { getAuthErrorMessage } from '@/lib/supabase/errors'
import { useAuth } from '@/providers/auth-provider'
import {
  resendVerificationSchema,
  type ResendVerificationValues,
} from '@/lib/validation/auth'

export function VerifyEmailPanel() {
  const { status, user, isEmailVerified } = useAuth()
  const location = useLocation()
  const routeState = location.state as { email?: string } | null
  const backendReady = isSupabaseConfigured
  const accountEmail = user?.email ?? routeState?.email ?? ''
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
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((current) => current - 1), 1_000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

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

  if (isEmailVerified) {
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
            {user?.email
              ? `${user.email} is confirmed. Protected account features are now available.`
              : 'Your email is confirmed. Sign in to continue.'}
          </p>
        </div>

        <Link
          to={status === 'authenticated' ? '/account' : '/login'}
          className="mt-5 flex h-11 w-full items-center justify-center rounded-full bg-brand-gradient text-sm font-semibold text-white shadow-glow transition-all hover:brightness-105"
        >
          {status === 'authenticated' ? 'Continue to your account' : 'Continue to log in'}
        </Link>
      </AuthCard>
    )
  }

  const authenticated = status === 'authenticated' && Boolean(accountEmail)

  return (
    <AuthCard
      title={authenticated ? 'Check your inbox' : 'Verify your email'}
      description={
        authenticated
          ? `A verification link was sent to ${accountEmail}.`
          : 'Enter the address used to create your account.'
      }
    >
      <div className="mb-5 flex flex-col items-center rounded-2xl border border-dashed border-brand-lavender/60 bg-brand-paper p-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-brand-violet shadow-sm">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <p className="mt-4 font-display text-sm font-bold text-brand-ink">
          {authenticated ? 'Verification link sent' : 'Confirm your address'}
        </p>
        <p className="mt-1.5 max-w-xs text-[11px] leading-relaxed text-muted-foreground">
          Links expire and can only be used once. Check your spam folder before requesting another
          message.
        </p>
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
