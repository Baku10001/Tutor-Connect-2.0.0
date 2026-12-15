import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Camera, KeyRound, Loader2, Save, ShieldCheck } from 'lucide-react'
import imageCompression from 'browser-image-compression'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { Avatar } from '@/components/common/avatar'
import { FormField } from '@/components/common/form-field'
import { PageHeading } from '@/components/common/page-heading'
import { StatusNote } from '@/components/common/status-note'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { timezoneOptions } from '@/config/timezones'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { toMessage } from '@/lib/supabase/data'
import { passwordSchema } from '@/lib/validation/common'
import { updatePassword } from '@/lib/supabase/auth'
import { useAuth } from '@/providers/auth-provider'
import {
  fetchContact,
  saveAvatarUrl,
  saveContact,
  updateProfileBasics,
  uploadAvatar,
} from '@/services/marketplace'
import { roleLabels } from '@/types/auth'

const profileSchema = z.object({
  full_name: z.string().trim().min(2, 'Use at least 2 characters.').max(120),
  city: z.string().trim().max(120),
  area: z.string().trim().max(160),
  timezone: z.string().trim().min(1).max(80),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((value) => value === '' || /^[+0-9 ()-]{7,20}$/.test(value), {
      message: 'Use 7–20 digits and standard phone symbols.',
    }),
  alternate_email: z
    .string()
    .trim()
    .max(254)
    .refine((value) => value === '' || z.string().email().safeParse(value).success, {
      message: 'Enter a valid email address.',
    }),
})

type ProfileValues = z.infer<typeof profileSchema>

const passwordFormSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm the new password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'The passwords do not match.',
    path: ['confirmPassword'],
  })

type PasswordValues = z.infer<typeof passwordFormSchema>

