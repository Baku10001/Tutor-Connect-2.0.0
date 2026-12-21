import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { AuthField } from '@/components/auth/auth-field'
import { FormAlert } from '@/components/auth/form-alert'
import { PasswordInput } from '@/components/auth/password-input'
import { SubmitButton } from '@/components/auth/submit-button'
import { Input, Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { signUpTutor } from '@/lib/supabase/auth'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { getAuthErrorMessage, isExistingAccountError } from '@/lib/supabase/errors'
import { rememberPendingVerification } from '@/lib/auth/verification'
import type { SubjectOption } from '@/types/auth'
import { tutorRegisterSchema, type TutorRegisterValues } from '@/lib/validation/auth'

export function TutorRegisterForm() {
  const backendReady = isSupabaseConfigured
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const [existingAccount, setExistingAccount] = useState(false)
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<TutorRegisterValues>({
    resolver: zodResolver(tutorRegisterSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      profileSummary: '',
      subjects: [],
      password: '',
      confirmPassword: '',
    },
  })

  const subjectsQuery = useQuery({
    queryKey: ['subjects', 'active'],
    enabled: backendReady,
    queryFn: async (): Promise<SubjectOption[]> => {
      const { data, error } = await getSupabaseClient()
        .from('subjects')
        .select('id, name, slug')
        .eq('is_active', true)
        .order('name')

      if (error) throw error
      return (data ?? []) as SubjectOption[]
    },
  })

  const summaryValue = useWatch({ control, name: 'profileSummary' })
  const summaryLength = summaryValue.trim().length
  const subjectsUnavailable =
    !backendReady ||
    subjectsQuery.isPending ||
    subjectsQuery.isError ||
    !subjectsQuery.data?.length

  async function onSubmit(values: TutorRegisterValues) {
    setServerError(null)
    setExistingAccount(false)

    try {
      const { data, error } = await signUpTutor({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        phone: values.phone,
        profileSummary: values.profileSummary,
        subjectIds: values.subjects,
      })

      if (error) {
        setExistingAccount(isExistingAccountError(error))
        setServerError(getAuthErrorMessage(error))
        return
      }

      if (data.session) {
        toast.success('Tutor account created.')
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

      <AuthField label="Full name" htmlFor="tutor-name" error={errors.fullName?.message}>
        <Input
          id="tutor-name"
          autoComplete="name"
          placeholder="Your professional name"
          autoFocus
          disabled={!backendReady}
          aria-invalid={Boolean(errors.fullName)}
          aria-describedby={errors.fullName ? 'tutor-name-error' : undefined}
          {...register('fullName')}
        />
      </AuthField>

      <AuthField label="Email address" htmlFor="tutor-email" error={errors.email?.message}>
        <Input
          id="tutor-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          disabled={!backendReady}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'tutor-email-error' : undefined}
          {...register('email')}
        />
      </AuthField>

      <AuthField
        label="Phone number"
        htmlFor="tutor-phone"
        error={errors.phone?.message}
        hint="Kept private. Used for booking coordination after verification."
      >
        <Input
          id="tutor-phone"
          type="tel"
          autoComplete="tel"
          placeholder="+977 98…"
          disabled={!backendReady}
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={errors.phone ? 'tutor-phone-error' : 'tutor-phone-hint'}
          {...register('phone')}
        />
      </AuthField>

      <AuthField
        label="Teaching summary"
        htmlFor="tutor-summary"
        error={errors.profileSummary?.message}
        hint={`${summaryLength}/1,000 characters. This becomes the first draft of your tutor profile.`}
      >
        <Textarea
          id="tutor-summary"
          placeholder="Describe your approach, the students you help, and what a first session looks like."
          disabled={!backendReady}
          aria-invalid={Boolean(errors.profileSummary)}
          aria-describedby={errors.profileSummary ? 'tutor-summary-error' : 'tutor-summary-hint'}
          {...register('profileSummary')}
        />
      </AuthField>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-brand-ink">Subjects</p>

        {!backendReady ? (
          <p className="rounded-xl border border-border/70 bg-brand-paper p-3 text-[11px] leading-relaxed text-muted-foreground">
            Subject options load when the authentication backend is connected.
          </p>
        ) : subjectsQuery.isPending ? (
          <div className="grid gap-2 sm:grid-cols-2" role="status" aria-label="Loading subjects">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-xl" />
            ))}
          </div>
        ) : subjectsQuery.isError ? (
          <FormAlert>
            The subject list could not load.{' '}
            <button
              type="button"
              onClick={() => void subjectsQuery.refetch()}
              className="font-semibold underline underline-offset-2"
            >
              Try again
            </button>
            .
          </FormAlert>
        ) : subjectsQuery.data.length === 0 ? (
          <p className="rounded-xl border border-border/70 bg-brand-paper p-3 text-[11px] leading-relaxed text-muted-foreground">
            No subjects are available yet. The catalog needs to be seeded before tutor
            registration can continue.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {subjectsQuery.data.map((subject) => (
              <label
                key={subject.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border/80 bg-white p-3 text-xs font-medium text-brand-ink transition-colors hover:border-brand-lavender has-disabled:cursor-not-allowed has-disabled:opacity-50"
              >
                <input
                  type="checkbox"
                  value={subject.id}
                  disabled={!backendReady}
                  className="size-4 rounded border-border accent-brand-violet"
                  {...register('subjects')}
                />
                {subject.name}
              </label>
            ))}
          </div>
        )}

        {errors.subjects?.message ? (
          <p role="alert" className="text-[11px] font-medium text-destructive">
            {errors.subjects.message}
          </p>
        ) : null}
      </div>

      <AuthField
        label="Password"
        htmlFor="tutor-password"
        error={errors.password?.message}
        hint="At least 8 characters, including a letter and a number."
      >
        <PasswordInput
          id="tutor-password"
          autoComplete="new-password"
          placeholder="Create a password"
          disabled={!backendReady}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'tutor-password-error' : 'tutor-password-hint'}
          {...register('password')}
        />
      </AuthField>

      <AuthField
        label="Confirm password"
        htmlFor="tutor-confirm-password"
        error={errors.confirmPassword?.message}
      >
        <PasswordInput
          id="tutor-confirm-password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          disabled={!backendReady}
          aria-invalid={Boolean(errors.confirmPassword)}
          aria-describedby={errors.confirmPassword ? 'tutor-confirm-password-error' : undefined}
          {...register('confirmPassword')}
        />
      </AuthField>

      <div className="rounded-xl border border-border/70 bg-brand-paper p-3.5">
        <p className="text-[10px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
          After registration
        </p>
        <ol className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">
          <li>1. Confirm your email address.</li>
          <li>2. Complete your biography and teaching approach.</li>
          <li>3. Add qualifications and upload certificate files privately.</li>
          <li>4. Configure subjects, levels, modes, rates, and availability.</li>
          <li>5. Submit for verification and wait for approval.</li>
        </ol>
      </div>

      <SubmitButton
        pending={isSubmitting}
        pendingLabel="Creating account…"
        disabled={subjectsUnavailable}
        icon={<ShieldCheck aria-hidden="true" />}
      >
        Create tutor account
      </SubmitButton>

      <p className="text-center text-xs text-muted-foreground">
        Want to learn instead?{' '}
        <Link
          to="/register/student"
          className="inline-flex items-center gap-1 font-semibold text-brand-violet hover:underline"
        >
          Student registration
          <ArrowRight className="size-3" aria-hidden="true" />
        </Link>
      </p>
    </form>
  )
}
