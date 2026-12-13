import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'

import { AuthCard } from '@/components/auth/auth-card'
import { AuthField } from '@/components/auth/auth-field'
import { FormAlert } from '@/components/auth/form-alert'
import { PasswordInput } from '@/components/auth/password-input'
import { SubmitButton } from '@/components/auth/submit-button'
import { Skeleton } from '@/components/ui/skeleton'
import { getAuthCallbackError } from '@/lib/auth/callback'
import { updatePassword } from '@/lib/supabase/auth'
import { getAuthErrorMessage } from '@/lib/supabase/errors'
import { useAuth } from '@/providers/auth-provider'
import { resetPasswordSchema, type ResetPasswordValues } from '@/lib/validation/auth'

export function ResetPasswordPanel() {
  const { status, user, isRecovery, signOut, markRecoveryComplete } = useAuth()
  const [done, setDone] = useState(false)
  const [sessionsRevoked, setSessionsRevoked] = useState(true)
  const [callbackError] = useState(() => getAuthCallbackError())
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  async function onSubmit(values: ResetPasswordValues) {
    setServerError(null)

    try {
      const { error } = await updatePassword(values.password)
      if (error) {
        setServerError(getAuthErrorMessage(error))
        return
      }

      markRecoveryComplete()

      try {
        await signOut({ scope: 'global' })
        setSessionsRevoked(true)
      } catch {
        // The password is already changed. Local session cleanup is best effort.
        setSessionsRevoked(false)
      }

      setDone(true)
    } catch (error) {
      setServerError(
        getAuthErrorMessage(
          error instanceof Error ? error : null,
          'Could not update the password. Check your connection and try again.',
        ),
      )
    }
  }

  if (status === 'unconfigured') {
    return (
      <AuthCard
        title="Password recovery is unavailable"
        description="Connect the authentication backend before using recovery links."
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          This page is ready, but no recovery session can be verified without a configured
          Supabase project.
        </p>
        <p className="mt-4 text-xs">
          <Link
            to="/login"
            className="inline-flex items-center gap-1 font-semibold text-brand-violet hover:underline"
          >
            <ArrowLeft className="size-3" aria-hidden="true" />
            Return to log in
          </Link>
        </p>
      </AuthCard>
    )
  }

  if (status === 'loading') {
    return (
      <AuthCard title="Checking your recovery link" description="This takes a moment.">
        <div className="space-y-3" role="status" aria-label="Checking recovery link">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-13 w-full rounded-full" />
        </div>
      </AuthCard>
    )
  }

  if (done) {
    return (
      <AuthCard
        title="Password updated"
        description={
          sessionsRevoked
            ? 'The recovery session has been closed.'
            : 'The password changed, but session cleanup could not be confirmed.'
        }
      >
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-green-200 bg-green-50/70 p-6 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-green-700 shadow-sm">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-sm font-bold text-brand-ink">
            Your new password is active
          </p>
          <p className="mt-1.5 max-w-xs text-[11px] leading-relaxed text-muted-foreground">
            {sessionsRevoked
              ? 'Existing sessions have been revoked. Sign in again with the new password to continue.'
              : 'The new password is active, but session cleanup could not be confirmed. Sign in again and change the password if you are unsure.'}
          </p>
        </div>

        <Link
          to="/login"
          className="mt-5 flex h-11 w-full items-center justify-center rounded-full bg-brand-navy text-sm font-semibold text-white transition-colors hover:bg-brand-navy-soft"
        >
          Continue to log in
        </Link>
      </AuthCard>
    )
  }

  if (!user || !isRecovery) {
    return (
      <AuthCard
        title={callbackError ? 'This recovery link cannot be used' : 'Recovery link required'}
        description={
          callbackError
            ? 'The link has expired, was already used, or belongs to a different browser session.'
            : 'A normal login session cannot change a forgotten password from this page.'
        }
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {callbackError
              ? callbackError.message
              : 'Open the most recent recovery link from your email. Recovery links are time-limited and can only be used once.'}
          </p>
          <Link
            to="/forgot-password"
            className="flex h-11 w-full items-center justify-center rounded-full bg-brand-gradient text-sm font-semibold text-white shadow-glow transition-all hover:brightness-105"
          >
            Request a new recovery link
          </Link>
          <p className="text-center text-xs">
            <Link
              to="/login"
              className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-brand-violet"
            >
              <ArrowLeft className="size-3" aria-hidden="true" />
              Return to log in
            </Link>
          </p>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Set a new password"
      description={user.email ? `Recovery session for ${user.email}` : 'Recovery session active.'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError ? <FormAlert>{serverError}</FormAlert> : null}

        <AuthField
          label="New password"
          htmlFor="new-password"
          error={errors.password?.message}
          hint="At least 8 characters, including a letter and a number."
        >
          <PasswordInput
            id="new-password"
            autoComplete="new-password"
            placeholder="Choose a new password"
            autoFocus
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'new-password-error' : 'new-password-hint'}
            {...register('password')}
          />
        </AuthField>

        <AuthField
          label="Confirm new password"
          htmlFor="confirm-password"
          error={errors.confirmPassword?.message}
        >
          <PasswordInput
            id="confirm-password"
            autoComplete="new-password"
            placeholder="Repeat your new password"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? 'confirm-password-error' : undefined}
            {...register('confirmPassword')}
          />
        </AuthField>

        <SubmitButton
          pending={isSubmitting}
          pendingLabel="Updating password…"
          icon={<KeyRound aria-hidden="true" />}
        >
          Update password
        </SubmitButton>

        <p className="text-center text-xs">
          <Link
            to="/login"
            className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-brand-violet"
          >
            <ArrowLeft className="size-3" aria-hidden="true" />
            Return to log in
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}
