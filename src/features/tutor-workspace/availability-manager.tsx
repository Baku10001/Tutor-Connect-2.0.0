import { zodResolver } from '@hookform/resolvers/zod'
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz'
import { CalendarOff, CalendarPlus, Loader2, Trash2 } from 'lucide-react'
import { useEffect } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState } from '@/components/common/empty-state'
import { FormField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { toMessage } from '@/lib/supabase/data'
import {
  availabilitySchema,
  unavailabilitySchema,
  type AvailabilityValues,
} from '@/lib/validation/tutor'
import {
  addAvailabilitySlot,
  addUnavailability,
  deleteAvailabilitySlot,
  deleteUnavailability,
} from '@/services/marketplace'
import { dayLabels, teachingModeLabels, type TutorWorkspace } from '@/types/marketplace'
import type { z } from 'zod'

type UnavailabilityValues = z.infer<typeof unavailabilitySchema>

type AvailabilityManagerProps = {
  workspace: TutorWorkspace
  onSaved: () => void
  showHeading?: boolean
}

export function AvailabilityManager({ workspace, onSaved, showHeading = false }: AvailabilityManagerProps) {
  const modes = workspace.modes
  const defaultModeId =
    modes.find((mode) => mode.is_enabled)?.id ?? modes[0]?.id ?? ''

  const availabilityForm = useForm<AvailabilityValues>({
    resolver: zodResolver(availabilitySchema) as Resolver<AvailabilityValues>,
    defaultValues: {
      teaching_mode_id: defaultModeId,
      day_of_week: 1,
      start_time: '09:00',
      end_time: '12:00',
    },
  })

  const selectedModeId = availabilityForm.watch('teaching_mode_id')

  useEffect(() => {
    if (!defaultModeId) return
    if (!selectedModeId || !modes.some((mode) => mode.id === selectedModeId)) {
      availabilityForm.setValue('teaching_mode_id', defaultModeId, {
        shouldValidate: true,
        shouldDirty: false,
      })
    }
  }, [availabilityForm, defaultModeId, modes, selectedModeId])

  const unavailabilityForm = useForm<UnavailabilityValues>({
    resolver: zodResolver(unavailabilitySchema) as Resolver<UnavailabilityValues>,
    defaultValues: {
      teaching_mode_id: '',
      starts_at: '',
      ends_at: '',
      reason: '',
    },
  })

  async function addSlot(values: AvailabilityValues) {
    try {
      await addAvailabilitySlot(workspace.tutor.user_id, {
        teaching_mode_id: values.teaching_mode_id,
        day_of_week: values.day_of_week,
        start_time: values.start_time,
        end_time: values.end_time,
        timezone: workspace.base.timezone,
      })
      toast.success('Weekly availability added.')
      availabilityForm.reset({
        teaching_mode_id: values.teaching_mode_id,
        day_of_week: values.day_of_week,
        start_time: '09:00',
        end_time: '12:00',
      })
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not add the availability slot.'))
    }
  }

  async function addBlock(values: UnavailabilityValues) {
    try {
      const startsAt = fromZonedTime(values.starts_at, workspace.base.timezone)
      const endsAt = fromZonedTime(values.ends_at, workspace.base.timezone)
      if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
        toast.error('Choose valid start and end times.')
        return
      }
      await addUnavailability(workspace.tutor.user_id, {
        teaching_mode_id: values.teaching_mode_id || null,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        reason: values.reason || null,
      })
      toast.success('Time blocked.')
      unavailabilityForm.reset({
        teaching_mode_id: '',
        starts_at: '',
        ends_at: '',
        reason: '',
      })
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not block that time.'))
    }
  }

  async function removeSlot(id: string) {
    try {
      await deleteAvailabilitySlot(workspace.tutor.user_id, id)
      toast.success('Weekly slot removed.')
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not remove the slot.'))
    }
  }

  async function removeBlock(id: string) {
    try {
      await deleteUnavailability(workspace.tutor.user_id, id)
      toast.success('Blocked time removed.')
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not remove the blocked time.'))
    }
  }

  const modeName = (id: string | null) => {
    const mode = modes.find((item) => item.id === id)
    return mode ? teachingModeLabels[mode.mode] : 'Any mode'
  }

  return (
    <div className="space-y-5">
      {showHeading ? (
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-brand-ink sm:text-3xl">
            Availability
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Set the recurring weekly windows when students can request a session, then block
            holidays or one-off commitments. The booking flow checks both lists.
          </p>
        </div>
      ) : null}

      <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-brand-violet">
            <CalendarPlus className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold text-brand-ink">
              Recurring weekly availability
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Times use your profile timezone: {workspace.base.timezone}.
            </p>
          </div>
        </div>

        {modes.length === 0 ? (
          <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
            Save at least one teaching service before adding availability.
          </p>
        ) : (
          <form
            onSubmit={availabilityForm.handleSubmit(addSlot)}
            className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
            noValidate
          >
            <FormField
              label="Service"
              htmlFor="availability-mode"
              error={availabilityForm.formState.errors.teaching_mode_id?.message}
              className="lg:col-span-2"
            >
              <Select id="availability-mode" {...availabilityForm.register('teaching_mode_id')}>
                {modes.map((mode) => (
                  <option key={mode.id} value={mode.id}>
                    {teachingModeLabels[mode.mode]}
                    {mode.is_enabled ? '' : ' (paused)'}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Day" htmlFor="availability-day">
              <Select
                id="availability-day"
                {...availabilityForm.register('day_of_week', { valueAsNumber: true })}
              >
                {dayLabels.map((day, index) => (
                  <option key={day} value={index}>
                    {day}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField
              label="From"
              htmlFor="availability-start"
              error={availabilityForm.formState.errors.start_time?.message}
            >
              <Input id="availability-start" type="time" {...availabilityForm.register('start_time')} />
            </FormField>
            <FormField
              label="To"
              htmlFor="availability-end"
              error={availabilityForm.formState.errors.end_time?.message}
            >
              <Input id="availability-end" type="time" {...availabilityForm.register('end_time')} />
            </FormField>
            <div className="sm:col-span-2 lg:col-span-5">
              <Button
                type="submit"
                variant="default"
                size="sm"
                disabled={availabilityForm.formState.isSubmitting}
              >
                {availabilityForm.formState.isSubmitting ? (
                  <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <CalendarPlus aria-hidden="true" />
                )}
                Add weekly slot
              </Button>
            </div>
          </form>
        )}

        <div className="mt-5">
          <h3 className="text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">
            Published slots
          </h3>
          {workspace.availability.length === 0 ? (
            <EmptyState
              icon={CalendarPlus}
              title="No weekly availability yet"
              description="Students cannot request a time until at least one recurring slot exists."
              className="mt-3"
            />
          ) : (
            <ul className="mt-3 space-y-2">
              {workspace.availability.map((slot) => (
                <li
                  key={slot.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-brand-paper/50 p-3"
                >
                  <span className="text-xs text-brand-ink">
                    <span className="font-semibold">{dayLabels[slot.day_of_week]}</span>
                    <span className="ml-2 text-muted-foreground">
                      {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)} ·{' '}
                      {modeName(slot.teaching_mode_id)}
                    </span>
                    {!slot.is_active ? (
                      <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                        inactive
                      </span>
                    ) : null}
                  </span>
                  <ConfirmDialog
                    trigger={
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-red-50 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Remove
                      </Button>
                    }
                    title="Remove this weekly slot?"
                    description="Existing bookings that already use this time are not affected. New requests will no longer see it."
                    confirmLabel="Remove slot"
                    destructive
                    onConfirm={() => removeSlot(slot.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <CalendarOff className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold text-brand-ink">
              Blocked dates and times
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Use your profile timezone. A block overrides recurring availability.
            </p>
          </div>
        </div>

        <form
          onSubmit={unavailabilityForm.handleSubmit(addBlock)}
          className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          noValidate
        >
          <FormField label="Applies to" htmlFor="block-mode">
            <Select id="block-mode" {...unavailabilityForm.register('teaching_mode_id')}>
              <option value="">Both services</option>
              {modes.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {teachingModeLabels[mode.mode]}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            label="Starts"
            htmlFor="block-start"
            error={unavailabilityForm.formState.errors.starts_at?.message}
          >
            <Input
              id="block-start"
              type="datetime-local"
              {...unavailabilityForm.register('starts_at')}
            />
          </FormField>
          <FormField
            label="Ends"
            htmlFor="block-end"
            error={unavailabilityForm.formState.errors.ends_at?.message}
          >
            <Input id="block-end" type="datetime-local" {...unavailabilityForm.register('ends_at')} />
          </FormField>
          <FormField
            label="Reason"
            htmlFor="block-reason"
            error={unavailabilityForm.formState.errors.reason?.message}
            optional
          >
            <Input id="block-reason" placeholder="Holiday, exam week…" {...unavailabilityForm.register('reason')} />
          </FormField>
          <div className="sm:col-span-2 lg:col-span-4">
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={unavailabilityForm.formState.isSubmitting}
            >
              {unavailabilityForm.formState.isSubmitting ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <CalendarOff aria-hidden="true" />
              )}
              Block this time
            </Button>
          </div>
        </form>

        {workspace.unavailability.length === 0 ? (
          <p className="mt-4 text-xs text-muted-foreground">No upcoming blocked periods.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {workspace.unavailability.map((block) => (
              <li
                key={block.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/70 bg-amber-50/50 p-3"
              >
                <span className="text-xs text-amber-950">
                  <span className="font-semibold">
                    {formatInTimeZone(new Date(block.starts_at), workspace.base.timezone, 'd MMM yyyy, h:mm a')}
                    {' – '}
                    {formatInTimeZone(new Date(block.ends_at), workspace.base.timezone, 'd MMM yyyy, h:mm a')}
                  </span>
                  <span className="ml-2 text-amber-900/70">
                    {modeName(block.teaching_mode_id)}
                    {block.reason ? ` · ${block.reason}` : ''}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-amber-900 hover:bg-amber-100"
                  onClick={() => void removeBlock(block.id)}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
