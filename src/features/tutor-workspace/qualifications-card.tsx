import { zodResolver } from '@hookform/resolvers/zod'
import { GraduationCap, Loader2, Pencil, Plus, Save, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { FormField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { toMessage } from '@/lib/supabase/data'
import {
  qualificationSchema,
  type QualificationValues,
} from '@/lib/validation/tutor'
import { deleteQualification, saveQualification } from '@/services/marketplace'
import type { TutorQualification, TutorWorkspace } from '@/types/marketplace'

type QualificationsCardProps = {
  workspace: TutorWorkspace
  onSaved: () => void
}

const emptyValues: QualificationValues = {
  institution: '',
  qualification: '',
  field_of_study: '',
  start_year: null,
  end_year: null,
  description: '',
}

export function QualificationsCard({ workspace, onSaved }: QualificationsCardProps) {
  const [editing, setEditing] = useState<TutorQualification | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<QualificationValues>({
    resolver: zodResolver(qualificationSchema) as Resolver<QualificationValues>,
    defaultValues: emptyValues,
  })

  function startEdit(qualification: TutorQualification) {
    setEditing(qualification)
    reset({
      institution: qualification.institution,
      qualification: qualification.qualification,
      field_of_study: qualification.field_of_study ?? '',
      start_year: qualification.start_year,
      end_year: qualification.end_year,
      description: qualification.description ?? '',
    })
  }

  function cancelEdit() {
    setEditing(null)
    reset(emptyValues)
  }

  async function onSubmit(values: QualificationValues) {
    try {
      await saveQualification(workspace.tutor.user_id, {
        id: editing?.id,
        institution: values.institution,
        qualification: values.qualification,
        field_of_study: values.field_of_study || null,
        start_year: values.start_year,
        end_year: values.end_year,
        description: values.description || null,
      })
      toast.success(editing ? 'Qualification updated.' : 'Qualification added.')
      cancelEdit()
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not save the qualification.'))
    }
  }

  async function removeQualification(id: string) {
    try {
      await deleteQualification(workspace.tutor.user_id, id)
      if (editing?.id === id) cancelEdit()
      toast.success('Qualification removed.')
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not remove the qualification.'))
    }
  }

  return (
    <section
      aria-labelledby="qualifications-heading"
      className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7"
    >
      <h2 id="qualifications-heading" className="font-display text-xl font-extrabold text-brand-ink">
        Qualifications
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Add degrees, diplomas, and teaching credentials. These appear on your public profile in the
        order you add them; certificate files stay private.
      </p>

      {workspace.qualificationRows.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {workspace.qualificationRows.map((qualification) => (
            <li
              key={qualification.id}
              className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-border/70 p-3.5"
            >
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-brand-ink">
                  {qualification.qualification}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {qualification.institution}
                  {qualification.field_of_study ? ` · ${qualification.field_of_study}` : ''}
                  {qualification.start_year || qualification.end_year
                    ? ` · ${qualification.start_year ?? ''}${qualification.end_year ? `–${qualification.end_year}` : ''}`
                    : ''}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => startEdit(qualification)}>
                  <Pencil className="size-3.5" aria-hidden="true" />
                  Edit
                </Button>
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
                  title="Remove this qualification?"
                  description="It will disappear from your public profile. This cannot be undone."
                  confirmLabel="Remove qualification"
                  destructive
                  onConfirm={() => removeQualification(qualification.id)}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
          No qualifications added yet.
        </p>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-5 grid gap-3 rounded-2xl border border-border/70 bg-brand-paper/50 p-4 sm:grid-cols-2"
        noValidate
      >
        <div className="flex items-center justify-between gap-2 sm:col-span-2">
          <p className="flex items-center gap-1.5 font-display text-sm font-bold text-brand-ink">
            <GraduationCap className="size-4 text-brand-violet" aria-hidden="true" />
            {editing ? 'Edit qualification' : 'Add a qualification'}
          </p>
          {editing ? (
            <Button type="button" variant="ghost" size="sm" onClick={cancelEdit}>
              <X className="size-3.5" aria-hidden="true" />
              Cancel edit
            </Button>
          ) : null}
        </div>

        <FormField
          label="Qualification"
          htmlFor="qualification-title"
          error={errors.qualification?.message}
          required
        >
          <Input
            id="qualification-title"
            placeholder="BSc Physics"
            {...register('qualification')}
          />
        </FormField>

        <FormField
          label="Institution"
          htmlFor="qualification-institution"
          error={errors.institution?.message}
          required
        >
          <Input
            id="qualification-institution"
            placeholder="Tribhuvan University"
            {...register('institution')}
          />
        </FormField>

        <FormField
          label="Field of study"
          htmlFor="qualification-field"
          error={errors.field_of_study?.message}
          optional
        >
          <Input id="qualification-field" placeholder="Physics" {...register('field_of_study')} />
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField label="Start year" htmlFor="qualification-start" error={errors.start_year?.message} optional>
            <Input
              id="qualification-start"
              type="number"
              min={1950}
              max={2100}
              inputMode="numeric"
              {...register('start_year', {
                setValueAs: (value) =>
                  value === '' || value === null || value === undefined ? null : Number(value),
              })}
            />
          </FormField>
          <FormField label="End year" htmlFor="qualification-end" error={errors.end_year?.message} optional>
            <Input
              id="qualification-end"
              type="number"
              min={1950}
              max={2100}
              inputMode="numeric"
              {...register('end_year', {
                setValueAs: (value) =>
                  value === '' || value === null || value === undefined ? null : Number(value),
              })}
            />
          </FormField>
        </div>

        <FormField
          label="Notes"
          htmlFor="qualification-notes"
          error={errors.description?.message}
          className="sm:col-span-2"
          optional
        >
          <Textarea
            id="qualification-notes"
            rows={2}
            placeholder="Relevant modules, distinctions, or teaching focus."
            {...register('description')}
          />
        </FormField>

        <div className="sm:col-span-2">
          <Button type="submit" variant="default" size="sm" disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : editing ? (
              <Save aria-hidden="true" />
            ) : (
              <Plus aria-hidden="true" />
            )}
            {editing ? 'Save changes' : 'Add qualification'}
          </Button>
        </div>
      </form>
    </section>
  )
}
