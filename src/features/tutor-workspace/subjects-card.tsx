import { BookOpen, Check, Loader2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState } from '@/components/common/empty-state'
import { FormField } from '@/components/common/form-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { toMessage } from '@/lib/supabase/data'
import { cn } from '@/lib/utils'
import {
  addTutorSubject,
  removeTutorSubject,
  saveSubjectLevels,
} from '@/services/marketplace'
import type {
  EducationLevelOption,
  SubjectOption,
  TutorWorkspace,
} from '@/types/marketplace'

type SubjectsCardProps = {
  workspace: TutorWorkspace
  subjects: SubjectOption[]
  levels: EducationLevelOption[]
  onSaved: () => void
}

export function SubjectsCard({ workspace, subjects, levels, onSaved }: SubjectsCardProps) {
  const [selectedSubject, setSelectedSubject] = useState('')
  const [adding, setAdding] = useState(false)
  const [pendingSubjectId, setPendingSubjectId] = useState<string | null>(null)

  const addedIds = new Set(workspace.subjects.map((subject) => subject.subject_id))
  const availableSubjects = subjects.filter((subject) => !addedIds.has(subject.id))

  async function handleAdd() {
    if (!selectedSubject) {
      toast.error('Choose a subject first.')
      return
    }
    setAdding(true)
    try {
      await addTutorSubject(workspace.tutor.user_id, selectedSubject)
      toast.success('Subject added. Now choose the levels you teach.')
      setSelectedSubject('')
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not add the subject.'))
    } finally {
      setAdding(false)
    }
  }

  async function toggleLevel(subjectId: string, levelId: string, currentLevelIds: string[]) {
    const next = currentLevelIds.includes(levelId)
      ? currentLevelIds.filter((id) => id !== levelId)
      : [...currentLevelIds, levelId]
    setPendingSubjectId(subjectId)
    try {
      await saveSubjectLevels(subjectId, next)
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not update the subject levels.'))
    } finally {
      setPendingSubjectId(null)
    }
  }

  async function handleRemove(subjectId: string) {
    try {
      await removeTutorSubject(workspace.tutor.user_id, subjectId)
      toast.success('Subject removed.')
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not remove the subject.'))
    }
  }

  return (
    <section
      aria-labelledby="subjects-heading"
      className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7"
    >
      <h2 id="subjects-heading" className="font-display text-xl font-extrabold text-brand-ink">
        Subjects and levels
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Add every subject you teach, then choose the education levels for each. A subject without
        levels can still be listed, but it will not appear in level-filtered searches.
      </p>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-end">
        <FormField label="Add a subject" htmlFor="subject-picker" className="flex-1">
          <Select
            id="subject-picker"
            value={selectedSubject}
            onChange={(event) => setSelectedSubject(event.target.value)}
            disabled={availableSubjects.length === 0}
          >
            <option value="">
              {availableSubjects.length === 0 ? 'All catalogue subjects added' : 'Choose a subject'}
            </option>
            {availableSubjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.category_name ? `${subject.name} · ${subject.category_name}` : subject.name}
              </option>
            ))}
          </Select>
        </FormField>
        <Button
          type="button"
          variant="default"
          onClick={() => void handleAdd()}
          disabled={adding || !selectedSubject}
          className="sm:mb-0"
        >
          {adding ? (
            <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Plus aria-hidden="true" />
          )}
          Add subject
        </Button>
      </div>

      {workspace.subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects yet"
          description="Add the subjects you can teach. The directory and booking flow both read from this list."
          className="mt-5"
        />
      ) : (
        <ul className="mt-5 space-y-3">
          {workspace.subjects.map((subject) => {
            const currentLevelIds = subject.levels.map((level) => level.id)
            return (
              <li key={subject.id} className="rounded-2xl border border-border/70 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 font-display text-sm font-bold text-brand-ink">
                      <BookOpen className="size-4 text-brand-violet" aria-hidden="true" />
                      {subject.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {subject.levels.length > 0
                        ? `${subject.levels.length} level${subject.levels.length === 1 ? '' : 's'} selected`
                        : 'Choose at least one level below'}
                    </p>
                  </div>
                  <ConfirmDialog
                    trigger={
                      <Button type="button" variant="ghost" size="sm" className="text-destructive hover:bg-red-50 hover:text-destructive">
                        <Trash2 aria-hidden="true" />
                        Remove
                      </Button>
                    }
                    title={`Remove ${subject.name}?`}
                    description="Removing this subject also removes its level selections. Existing bookings keep the subject name they were created with."
                    confirmLabel="Remove subject"
                    destructive
                    onConfirm={() => handleRemove(subject.id)}
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={`Levels for ${subject.name}`}>
                  {levels.map((level) => {
                    const active = currentLevelIds.includes(level.id)
                    const pending = pendingSubjectId === subject.id
                    return (
                      <button
                        key={level.id}
                        type="button"
                        onClick={() => void toggleLevel(subject.id, level.id, currentLevelIds)}
                        disabled={pending}
                        aria-pressed={active}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none disabled:opacity-60',
                          active
                            ? 'border-brand-violet/30 bg-brand-lavender-soft text-brand-violet'
                            : 'border-border bg-white text-muted-foreground hover:border-brand-lavender hover:text-brand-ink',
                        )}
                      >
                        {active ? <Check className="size-3" aria-hidden="true" /> : null}
                        {level.name}
                      </button>
                    )
                  })}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {workspace.subjects.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {workspace.subjects.flatMap((subject) =>
            subject.levels.map((level) => (
              <Badge key={`${subject.id}-${level.id}`} variant="secondary" className="text-[10px]">
                {subject.name} · {level.name}
              </Badge>
            )),
          )}
        </div>
      ) : null}
    </section>
  )
}
