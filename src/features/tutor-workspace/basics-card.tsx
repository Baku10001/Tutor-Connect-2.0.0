import { zodResolver } from '@hookform/resolvers/zod'
import { Camera, Loader2, Save } from 'lucide-react'
import imageCompression from 'browser-image-compression'
import { useRef, useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { toast } from 'sonner'

import { Avatar } from '@/components/common/avatar'
import { FormField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { timezoneOptions } from '@/config/timezones'
import { toMessage } from '@/lib/supabase/data'
import {
  tutorBasicsSchema,
  type TutorBasicsValues,
} from '@/lib/validation/tutor'
import { useAuth } from '@/providers/auth-provider'
import {
  saveAvatarUrl,
  saveContact,
  updateProfileBasics,
  updateTutorProfile,
  uploadAvatar,
} from '@/services/marketplace'
import type { TutorWorkspace } from '@/types/marketplace'

type BasicsCardProps = {
  workspace: TutorWorkspace
  contact: { phone: string | null; alternate_email: string | null }
  onSaved: () => void
}

export function BasicsCard({ workspace, contact, onSaved }: BasicsCardProps) {
  const { refreshProfile } = useAuth()
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TutorBasicsValues>({
    resolver: zodResolver(tutorBasicsSchema) as Resolver<TutorBasicsValues>,
    defaultValues: {
      full_name: workspace.base.full_name,
      phone: contact.phone ?? '',
      alternate_email: contact.alternate_email ?? '',
      city: workspace.base.city ?? '',
      area: workspace.base.area ?? '',
      timezone: workspace.base.timezone,
      headline: workspace.tutor.headline ?? '',
      experience_years: workspace.tutor.experience_years,
      intro_video_url: workspace.tutor.intro_video_url ?? '',
      bio: workspace.tutor.bio ?? '',
      teaching_methodology: workspace.tutor.teaching_methodology ?? '',
    },
  })

  async function onSubmit(values: TutorBasicsValues) {
    try {
      await Promise.all([
        updateProfileBasics(workspace.tutor.user_id, {
          full_name: values.full_name,
          city: values.city,
          area: values.area,
          timezone: values.timezone,
        }),
        updateTutorProfile(workspace.tutor.user_id, {
          headline: values.headline || null,
          bio: values.bio || null,
          teaching_methodology: values.teaching_methodology || null,
          experience_years: values.experience_years,
          intro_video_url: values.intro_video_url || null,
        }),
        saveContact(workspace.tutor.user_id, {
          phone: values.phone || null,
          alternateEmail: values.alternate_email || null,
        }),
      ])
      await refreshProfile()
      toast.success('Profile details saved.')
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not save the profile details.'))
    }
  }

  async function handleAvatar(file: File | undefined) {
    if (!file) return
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
      const url = await uploadAvatar(workspace.tutor.user_id, renamed)
      await saveAvatarUrl(workspace.tutor.user_id, url)
      await refreshProfile()
      toast.success('Profile photo updated.')
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not update the profile photo.'))
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <section
      aria-labelledby="profile-basics-heading"
      className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="profile-basics-heading" className="font-display text-xl font-extrabold text-brand-ink">
            Profile and contact
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Your public profile shows your name, photo, location, and professional details. Phone
            numbers stay private and are used only for account support.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Avatar src={workspace.base.avatar_url} name={workspace.base.full_name} size="lg" />
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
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
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
        <FormField label="Full name" htmlFor="profile-full-name" error={errors.full_name?.message} required>
          <Input
            id="profile-full-name"
            autoComplete="name"
            aria-invalid={Boolean(errors.full_name)}
            {...register('full_name')}
          />
        </FormField>

        <FormField
          label="Professional headline"
          htmlFor="profile-headline"
          error={errors.headline?.message}
          hint="One line students see in the directory, e.g. “Physics tutor for A-Level and IB”."
        >
          <Input id="profile-headline" {...register('headline')} />
        </FormField>

        <FormField label="City" htmlFor="profile-city" error={errors.city?.message} optional>
          <Input id="profile-city" autoComplete="address-level2" {...register('city')} />
        </FormField>

        <FormField label="Area or neighbourhood" htmlFor="profile-area" error={errors.area?.message} optional>
          <Input id="profile-area" autoComplete="address-level3" {...register('area')} />
        </FormField>

        <FormField label="Timezone" htmlFor="profile-timezone" error={errors.timezone?.message} required>
          <Select id="profile-timezone" {...register('timezone')}>
            {timezoneOptions.some((option) => option.value === workspace.base.timezone) ? null : (
              <option value={workspace.base.timezone}>{workspace.base.timezone}</option>
            )}
            {timezoneOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          label="Years of teaching experience"
          htmlFor="profile-experience"
          error={errors.experience_years?.message}
          required
        >
          <Input
            id="profile-experience"
            type="number"
            min={0}
            max={60}
            inputMode="numeric"
            aria-invalid={Boolean(errors.experience_years)}
            {...register('experience_years', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Private phone"
          htmlFor="profile-phone"
          error={errors.phone?.message}
          hint="Never shown publicly. Used only if support needs to reach you."
          optional
        >
          <Input id="profile-phone" type="tel" autoComplete="tel" {...register('phone')} />
        </FormField>

        <FormField
          label="Alternate email"
          htmlFor="profile-alternate-email"
          error={errors.alternate_email?.message}
          hint="Never shown publicly."
          optional
        >
          <Input
            id="profile-alternate-email"
            type="email"
            autoComplete="email"
            {...register('alternate_email')}
          />
        </FormField>

        <FormField
          label="Introduction video URL"
          htmlFor="profile-video"
          error={errors.intro_video_url?.message}
          hint="Optional https link to a short introduction. No video is embedded automatically."
          optional
          className="sm:col-span-2"
        >
          <Input id="profile-video" type="url" placeholder="https://" {...register('intro_video_url')} />
        </FormField>

        <FormField label="Biography" htmlFor="profile-bio" error={errors.bio?.message} className="sm:col-span-2">
          <Textarea
            id="profile-bio"
            rows={5}
            placeholder="Your background, the students you work with, and how you help them progress."
            {...register('bio')}
          />
        </FormField>

        <FormField
          label="Teaching methodology"
          htmlFor="profile-methodology"
          error={errors.teaching_methodology?.message}
          hint="How you diagnose gaps, structure lessons, and check understanding."
          className="sm:col-span-2"
        >
          <Textarea id="profile-methodology" rows={4} {...register('teaching_methodology')} />
        </FormField>

        <div className="flex justify-end sm:col-span-2">
          <Button type="submit" variant="default" disabled={isSubmitting}>
            <Save aria-hidden="true" />
            {isSubmitting ? 'Saving…' : 'Save profile details'}
          </Button>
        </div>
      </form>
    </section>
  )
}