export function SettingsPage() {
  const { user, profile, role, refreshProfile } = useAuth()
  const queryClient = useQueryClient()
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useDocumentMeta({
    title: 'Account settings',
    description: 'Manage your TutorConnect name, location, timezone, contact details, and password.',
    noIndex: true,
  })

  const contactQuery = useQuery({
    queryKey: ['profile-contact', user?.id],
    queryFn: () => fetchContact(user!.id),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    values: {
      full_name: profile?.full_name ?? '',
      city: profile?.city ?? '',
      area: profile?.area ?? '',
      timezone: profile?.timezone ?? 'Asia/Kathmandu',
      phone: contactQuery.data?.phone ?? '',
      alternate_email: contactQuery.data?.alternate_email ?? '',
    },
  })

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors, isSubmitting: savingPassword },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordFormSchema) })

  async function onSubmit(values: ProfileValues) {
    if (!user) return
    try {
      await Promise.all([
        updateProfileBasics(user.id, {
          full_name: values.full_name,
          city: values.city || null,
          area: values.area || null,
          timezone: values.timezone,
        }),
        saveContact(user.id, {
          phone: values.phone || null,
          alternateEmail: values.alternate_email || null,
        }),
      ])
      await refreshProfile()
      void queryClient.invalidateQueries({ queryKey: ['profile-contact'] })
      toast.success('Account details saved.')
    } catch (error) {
      toast.error(toMessage(error, 'Could not save your account details.'))
    }
  }

  async function onChangePassword(values: PasswordValues) {
    try {
      const { error } = await updatePassword(values.password)
      if (error) throw error
      resetPasswordForm()
      toast.success('Password updated. Use the new password the next time you sign in.')
    } catch (error) {
      toast.error(toMessage(error, 'Could not update the password.'))
    }
  }

  async function handleAvatar(file: File | undefined) {
    if (!file || !user) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Choose a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error('Choose an image smaller than 8 MB.')
      return
    }
    setUploading(true)
    try {
      const compressed = await imageCompression(file, {
        maxWidthOrHeight: 1024,
        maxSizeMB: 1.5,
        useWebWorker: true,
        fileType: 'image/webp',
      })
      const renamed = new File([compressed], `${file.name.replace(/\.[^.]+$/, '')}.webp`, {
        type: 'image/webp',
      })
      const url = await uploadAvatar(user.id, renamed)
      await saveAvatarUrl(user.id, url)
      await refreshProfile()
      toast.success('Profile photo updated.')
    } catch (error) {
      toast.error(toMessage(error, 'Could not update the profile photo.'))
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  if (!profile || !user) return null

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Account settings"
        title="Your details, your control"
        description="Update your public name and location, keep private contact details accurate, and change your password."
      />

      {!isSupabaseConfigured ? (
        <StatusNote tone="warning" title="Settings need the backend">
          Account changes are written to Supabase. Link the project and sign in to edit real profile
          records.
        </StatusNote>
      ) : null}

      <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar src={profile.avatar_url} name={profile.full_name} size="xl" />
            <div className="min-w-0">
              <p className="font-display text-lg font-extrabold text-brand-ink">{profile.full_name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {role ? <Badge variant="secondary">{roleLabels[role]}</Badge> : null}
                <Badge variant={profile.account_status === 'active' ? 'success' : 'warning'}>
                  {profile.account_status}
                </Badge>
                <Badge variant="outline" className="max-w-full min-w-0">
                  <span className="min-w-0 truncate">{user.email}</span>
                </Badge>
              </div>
            </div>
          </div>
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || !isSupabaseConfigured}
            >
              {uploading ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Camera aria-hidden="true" />
              )}
              {uploading ? 'Uploading…' : 'Change photo'}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              aria-label="Upload a profile photo"
              onChange={(event) => void handleAvatar(event.target.files?.[0])}
            />
            <p className="mt-1 text-[10px] text-muted-foreground">JPEG, PNG, or WebP · up to 8 MB</p>
          </div>
        </div>
      </section>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7"
        noValidate
      >
        <h2 className="font-display text-xl font-extrabold text-brand-ink">Profile and contact</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Your full name and city are public on tutor profiles. Phone and alternate email are always
          private.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <FormField label="Full name" htmlFor="settings-name" error={errors.full_name?.message} required>
            <Input
              id="settings-name"
              autoComplete="name"
              aria-invalid={Boolean(errors.full_name)}
              {...register('full_name')}
            />
          </FormField>
          <FormField label="Timezone" htmlFor="settings-timezone" error={errors.timezone?.message} required>
            <Select id="settings-timezone" {...register('timezone')}>
              {timezoneOptions.some((option) => option.value === profile.timezone) ? null : (
                <option value={profile.timezone}>{profile.timezone}</option>
              )}
              {timezoneOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="City" htmlFor="settings-city" error={errors.city?.message} optional>
            <Input id="settings-city" autoComplete="address-level2" {...register('city')} />
          </FormField>
          <FormField label="Area or neighbourhood" htmlFor="settings-area" error={errors.area?.message} optional>
            <Input id="settings-area" autoComplete="address-level3" {...register('area')} />
          </FormField>
          <FormField
            label="Private phone"
            htmlFor="settings-phone"
            error={errors.phone?.message}
            hint="Never shown on a public profile."
            optional
          >
            <Input id="settings-phone" type="tel" autoComplete="tel" {...register('phone')} />
          </FormField>
          <FormField
            label="Alternate email"
            htmlFor="settings-alt-email"
            error={errors.alternate_email?.message}
            hint="Never shown on a public profile."
            optional
          >
            <Input id="settings-alt-email" type="email" autoComplete="email" {...register('alternate_email')} />
          </FormField>
        </div>
        <div className="mt-5 flex justify-end border-t border-border/70 pt-5">
          <Button type="submit" variant="default" disabled={isSubmitting || !isSupabaseConfigured}>
            {isSubmitting ? (
              <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Save aria-hidden="true" />
            )}
            Save details
          </Button>
        </div>
      </form>

      <form
        onSubmit={handlePasswordSubmit(onChangePassword)}
        className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7"
        noValidate
      >
        <h2 className="flex items-center gap-1.5 font-display text-xl font-extrabold text-brand-ink">
          <KeyRound className="size-4 text-brand-violet" aria-hidden="true" />
          Password
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Changing your password signs out other sessions the next time each one refreshes. Use at
          least 8 characters with a letter and a number.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <FormField
            label="New password"
            htmlFor="settings-password"
            error={passwordErrors.password?.message}
            required
          >
            <Input
              id="settings-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(passwordErrors.password)}
              {...registerPassword('password')}
            />
          </FormField>
          <FormField
            label="Confirm new password"
            htmlFor="settings-confirm-password"
            error={passwordErrors.confirmPassword?.message}
            required
          >
            <Input
              id="settings-confirm-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(passwordErrors.confirmPassword)}
              {...registerPassword('confirmPassword')}
            />
          </FormField>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-5">
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="size-3.5 text-green-600" aria-hidden="true" />
            Passwords are hashed by Supabase Auth and never stored by TutorConnect.
          </p>
          <Button type="submit" variant="outline" disabled={savingPassword || !isSupabaseConfigured}>
            {savingPassword ? (
              <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <KeyRound aria-hidden="true" />
            )}
            Update password
          </Button>
        </div>
      </form>
    </div>
  )
}

export default SettingsPage
