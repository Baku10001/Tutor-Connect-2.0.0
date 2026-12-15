import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, MonitorSmartphone, Save } from 'lucide-react'
import { useForm, type Resolver } from 'react-hook-form'
import { toast } from 'sonner'

import { FormField } from '@/components/common/form-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { toMessage } from '@/lib/supabase/data'
import {
  teachingModeSchema,
  type TeachingModeValues,
} from '@/lib/validation/tutor'
import { saveTeachingMode } from '@/services/marketplace'
import type { TeachingMode, TutorModeConfig, TutorWorkspace } from '@/types/marketplace'
import { teachingModeLabels } from '@/types/marketplace'

type TeachingModeCardProps = {
  workspace: TutorWorkspace
  mode: TeachingMode
  onSaved: () => void
}

const defaults: Omit<TutorModeConfig, 'id' | 'tutor_id' | 'mode' | 'is_enabled' | 'hourly_rate'> = {
  currency: 'NPR',
  default_duration_minutes: 60,
  min_duration_minutes: 30,
  max_duration_minutes: 120,
  duration_step_minutes: 30,
  online_description: null,
  max_students_per_session: 1,
  travel_available: false,
  student_visits: false,
  external_meeting_allowed: true,
  max_travel_km: null,
  travel_fee: 0,
  service_area_notes: null,
}

