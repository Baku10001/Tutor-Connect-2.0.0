import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, LogIn } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { AuthField } from '@/components/auth/auth-field'
import { FormAlert } from '@/components/auth/form-alert'
import { PasswordInput } from '@/components/auth/password-input'
import { SubmitButton } from '@/components/auth/submit-button'
import { Input } from '@/components/ui/input'
import { safeRedirect } from '@/lib/auth/redirect'
import { signInWithEmail } from '@/lib/supabase/auth'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import {
  getAuthErrorMessage,
  isEmailNotConfirmed,
} from '@/lib/supabase/errors'
import { loginSchema, type LoginValues } from '@/lib/validation/auth'
import { useAuth } from '@/providers/auth-provider'

export function LoginForm() {
  const backendReady = isSupabaseConfigured
  const { markRecoveryComplete } = useAuth()
  const location = useLocation()
  const routeState = location.state as { email?: string } | null
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [serverError, setServerError] = useState<string | null>(null)
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: routeState?.email ?? '', password: '' },
  })

  async function onSubmit(values: LoginValues) {
    setServerError(null)
    setUnconfirmedEmail(null)

    try {
      const { data, error } = await signInWithEmail(values.email, values.password)

      if (error) {
        if (isEmailNotConfirmed(error)) {
          setUnconfirmedEmail(values.email)
        } else {
          setServerError(getAuthErrorMessage(error))
        }
        return
      }

      if (!data.session) {
        navigate('/verify-email', { replace: true, state: { email: values.email } })
        return
      }

      // An explicit password login ends any stale recovery flag left in this tab.
      markRecoveryComplete()
      toast.success('Signed in.')
      navigate(safeRedirect(searchParams.get('redirectTo')), { replace: true })
    } catch (error) {
      setServerError(
        getAuthErrorMessage(
          error instanceof Error ? error : null,
          'Could not reach the authentication service. Check your connection and try again.',
        ),
      )
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError ? <FormAlert>{serverError}</FormAlert> : null}

      {unconfirmedEmail ? (
        <FormAlert>
          Confirm your email before signing in.{' '}
          <Link
            to="/verify-email"
            state={{ email: unconfirmedEmail }}
            className="font-semibold underline underline-offset-2"
          >
            Request a new verification link
          </Link>
          .
        </FormAlert>
      ) : null}

      <AuthField label="Email address" htmlFor="login-email" error={errors.email?.message}>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          autoFocus
          disabled={!backendReady}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'login-email-error' : undefined}
          {...register('email')}
        />
      </AuthField>

      <AuthField label="Password" htmlFor="login-password" error={errors.password?.message}>
        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          placeholder="Your password"
          disabled={!backendReady}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'login-password-error' : undefined}
          {...register('password')}
        />
      </AuthField>

      <div className="flex justify-end">
        <Link
          to="/forgot-password"
          className="text-xs font-semibold text-brand-violet hover:underline"
        >
          Forgot your password?
        </Link>
      </div>

      <SubmitButton
        pending={isSubmitting}
        pendingLabel="Signing in…"
        disabled={!backendReady}
        icon={<LogIn aria-hidden="true" />}
      >
        Log in
      </SubmitButton>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-muted-foreground">New to TutorConnect?</span>
        <Link
          to="/register"
          className="inline-flex items-center gap-1 font-semibold text-brand-ink hover:text-brand-violet"
        >
          Create an account
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </form>
  )
}
