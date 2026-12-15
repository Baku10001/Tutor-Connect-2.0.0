import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, MapPin, Plus, Trash2 } from 'lucide-react'
import { useForm, type Resolver } from 'react-hook-form'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { FormField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toMessage } from '@/lib/supabase/data'
import { serviceAreaSchema, type ServiceAreaValues } from '@/lib/validation/tutor'
import { addServiceArea, deleteServiceArea } from '@/services/marketplace'
import type { TutorWorkspace } from '@/types/marketplace'
import { TeachingModeCard } from '@/features/tutor-workspace/teaching-mode-card'

type ServicesCardProps = {
  workspace: TutorWorkspace
  onSaved: () => void
}

export function ServicesCard({ workspace, onSaved }: ServicesCardProps) {
  const inPersonMode = workspace.modes.find((mode) => mode.mode === 'in_person')
  const serviceAreas = workspace.serviceAreas.filter(
    (area) => area.teaching_mode_id === inPersonMode?.id,
  )

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ServiceAreaValues>({
    resolver: zodResolver(serviceAreaSchema) as Resolver<ServiceAreaValues>,
    defaultValues: { city: '', area: '', radius_km: null, travel_fee: 0 },
  })

  async function addArea(values: ServiceAreaValues) {
    if (!inPersonMode) {
      toast.error('Save and enable the in-person service first.')
      return
    }
    try {
      await addServiceArea(workspace.tutor.user_id, inPersonMode.id, {
        city: values.city,
        area: values.area || null,
        radius_km: values.radius_km,
        travel_fee: values.travel_fee,
      })
      toast.success('Service area added.')
      reset({ city: '', area: '', radius_km: null, travel_fee: 0 })
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not add the service area.'))
    }
  }

  async function removeArea(id: string) {
    try {
      await deleteServiceArea(workspace.tutor.user_id, id)
      toast.success('Service area removed.')
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not remove the service area.'))
    }
  }

  return (
    <section
      aria-labelledby="services-heading"
      className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7"
    >
      <h2 id="services-heading" className="font-display text-xl font-extrabold text-brand-ink">
        Teaching services and pricing
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Online and in-person classes are independent. Enable either, both, or neither — and set a
        different rate for each. Disabled services never show a price.
      </p>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <TeachingModeCard workspace={workspace} mode="online" onSaved={onSaved} />
        <TeachingModeCard workspace={workspace} mode="in_person" onSaved={onSaved} />
      </div>

      <div className="mt-6 rounded-2xl border border-border/70 bg-brand-paper/50 p-4 sm:p-5">
        <h3 className="flex items-center gap-1.5 font-display text-base font-extrabold text-brand-ink">
          <MapPin className="size-4 text-brand-cyan" aria-hidden="true" />
          In-person service areas
        </h3>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          Use city and neighbourhood only. Exact home addresses are never collected or published
          here. Students see approximate areas, not a private address.
        </p>

        {!inPersonMode ? (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
            Save the in-person service first. Service areas attach to that service.
          </p>
        ) : (
          <>
            {serviceAreas.length === 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">No service areas added yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {serviceAreas.map((area) => (
                  <li
                    key={area.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-white p-3"
                  >
                    <span className="text-xs text-brand-ink">
                      <span className="font-semibold">
                        {[area.area, area.city].filter(Boolean).join(', ')}
                      </span>
                      <span className="ml-2 text-muted-foreground">
                        {area.radius_km ? `${area.radius_km} km radius` : 'City-wide'}
                        {area.travel_fee > 0 ? ` · travel ${area.travel_fee} NPR` : ''}
                      </span>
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
                      title="Remove this service area?"
                      description="It will no longer appear on your public profile or in city filters."
                      confirmLabel="Remove area"
                      destructive
                      onConfirm={() => removeArea(area.id)}
                    />
                  </li>
                ))}
              </ul>
            )}

            <form
              onSubmit={handleSubmit(addArea)}
              className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
              noValidate
            >
              <FormField label="City" htmlFor="area-city" error={errors.city?.message} required>
                <Input id="area-city" placeholder="Kathmandu" {...register('city')} />
              </FormField>
              <FormField label="Area" htmlFor="area-neighbourhood" error={errors.area?.message} optional>
                <Input id="area-neighbourhood" placeholder="Lalitpur" {...register('area')} />
              </FormField>
              <FormField
                label="Radius (km)"
                htmlFor="area-radius"
                error={errors.radius_km?.message}
                optional
              >
                <Input
                  id="area-radius"
                  type="number"
                  min={1}
                  step="0.5"
                  inputMode="decimal"
                  {...register('radius_km', { valueAsNumber: true })}
                />
              </FormField>
              <FormField label="Travel fee (NPR)" htmlFor="area-travel-fee" error={errors.travel_fee?.message}>
                <Input
                  id="area-travel-fee"
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  {...register('travel_fee', { valueAsNumber: true })}
                />
              </FormField>
              <div className="sm:col-span-2 xl:col-span-4">
                <Button type="submit" variant="outline" size="sm" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                  ) : (
                    <Plus aria-hidden="true" />
                  )}
                  Add service area
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  )
}
