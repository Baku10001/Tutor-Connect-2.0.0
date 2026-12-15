import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  ClipboardList,
  FileText,
  Loader2,
  Plus,
  Send,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { FormField } from '@/components/common/form-field'
import { PageHeading } from '@/components/common/page-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDate, toMessage } from '@/lib/supabase/data'
import { useAuth } from '@/providers/auth-provider'
import { fetchTutorStudents } from '@/services/bookings'
import {
  createAssignment,
  createSubmissionUrl,
  deleteAssignment,
  fetchTutorAssignments,
  gradeSubmission,
  updateAssignment,
} from '@/services/learning'
import { fetchTutorWorkspace } from '@/services/marketplace'
import type { Assignment, AssignmentSubmission } from '@/types/learning'
import { submissionStatusLabels } from '@/types/learning'

export function TutorAssignmentsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [studentId, setStudentId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [instructions, setInstructions] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [publish, setPublish] = useState(true)
  const [grading, setGrading] = useState<{ assignment: Assignment; submission: AssignmentSubmission } | null>(null)
  const [score, setScore] = useState('')
  const [feedback, setFeedback] = useState('')
  const [gradeStatus, setGradeStatus] = useState<'graded' | 'returned'>('graded')

  useDocumentMeta({
    title: 'Assignments',
    description: 'Create, publish, and grade assignments for your TutorConnect students.',
    noIndex: true,
  })

  const assignmentsQuery = useQuery({
    queryKey: ['tutor-assignments', user?.id],
    queryFn: () => fetchTutorAssignments(user!.id),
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

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['tutor-assignments'] })
    void queryClient.invalidateQueries({ queryKey: ['student-assignments'] })
    void queryClient.invalidateQueries({ queryKey: ['notifications'] })
  }

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Sign in first.')
      if (!studentId) throw new Error('Choose a student.')
      if (!title.trim()) throw new Error('Add an assignment title.')
      await createAssignment({
        tutorId: user.id,
        studentId,
        bookingId: null,
        subjectId: subjectId || null,
        title: title.trim(),
        description: description.trim() || null,
        instructions: instructions.trim() || null,
        dueAt: dueAt ? new Date(dueAt).toISOString() : null,
        status: publish ? 'published' : 'draft',
      })
    },
    onSuccess: () => {
      toast.success(publish ? 'Assignment published to the student.' : 'Draft saved.')
      setTitle('')
      setDescription('')
      setInstructions('')
      setDueAt('')
      invalidate()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not create the assignment.')),
  })

  const gradeMutation = useMutation({
    mutationFn: async () => {
      if (!grading) throw new Error('Choose a submission first.')
      const parsed = score.trim() ? Number(score) : null
      if (parsed !== null && (!Number.isFinite(parsed) || parsed < 0)) {
        throw new Error('Enter a valid non-negative score.')
      }
      await gradeSubmission(grading.submission.id, {
        score: parsed,
        feedback: feedback.trim() || null,
        status: gradeStatus,
      })
    },
    onSuccess: () => {
      toast.success('Feedback saved and the student notified.')
      setGrading(null)
      setScore('')
      setFeedback('')
      invalidate()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not save the grade.')),
  })

  async function openSubmission(path: string) {
    try {
      const url = await createSubmissionUrl(path)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (error) {
      toast.error(toMessage(error, 'Could not open the submitted file.'))
    }
  }

  async function togglePublish(assignment: Assignment) {
    try {
      await updateAssignment(assignment.id, {
        status: assignment.status === 'published' ? 'closed' : 'published',
      })
      toast.success(assignment.status === 'published' ? 'Assignment closed.' : 'Assignment published.')
      invalidate()
    } catch (error) {
      toast.error(toMessage(error, 'Could not update the assignment.'))
    }
  }

  async function removeAssignment(id: string) {
    try {
      await deleteAssignment(id)
      toast.success('Assignment deleted.')
      invalidate()
    } catch (error) {
      toast.error(toMessage(error, 'Could not delete the assignment.'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Tutor workspace"
        title="Assignments"
        description="Set work for a real student, publish it to their workspace, and grade the submitted version with clear feedback."
      />

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={ClipboardList}
          title="Assignments need the backend"
          description="Assignments, submissions, and grades are stored in PostgreSQL with participant-only access. Link the Supabase project to use them."
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_23rem] xl:items-start">
          <div className="space-y-4">
            {assignmentsQuery.isLoading ? (
              <SkeletonCards count={3} />
            ) : assignmentsQuery.isError ? (
              <ErrorPanel
                message={toMessage(assignmentsQuery.error, 'Assignments could not be loaded.')}
                onRetry={() => void assignmentsQuery.refetch()}
                retrying={assignmentsQuery.isFetching}
              />
            ) : (assignmentsQuery.data ?? []).length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No assignments yet"
                description="Create the first assignment for a student who has an accepted booking. Nothing is generated automatically."
              />
            ) : (
              <ul className="space-y-3">
                {(assignmentsQuery.data ?? []).map((assignment) => (
                  <li
                    key={assignment.id}
                    className="rounded-[1.75rem] border border-border/80 bg-white p-4 shadow-soft sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-base font-extrabold text-brand-ink">
                            {assignment.title}
                          </h2>
                          <Badge
                            variant={
                              assignment.status === 'published'
                                ? 'success'
                                : assignment.status === 'closed'
                                  ? 'secondary'
                                  : 'warning'
                            }
                          >
                            {assignment.status}
                          </Badge>
                          {assignment.subjects?.name ? (
                            <Badge variant="outline">{assignment.subjects.name}</Badge>
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          For {assignment.student?.full_name ?? 'Student'}
                          {assignment.due_at ? ` · due ${formatDate(assignment.due_at)}` : ''}
                        </p>
                        {assignment.description ? (
                          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                            {assignment.description}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void togglePublish(assignment)}
                        >
                          {assignment.status === 'published' ? 'Close' : 'Publish'}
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
                            </Button>
                          }
                          title="Delete this assignment?"
                          description="The assignment and any submission are deleted. This cannot be undone."
                          confirmLabel="Delete"
                          destructive
                          onConfirm={() => removeAssignment(assignment.id)}
                        />
                      </div>
                    </div>

                    {assignment.instructions ? (
                      <div className="mt-3 rounded-xl bg-brand-paper/70 p-3 text-xs leading-relaxed text-brand-ink/75">
                        <p className="font-semibold text-brand-ink">Instructions</p>
                        <p className="mt-1 whitespace-pre-line">{assignment.instructions}</p>
                      </div>
                    ) : null}

                    <div className="mt-3 border-t border-border/70 pt-3">
                      <p className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                        Submission
                      </p>
                      {!assignment.submission ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                          The student has not submitted yet.
                        </p>
                      ) : (
                        <div className="mt-2 rounded-xl border border-border/70 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge variant={assignment.submission.status === 'graded' ? 'success' : 'cyan'}>
                              {submissionStatusLabels[assignment.submission.status]}
                            </Badge>
                            <p className="text-[11px] text-muted-foreground">
                              Submitted {formatDate(assignment.submission.submitted_at)}
                              {assignment.submission.score !== null
                                ? ` · Score ${assignment.submission.score}`
                                : ''}
                            </p>
                          </div>
                          {assignment.submission.content ? (
                            <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-brand-ink/80">
                              {assignment.submission.content}
                            </p>
                          ) : null}
                          {assignment.submission.attachment_path ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="mt-2 max-w-full"
                              onClick={() =>
                                void openSubmission(assignment.submission!.attachment_path!)
                              }
                            >
                              <FileText aria-hidden="true" />
                              <span className="min-w-0 truncate">
                                {assignment.submission.attachment_path
                                  .split('/')
                                  .pop()
                                  ?.replace(
                                    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i,
                                    '',
                                  ) ?? 'Submission file'}
                              </span>
                            </Button>
                          ) : null}
                          {assignment.submission.feedback ? (
                            <p className="mt-2 rounded-lg bg-secondary/60 p-2 text-[11px] text-brand-ink/75">
                              Feedback: {assignment.submission.feedback}
                            </p>
                          ) : null}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="mt-2"
                            onClick={() => {
                              setGrading({ assignment, submission: assignment.submission! })
                              setScore(assignment.submission?.score !== null && assignment.submission?.score !== undefined ? String(assignment.submission.score) : '')
                              setFeedback(assignment.submission?.feedback ?? '')
                              setGradeStatus(
                                assignment.submission?.status === 'returned' ? 'returned' : 'graded',
                              )
                            }}
                          >
                            <CheckCircle2 aria-hidden="true" />
                            Grade & feedback
                          </Button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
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
              New assignment
            </h2>
            <div className="mt-4 space-y-3">
              <FormField label="Student" htmlFor="assignment-student" required>
                <Select
                  id="assignment-student"
                  value={studentId}
                  onChange={(event) => setStudentId(event.target.value)}
                >
                  <option value="">Choose a student</option>
                  {(studentsQuery.data ?? []).map((student) => (
                    <option key={student.student_id} value={student.student_id}>
                      {student.full_name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Subject" htmlFor="assignment-subject" optional>
                <Select
                  id="assignment-subject"
                  value={subjectId}
                  onChange={(event) => setSubjectId(event.target.value)}
                >
                  <option value="">No subject</option>
                  {(workspaceQuery.data?.subjects ?? []).map((subject) => (
                    <option key={subject.subject_id} value={subject.subject_id}>
                      {subject.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Title" htmlFor="assignment-title" required>
                <Input
                  id="assignment-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Newton's laws practice set"
                />
              </FormField>
              <FormField label="Description" htmlFor="assignment-description" optional>
                <Textarea
                  id="assignment-description"
                  rows={2}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </FormField>
              <FormField label="Instructions" htmlFor="assignment-instructions" optional>
                <Textarea
                  id="assignment-instructions"
                  rows={3}
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                  placeholder="What to do, how to submit, and how it will be assessed."
                />
              </FormField>
              <FormField label="Due date" htmlFor="assignment-due" optional>
                <Input
                  id="assignment-due"
                  type="datetime-local"
                  value={dueAt}
                  onChange={(event) => setDueAt(event.target.value)}
                />
              </FormField>
              <label className="flex items-center gap-2 rounded-xl border border-border bg-brand-paper/60 p-3 text-xs font-medium text-brand-ink">
                <input
                  type="checkbox"
                  className="size-4 accent-brand-violet"
                  checked={publish}
                  onChange={(event) => setPublish(event.target.checked)}
                />
                Publish immediately
              </label>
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
                <Send aria-hidden="true" />
              )}
              {publish ? 'Publish assignment' : 'Save draft'}
            </Button>
            {(studentsQuery.data ?? []).length === 0 ? (
              <p className="mt-2 text-[10px] text-amber-800">
                You need a student with an accepted booking before assigning work.
              </p>
            ) : null}
          </form>
        </div>
      )}

      <Dialog
        open={Boolean(grading)}
        onOpenChange={(open) => !open && setGrading(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Grade “{grading?.assignment.title}”</DialogTitle>
            <DialogDescription>
              Feedback is visible to the student in their assignments page. Returning work lets them
              revise and resubmit.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Score" htmlFor="grade-score" optional>
              <Input
                id="grade-score"
                type="number"
                min={0}
                step="0.01"
                value={score}
                onChange={(event) => setScore(event.target.value)}
              />
            </FormField>
            <FormField label="Status" htmlFor="grade-status">
              <Select
                id="grade-status"
                value={gradeStatus}
                onChange={(event) => setGradeStatus(event.target.value as 'graded' | 'returned')}
              >
                <option value="graded">Graded</option>
                <option value="returned">Returned for revision</option>
              </Select>
            </FormField>
          </div>
          <FormField label="Feedback" htmlFor="grade-feedback" optional>
            <Textarea
              id="grade-feedback"
              rows={4}
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
            />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setGrading(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={gradeMutation.isPending}
              onClick={() => gradeMutation.mutate()}
            >
              {gradeMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <CheckCircle2 aria-hidden="true" />
              )}
              Save feedback
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default TutorAssignmentsPage