export function TeachingModeCard({ workspace, mode, onSaved }: TeachingModeCardProps) {
  const existing = workspace.modes.find((item) => item.mode === mode)
  const isOnline = mode === 'online'

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TeachingModeValues>({
    resolver: zodResolver(teachingModeSchema) as Resolver<TeachingModeValues>,
    defaultValues: {
      is_enabled: existing?.is_enabled ?? false,
      hourly_rate: existing?.hourly_rate ?? null,
      default_duration_minutes: existing?.default_duration_minutes ?? defaults.default_duration_minutes,
      min_duration_minutes: existing?.min_duration_minutes ?? defaults.min_duration_minutes,
      max_duration_minutes: existing?.max_duration_minutes ?? defaults.max_duration_minutes,
      duration_step_minutes: existing?.duration_step_minutes ?? defaults.duration_step_minutes,
      online_description: existing?.online_description ?? '',
      max_students_per_session: existing?.max_students_per_session ?? 1,
      travel_available: existing?.travel_available ?? defaults.travel_available,
      student_visits: existing?.student_visits ?? defaults.student_visits,
      external_meeting_allowed:
        existing?.external_meeting_allowed ?? defaults.external_meeting_allowed,
      max_travel_km: existing?.max_travel_km ?? null,
      travel_fee: existing?.travel_fee ?? 0,
      service_area_notes: existing?.service_area_notes ?? '',
    },
  })

  const enabled = watch('is_enabled')

  async function onSubmit(values: TeachingModeValues) {
    try {
      await saveTeachingMode(workspace.tutor.user_id, mode, {
        is_enabled: values.is_enabled,
        hourly_rate: values.hourly_rate,
        default_duration_minutes: values.default_duration_minutes,
        min_duration_minutes: values.min_duration_minutes,
        max_duration_minutes: values.max_duration_minutes,
        duration_step_minutes: values.duration_step_minutes,
        online_description: isOnline ? values.online_description || null : null,
        max_students_per_session: values.max_students_per_session,
        travel_available: isOnline ? false : values.travel_available,
        student_visits: isOnline ? false : values.student_visits,
        external_meeting_allowed: isOnline ? true : values.external_meeting_allowed,
        max_travel_km: isOnline ? null : values.max_travel_km,
        travel_fee: isOnline ? 0 : values.travel_fee,
        service_area_notes: isOnline ? null : values.service_area_notes || null,
      })
      toast.success(`${teachingModeLabels[mode]} service saved.`)
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not save the teaching service.'))
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-2xl border border-border/70 bg-brand-paper/50 p-4 sm:p-5"
      noValidate
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-brand-violet">
            <MonitorSmartphone className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-base font-extrabold text-brand-ink">
              {teachingModeLabels[mode]}
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Independent rate, duration, and availability.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {existing?.hourly_rate ? (
            <Badge variant={existing.is_enabled ? 'success' : 'secondary'}>
              {existing.is_enabled ? 'Offered' : 'Paused'}
            </Badge>
          ) : null}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-brand-ink">
            <input
              type="checkbox"
              className="size-4 accent-brand-violet"
              aria-label={`Enable ${teachingModeLabels[mode]} classes`}
              {...register('is_enabled')}
            />
            Enable
          </label>
        </div>
      </div>

      <fieldset className="mt-4 grid gap-3 sm:grid-cols-2" disabled={!enabled}>
        <FormField
          label={`${teachingModeLabels[mode]} hourly rate (NPR)`}
          htmlFor={`rate-${mode}`}
          error={errors.hourly_rate?.message}
          required
        >
          <Input
            id={`rate-${mode}`}
            type="number"
            min={1}
            step="0.01"
            inputMode="decimal"
            aria-invalid={Boolean(errors.hourly_rate)}
            {...register('hourly_rate', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Default duration (minutes)"
          htmlFor={`default-duration-${mode}`}
          error={errors.default_duration_minutes?.message}
          required
        >
          <Input
            id={`default-duration-${mode}`}
            type="number"
            min={30}
            max={240}
            step={15}
            inputMode="numeric"
            {...register('default_duration_minutes', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Minimum duration"
          htmlFor={`min-duration-${mode}`}
          error={errors.min_duration_minutes?.message}
          required
        >
          <Input
            id={`min-duration-${mode}`}
            type="number"
            min={30}
            max={240}
            step={15}
            inputMode="numeric"
            {...register('min_duration_minutes', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Maximum duration"
          htmlFor={`max-duration-${mode}`}
          error={errors.max_duration_minutes?.message}
          required
        >
          <Input
            id={`max-duration-${mode}`}
            type="number"
            min={30}
            max={240}
            step={15}
            inputMode="numeric"
            {...register('max_duration_minutes', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Duration step"
          htmlFor={`step-duration-${mode}`}
          error={errors.duration_step_minutes?.message}
          hint="How much each booking option increases, e.g. 30-minute steps."
          required
        >
          <Input
            id={`step-duration-${mode}`}
            type="number"
            min={15}
            max={120}
            step={15}
            inputMode="numeric"
            {...register('duration_step_minutes', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Maximum students per session"
          htmlFor={`max-students-${mode}`}
          error={errors.max_students_per_session?.message}
          required
        >
          <Input
            id={`max-students-${mode}`}
            type="number"
            min={1}
            max={20}
            inputMode="numeric"
            {...register('max_students_per_session', { valueAsNumber: true })}
          />
        </FormField>

        {isOnline ? (
          <FormField
            label="Online teaching description"
            htmlFor="online-description"
            error={errors.online_description?.message}
            hint="What students should prepare and how the live session runs."
            className="sm:col-span-2"
          >
            <Textarea id="online-description" rows={3} {...register('online_description')} />
          </FormField>
        ) : (
          <>
            <div className="sm:col-span-2">
              <p className="text-xs font-semibold text-brand-ink">In-person arrangements</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {[
                  { key: 'travel_available' as const, label: 'I travel to students' },
                  { key: 'student_visits' as const, label: 'Students visit me' },
                  { key: 'external_meeting_allowed' as const, label: 'External meeting agreed' },
                ].map((option) => (
                  <label
                    key={option.key}
                    className="flex items-center gap-2 rounded-xl border border-border bg-white p-3 text-xs font-medium text-brand-ink"
                  >
                    <input
                      type="checkbox"
                      className="size-4 accent-brand-violet"
                      {...register(option.key)}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </div>

            <FormField
              label="Maximum travel distance (km)"
              htmlFor="max-travel"
              error={errors.max_travel_km?.message}
              optional
            >
              <Input
                id="max-travel"
                type="number"
                min={1}
                step="0.5"
                inputMode="decimal"
                {...register('max_travel_km', { valueAsNumber: true })}
              />
            </FormField>

            <FormField
              label="Travel fee (NPR)"
              htmlFor="travel-fee"
              error={errors.travel_fee?.message}
              hint="Added to the agreed booking total when travel applies."
            >
              <Input
                id="travel-fee"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                {...register('travel_fee', { valueAsNumber: true })}
              />
            </FormField>

            <FormField
              label="Service area notes"
              htmlFor="service-notes"
              error={errors.service_area_notes?.message}
              className="sm:col-span-2"
            >
              <Textarea
                id="service-notes"
                rows={2}
                placeholder="e.g. I meet students at a public library or café; exact addresses are agreed privately."
                {...register('service_area_notes')}
              />
            </FormField>
          </>
        )}
      </fieldset>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          {enabled
            ? 'Only enabled services with a rate appear in the directory and booking flow.'
            : 'This service stays hidden until it is enabled and saved with a rate.'}
        </p>
        <Button type="submit" variant="default" size="sm" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Save aria-hidden="true" />
          )}
          Save {teachingModeLabels[mode].toLowerCase()}
        </Button>
      </div>
    </form>
  )
}
