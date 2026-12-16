import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Loader2, Sparkles, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { FormField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { toMessage } from '@/lib/supabase/data'
import {
  createAccountSchema,
  generateTemporaryPassword,
  type CreateAccountValues,
} from '@/lib/validation/admin'
import { createAdminUser, type CreatedAdminUser } from '@/services/admin'
import { roleLabels } from '@/types/auth'

const defaultValues: CreateAccountValues = {
  fullName: '',
  email: '',
  role: 'student',
  password: '',
  phone: '',
  city: '',
}

type CreatedAccount = CreatedAdminUser & { password: string; warning: string | null }

type CreateAccountDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateAccountDialog({ open, onOpenChange }: CreateAccountDialogProps) {
  const queryClient = useQueryClient()
  const [created, setCreated] = useState<CreatedAccount | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CreateAccountValues>({
    resolver: zodResolver(createAccountSchema),
    defaultValues,
  })

  const mutation = useMutation({
    mutationFn: (values: CreateAccountValues) =>
      createAdminUser({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        role: values.role,
        phone: values.phone || undefined,
        city: values.city || undefined,
      }),
    onSuccess: (result, values) => {
      setCreated({
        ...result.user,
        password: values.password,
        warning: result.warning,
      })
      if (result.partial) {
        toast.warning(
          result.warning ?? 'Account created, but some setup needs attention.',
        )
      } else {
        toast.success('Account created and confirmed without email.')
      }
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      void queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      void queryClient.invalidateQueries({ queryKey: ['admin-audit'] })
    },
    onError: (error) => {
      toast.error(toMessage(error, 'Could not create the account.'))
    },
  })

  function handleClose() {
    if (mutation.isPending) return
    mutation.reset()
    reset(defaultValues)
    setCreated(null)
    onOpenChange(false)
  }

  function generatePassword() {
    setValue('password', generateTemporaryPassword(), { shouldValidate: true, shouldDirty: true })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          onOpenChange(true)
        } else {
          handleClose()
        }
      }}
    >
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        {created ? (
          <>
            <DialogHeader>
              <DialogTitle>
                {created.warning ? 'Account created with warnings' : 'Account created'}
              </DialogTitle>
              <DialogDescription>
                {created.full_name} can sign in immediately as a{' '}
                {roleLabels[created.role].toLowerCase()}. No email was sent, so share these
                credentials privately.
              </DialogDescription>
            </DialogHeader>

            {created.warning ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Some setup did not finish</p>
                  <p className="mt-1">{created.warning}</p>
                </div>
              </div>
            ) : null}

            <dl className="border-border/80 bg-brand-paper/50 space-y-3 rounded-2xl border p-4 text-sm">
              <div>
                <dt className="text-muted-foreground text-[10px] font-bold tracking-[0.14em] uppercase">
                  Email address
                </dt>
                <dd className="text-brand-ink mt-1 font-semibold break-all">{created.email}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-[10px] font-bold tracking-[0.14em] uppercase">
                  Temporary password
                </dt>
                <dd className="text-brand-ink mt-1 font-mono font-semibold break-all">
                  {created.password}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-[10px] font-bold tracking-[0.14em] uppercase">
                  Role
                </dt>
                <dd className="text-brand-ink mt-1 font-semibold">{roleLabels[created.role]}</dd>
              </div>
            </dl>

            <p className="text-muted-foreground text-xs leading-relaxed">
              Ask the account owner to change this temporary password in Settings after their first
              sign-in.
            </p>

            <DialogFooter>
              <Button type="button" variant="gradient" onClick={handleClose}>
                Done
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Add a student or tutor account</DialogTitle>
              <DialogDescription>
                Create an email-confirmed account without sending an email. The account can sign in
                immediately with the temporary password you set.
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={handleSubmit((values) => mutation.mutate(values))}
              className="space-y-4"
              noValidate
            >
              <FormField
                label="Full name"
                htmlFor="admin-create-account-name"
                error={errors.fullName?.message}
                required
              >
                <Input
                  id="admin-create-account-name"
                  autoComplete="off"
                  placeholder="Account holder's full name"
                  disabled={mutation.isPending}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={errors.fullName ? 'admin-create-account-name-error' : undefined}
                  {...register('fullName')}
                />
              </FormField>

              <FormField
                label="Email address"
                htmlFor="admin-create-account-email"
                error={errors.email?.message}
                required
              >
                <Input
                  id="admin-create-account-email"
                  type="email"
                  autoComplete="off"
                  placeholder="name@example.com"
                  disabled={mutation.isPending}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'admin-create-account-email-error' : undefined}
                  {...register('email')}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Role"
                  htmlFor="admin-create-account-role"
                  error={errors.role?.message}
                  required
                >
                  <Select
                    id="admin-create-account-role"
                    disabled={mutation.isPending}
                    aria-invalid={Boolean(errors.role)}
                    aria-describedby={errors.role ? 'admin-create-account-role-error' : undefined}
                    {...register('role')}
                  >
                    <option value="student">Student</option>
                    <option value="tutor">Tutor</option>
                  </Select>
                </FormField>

                <FormField
                  label="City"
                  htmlFor="admin-create-account-city"
                  optional
                  error={errors.city?.message}
                >
                  <Input
                    id="admin-create-account-city"
                    autoComplete="off"
                    placeholder="Kathmandu"
                    disabled={mutation.isPending}
                    aria-invalid={Boolean(errors.city)}
                    aria-describedby={errors.city ? 'admin-create-account-city-error' : undefined}
                    {...register('city')}
                  />
                </FormField>
              </div>

              <FormField
                label="Temporary password"
                htmlFor="admin-create-account-password"
                error={errors.password?.message}
                hint="At least 8 characters, including a letter and a number. The account owner can change it in Settings."
                required
              >
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="admin-create-account-password"
                    type="text"
                    autoComplete="new-password"
                    spellCheck={false}
                    placeholder="Set a temporary password"
                    className="min-w-0 flex-1 font-mono"
                    disabled={mutation.isPending}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={
                      errors.password
                        ? 'admin-create-account-password-error'
                        : 'admin-create-account-password-hint'
                    }
                    {...register('password')}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="sm:shrink-0"
                    disabled={mutation.isPending}
                    onClick={generatePassword}
                  >
                    <Sparkles aria-hidden="true" />
                    Generate
                  </Button>
                </div>
              </FormField>

              <FormField
                label="Phone number"
                htmlFor="admin-create-account-phone"
                optional
                error={errors.phone?.message}
              >
                <Input
                  id="admin-create-account-phone"
                  type="tel"
                  autoComplete="off"
                  placeholder="+977 98..."
                  disabled={mutation.isPending}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'admin-create-account-phone-error' : undefined}
                  {...register('phone')}
                />
              </FormField>

              <p className="border-border/70 bg-brand-paper/60 text-muted-foreground rounded-xl border p-3 text-[11px] leading-relaxed">
                Only student and tutor roles can be created here. Administrator access remains
                server-bootstrap only, and every created account is written to the admin audit
                trail.
              </p>

              {mutation.isError ? (
                <p role="alert" className="text-destructive text-xs font-medium">
                  {toMessage(mutation.error, 'Could not create the account.')}
                </p>
              ) : null}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={mutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="gradient" disabled={mutation.isPending}>
                  {mutation.isPending ? (
                    <Loader2
                      className="animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <UserPlus aria-hidden="true" />
                  )}
                  {mutation.isPending ? 'Creating account…' : 'Create account'}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
