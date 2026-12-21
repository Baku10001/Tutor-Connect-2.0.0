import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, GraduationCap } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { AuthField } from '@/components/auth/auth-field'
import { FormAlert } from '@/components/auth/form-alert'
import { PasswordInput } from '@/components/auth/password-input'
import { SubmitButton } from '@/components/auth/submit-button'
import { Input } from '@/components/ui/input'
import { educationLevels } from '@/config/education-levels'
import { cn } from '@/lib/utils'
import { signUpStudent } from '@/lib/supabase/auth'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { getAuthErrorMessage, isExistingAccountError } from '@/lib/supabase/errors'
import { rememberPendingVerification } from '@/lib/auth/verification'
import { studentRegisterSchema, type StudentRegisterValues } from '@/lib/validation/auth'

export function StudentRegisterForm() {
  const backendReady = isSupabaseConfigured
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const [existingAccount, setExistingAccount] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<StudentRegisterValues>({
    resolver: zodResolver(studentRegisterSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      educationLevel: '',
      password: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(values: StudentRegisterValues) {
    setServerError(null)
    setExistingAccount(false)

    try {
      const { data, error } = await signUpStudent({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        phone: values.phone,
        educationLevel: values.educationLevel,
      })

      if (error) {
        setExistingAccount(isExistingAccountError(error))
        setServerError(getAuthErrorMessage(error))
        return
      }

      if (data.session) {
        toast.success('Student account created.')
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

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError ? (
        <FormAlert>
          {serverError}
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
      ) : null}

      <AuthField label="Full name" htmlFor="student-name" error={errors.fullName?.message}>
        <Input
          id="student-name"
          autoComplete="name"
          placeholder="Ada Lovelace"
          autoFocus
          disabled={!backendReady}
          aria-invalid={Boolean(errors.fullName)}
          aria-describedby={errors.fullName ? 'student-name-error' : undefined}
          {...register('fullName')}
        />
      </AuthField>

      <AuthField label="Email address" htmlFor="student-email" error={errors.email?.message}>
        <Input
          id="student-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          disabled={!backendReady}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'student-email-error' : undefined}
          {...register('email')}
        />
      </AuthField>

      <div className="grid gap-4 sm:grid-cols-2">
        <AuthField
          label="Phone number"
          htmlFor="student-phone"
          optional
          error={errors.phone?.message}
        >
          <Input
            id="student-phone"
            type="tel"
            autoComplete="tel"
            placeholder="+977 98…"
            disabled={!backendReady}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? 'student-phone-error' : undefined}
            {...register('phone')}
          />
        </AuthField>

        <AuthField
          label="Education level"
          htmlFor="student-level"
          error={errors.educationLevel?.message}
        >
          <select
            id="student-level"
            disabled={!backendReady}
            aria-invalid={Boolean(errors.educationLevel)}
            aria-describedby={errors.educationLevel ? 'student-level-error' : undefined}
            className={cn(
              'h-11 w-full rounded-md border border-input bg-white px-3.5 text-sm text-foreground shadow-inset transition-[border-color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50',
              errors.educationLevel && 'border-destructive',
            )}
            {...register('educationLevel')}
          >
            <option value="">Choose a level</option>
            {educationLevels.map((level) => (
              <option key={level.value} value={level.value}>
                {level.label}
              </option>
            ))}
          </select>
        </AuthField>
      </div>

      <AuthField
        label="Password"
        htmlFor="student-password"
        error={errors.password?.message}
        hint="At least 8 characters, including a letter and a number."
      >
        <PasswordInput
          id="student-password"
          autoComplete="new-password"
          placeholder="Create a password"
          disabled={!backendReady}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={
            errors.password ? 'student-password-error' : 'student-password-hint'
          }
          {...register('password')}
        />
      </AuthField>

      <AuthField
        label="Confirm password"
        htmlFor="student-confirm-password"
        error={errors.confirmPassword?.message}
      >
        <PasswordInput
          id="student-confirm-password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          disabled={!backendReady}
          aria-invalid={Boolean(errors.confirmPassword)}
          aria-describedby={
            errors.confirmPassword ? 'student-confirm-password-error' : undefined
          }
          {...register('confirmPassword')}
        />
      </AuthField>

      <SubmitButton
        pending={isSubmitting}
        pendingLabel="Creating account…"
        disabled={!backendReady}
        icon={<GraduationCap aria-hidden="true" />}
      >
        Create student account
      </SubmitButton>

      <p className="text-center text-xs text-muted-foreground">
        Want to teach instead?{' '}
        <Link
          to="/register/tutor"
          className="inline-flex items-center gap-1 font-semibold text-brand-violet hover:underline"
        >
          Tutor registration
          <ArrowRight className="size-3" aria-hidden="true" />
        </Link>
      </p>
    </form>
  )
}
