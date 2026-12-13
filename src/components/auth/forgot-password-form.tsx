import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'

import { AuthField } from '@/components/auth/auth-field'
import { FormAlert } from '@/components/auth/form-alert'
import { SubmitButton } from '@/components/auth/submit-button'
import { Input } from '@/components/ui/input'
import { requestPasswordReset } from '@/lib/supabase/auth'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { getAuthErrorMessage } from '@/lib/supabase/errors'
import { forgotPasswordSchema, type ForgotPasswordValues } from '@/lib/validation/auth'

export function ForgotPasswordForm() {
  const backendReady = isSupabaseConfigured
  const [serverError, setServerError] = useState<string | null>(null)
  const [sentEmail, setSentEmail] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  async function onSubmit(values: ForgotPasswordValues) {
    setServerError(null)

    try {
      const { error } = await requestPasswordReset(values.email)
      if (error) {
        setServerError(getAuthErrorMessage(error))
        return
      }

      setSentEmail(values.email)
    } catch (error) {
      setServerError(
        getAuthErrorMessage(
          error instanceof Error ? error : null,
          'Could not reach the authentication service. Check your connection and try again.',
        ),
      )
    }
  }

  if (sentEmail) {
    return (
      <div className="space-y-5">
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-green-200 bg-green-50/70 p-6 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-green-700 shadow-sm">
            <MailCheck className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-sm font-bold text-brand-ink">Check your inbox</p>
          <p className="mt-1.5 max-w-xs text-[11px] leading-relaxed text-muted-foreground">
            If an account exists for <strong className="font-semibold text-brand-ink">{sentEmail}</strong>,
            a time-limited recovery link is on its way. It may take a minute to arrive.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSentEmail(null)}
          className="w-full text-xs font-semibold text-brand-violet hover:underline"
        >
          Send another link
        </button>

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
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError ? <FormAlert>{serverError}</FormAlert> : null}

      <AuthField
        label="Email address"
        htmlFor="recovery-email"
        error={errors.email?.message}
        hint="Use the address linked to your TutorConnect account."
      >
        <Input
          id="recovery-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          autoFocus
          disabled={!backendReady}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'recovery-email-error' : 'recovery-email-hint'}
          {...register('email')}
        />
      </AuthField>

      <SubmitButton
        pending={isSubmitting}
        pendingLabel="Sending link…"
        disabled={!backendReady}
        icon={<MailCheck aria-hidden="true" />}
      >
        Send recovery link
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
  )
}
