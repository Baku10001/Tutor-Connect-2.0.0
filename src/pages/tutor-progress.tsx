import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpenCheck, Loader2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { FormField } from '@/components/common/form-field'
import { PageHeading } from '@/components/common/page-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDate, toMessage } from '@/lib/supabase/data'
import { useAuth } from '@/providers/auth-provider'
import { fetchTutorStudents } from '@/services/bookings'
import {
  createProgressRecord,
  deleteProgressRecord,
  fetchProgressRecords,
} from '@/services/learning'
import { fetchTutorWorkspace } from '@/services/marketplace'
import type { ProgressRecord } from '@/types/learning'

function assessmentSummary(record: ProgressRecord) {
  const value = record.assessment_results
  if (!value) return null
  if (typeof value.summary === 'string' && value.summary.trim()) return value.summary
  const entries = Object.entries(value).filter(([, item]) => typeof item === 'string')
  if (entries.length === 0) return null
  return entries.map(([key, item]) => `${key}: ${String(item)}`).join('\n')
}

const emptyForm = {
  studentId: '',
  subjectId: '',
  recordedOn: new Date().toISOString().slice(0, 10),
  topicsCovered: '',
  lessonSummary: '',
  strengths: '',
  areasForImprovement: '',
  homework: '',
  assessmentSummary: '',
  tutorComments: '',
}

export function TutorProgressPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [form, setForm] = useState(emptyForm)

  useDocumentMeta({
    title: 'Progress records',
    description: 'Record topics, strengths, and next steps after each real tutoring session.',
    noIndex: true,
  })

  const recordsQuery = useQuery({
    queryKey: ['tutor-progress', user?.id],
    queryFn: () => fetchProgressRecords({ tutorId: user!.id }),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const studentsQuery = useQuery({
    queryKey: ['tutor-students', user?.id],
    queryFn: () => fetchTutorStudents(user!.id),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const workspaceQuery = useQuery({
    queryKey: ['tutor-workspace', user?.id],
    queryFn: () => fetchTutorWorkspace(user!.id),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Sign in first.')
      if (!form.studentId) throw new Error('Choose a student.')
      if (!form.topicsCovered.trim() && !form.lessonSummary.trim()) {
        throw new Error('Record at least the topics covered or a lesson summary.')
      }
      await createProgressRecord({
        tutorId: user.id,
        studentId: form.studentId,
        bookingId: null,
        subjectId: form.subjectId || null,
        recordedOn: form.recordedOn,
        topicsCovered: form.topicsCovered.trim() || null,
        lessonSummary: form.lessonSummary.trim() || null,
        strengths: form.strengths.trim() || null,
        areasForImprovement: form.areasForImprovement.trim() || null,
        homework: form.homework.trim() || null,
        assessmentSummary: form.assessmentSummary.trim() || null,
        tutorComments: form.tutorComments.trim() || null,
      })
    },
    onSuccess: () => {
      toast.success('Progress record saved for the student.')
      setForm({ ...emptyForm, studentId: form.studentId, subjectId: form.subjectId })
      void queryClient.invalidateQueries({ queryKey: ['tutor-progress'] })
      void queryClient.invalidateQueries({ queryKey: ['student-progress'] })
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onError: (error) => toast.error(toMessage(error, 'Could not save the progress record.')),
  })

  async function removeRecord(recordId: string) {
    try {
      await deleteProgressRecord(recordId)
      toast.success('Progress record deleted.')
      void queryClient.invalidateQueries({ queryKey: ['tutor-progress'] })
      void queryClient.invalidateQueries({ queryKey: ['student-progress'] })
    } catch (error) {
      toast.error(toMessage(error, 'Could not delete the progress record.'))
    }
  }

  const records = recordsQuery.data ?? []

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Tutor workspace"
        title="Progress records"
        description="A private record for you and the student. Write only what genuinely happened in the lesson."
      />

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={BookOpenCheck}
          title="Progress records need the backend"
          description="Records are stored against real students and lessons with participant-only access. Link the Supabase project to use them."
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_23rem] xl:items-start">
          <div className="space-y-4">
            {recordsQuery.isLoading ? (
              <SkeletonCards count={3} />
            ) : recordsQuery.isError ? (
              <ErrorPanel
                message={toMessage(recordsQuery.error, 'Progress records could not be loaded.')}
                onRetry={() => void recordsQuery.refetch()}
                retrying={recordsQuery.isFetching}
              />
            ) : records.length === 0 ? (
              <EmptyState
                icon={BookOpenCheck}
                title="No progress records yet"
                description="Use the form to record the first lesson for a student with an accepted booking."
              />
            ) : (
              <ul className="space-y-3">
                {records.map((record) => {
                  const assessment = assessmentSummary(record)
                  return (
                    <li
                      key={record.id}
                      className="rounded-[1.75rem] border border-border/80 bg-white p-4 shadow-soft sm:p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-bold tracking-[0.14em] text-brand-violet uppercase">
                            {formatDate(record.recorded_on)}
                          </p>
                          <h2 className="mt-1 font-display text-base font-extrabold text-brand-ink">
                            {record.student?.full_name ?? 'Student'}
                          </h2>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            {record.subjects?.name ? (
                              <Badge variant="secondary">{record.subjects.name}</Badge>
                            ) : null}
                            <span className="text-[11px] text-muted-foreground">
                              {record.topics_covered ?? record.lesson_summary ?? 'Lesson record'}
                            </span>
                          </div>
                        </div>
                        <ConfirmDialog
                          trigger={
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-red-50 hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                              Delete
                            </Button>
                          }
                          title="Delete this progress record?"
                          description="The student loses access to this record immediately. This cannot be undone."
                          confirmLabel="Delete record"
                          destructive
                          onConfirm={() => removeRecord(record.id)}
                        />
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {[
                          ['Topics covered', record.topics_covered],
                          ['Lesson summary', record.lesson_summary],
                          ['Strengths', record.strengths],
                          ['Areas to improve', record.areas_for_improvement],
                          ['Homework', record.homework],
                          ['Assessment results', assessment],
                          ['Tutor comments', record.tutor_comments],
                        ]
                          .filter(([, value]) => Boolean(value))
                          .map(([label, value]) => (
                            <div key={label} className="rounded-xl bg-brand-paper/60 p-3">
                              <p className="text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                                {label}
                              </p>
                              <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-brand-ink/80">
                                {value}
                              </p>
                            </div>
                          ))}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              createMutation.mutate()
            }}
            className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft xl:sticky xl:top-24"
            noValidate
          >
            <h2 className="flex items-center gap-1.5 font-display text-lg font-extrabold text-brand-ink">
              <Plus className="size-4 text-brand-violet" aria-hidden="true" />
              New record
            </h2>
            <div className="mt-4 space-y-3">
              <FormField label="Student" htmlFor="progress-student" required>
                <Select
                  id="progress-student"
                  value={form.studentId}
                  onChange={(event) => setForm({ ...form, studentId: event.target.value })}
                >
                  <option value="">Choose a student</option>
                  {(studentsQuery.data ?? []).map((student) => (
                    <option key={student.student_id} value={student.student_id}>
                      {student.full_name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Subject" htmlFor="progress-subject" optional>
                  <Select
                    id="progress-subject"
                    value={form.subjectId}
                    onChange={(event) => setForm({ ...form, subjectId: event.target.value })}
                  >
                    <option value="">No subject</option>
                    {(workspaceQuery.data?.subjects ?? []).map((subject) => (
                      <option key={subject.subject_id} value={subject.subject_id}>
                        {subject.name}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Lesson date" htmlFor="progress-date" required>
                  <Input
                    id="progress-date"
                    type="date"
                    value={form.recordedOn}
                    onChange={(event) => setForm({ ...form, recordedOn: event.target.value })}
                  />
                </FormField>
              </div>
              <FormField label="Topics covered" htmlFor="progress-topics" required>
                <Input
                  id="progress-topics"
                  value={form.topicsCovered}
                  onChange={(event) => setForm({ ...form, topicsCovered: event.target.value })}
                  placeholder="Quadratic equations, factorising"
                />
              </FormField>
              <FormField label="Lesson summary" htmlFor="progress-summary" optional>
                <Textarea
                  id="progress-summary"
                  rows={2}
                  value={form.lessonSummary}
                  onChange={(event) => setForm({ ...form, lessonSummary: event.target.value })}
                />
              </FormField>
              <FormField label="Strengths" htmlFor="progress-strengths" optional>
                <Textarea
                  id="progress-strengths"
                  rows={2}
                  value={form.strengths}
                  onChange={(event) => setForm({ ...form, strengths: event.target.value })}
                />
              </FormField>
              <FormField label="Areas to improve" htmlFor="progress-areas" optional>
                <Textarea
                  id="progress-areas"
                  rows={2}
                  value={form.areasForImprovement}
                  onChange={(event) => setForm({ ...form, areasForImprovement: event.target.value })}
                />
              </FormField>
              <FormField label="Homework" htmlFor="progress-homework" optional>
                <Textarea
                  id="progress-homework"
                  rows={2}
                  value={form.homework}
                  onChange={(event) => setForm({ ...form, homework: event.target.value })}
                />
              </FormField>
              <FormField label="Assessment results" htmlFor="progress-assessment" optional>
                <Textarea
                  id="progress-assessment"
                  rows={2}
                  value={form.assessmentSummary}
                  onChange={(event) =>
                    setForm({ ...form, assessmentSummary: event.target.value })
                  }
                  placeholder="Unit 1 quiz: 18/20"
                />
              </FormField>
              <FormField label="Tutor comments" htmlFor="progress-comments" optional>
                <Textarea
                  id="progress-comments"
                  rows={2}
                  value={form.tutorComments}
                  onChange={(event) => setForm({ ...form, tutorComments: event.target.value })}
                />
              </FormField>
            </div>
            <Button
              type="submit"
              variant="gradient"
              className="mt-4 w-full"
              disabled={createMutation.isPending || (studentsQuery.data ?? []).length === 0}
            >
              {createMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Plus aria-hidden="true" />
              )}
              Save record
            </Button>
            {(studentsQuery.data ?? []).length === 0 ? (
              <p className="mt-2 text-[10px] text-amber-800">
                You need a student with an accepted booking before recording progress.
              </p>
            ) : null}
          </form>
        </div>
      )}
    </div>
  )
}

export default TutorProgressPage
