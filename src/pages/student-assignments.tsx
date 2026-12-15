import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, ClipboardList, Loader2, Paperclip, Send } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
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
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDateTime, toMessage } from '@/lib/supabase/data'
import { useAuth } from '@/providers/auth-provider'
import {
  createSubmissionUrl,
  fetchStudentAssignments,
  submitAssignment,
  uploadSubmissionFile,
} from '@/services/learning'
import type { Assignment } from '@/types/learning'
import { submissionStatusLabels } from '@/types/learning'

const allowedSubmissionTypes = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'image/jpeg',
  'image/png',
]
const maxSubmissionBytes = 20 * 1024 * 1024

function fileName(path: string) {
  const stored = path.split('/').pop() ?? 'Attachment'
  // Storage paths prefix the original name with a UUID; show the friendly part.
  return stored.replace(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i,
    '',
  )
}

export function StudentAssignmentsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [target, setTarget] = useState<Assignment | null>(null)
  const [content, setContent] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  useDocumentMeta({
    title: 'Assignments',
    description: 'Assignments set by your tutors and the feedback they have returned.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['student-assignments'],
    queryFn: fetchStudentAssignments,
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!target || !user) throw new Error('Choose an assignment first.')
      if (!content.trim() && !file && !target.submission?.attachment_path) {
        throw new Error('Write your submission or attach a file before sending it.')
      }
      let attachmentPath = target.submission?.attachment_path ?? null
      if (file) attachmentPath = await uploadSubmissionFile(user.id, target.id, file)
      await submitAssignment(target.id, user.id, content, attachmentPath)
    },
    onSuccess: () => {
      toast.success('Assignment submitted. Your tutor will see it immediately.')
      setTarget(null)
      setContent('')
      setFile(null)
      setFileError(null)
      void queryClient.invalidateQueries({ queryKey: ['student-assignments'] })
    },
    onError: (error) => toast.error(toMessage(error, 'Could not submit the assignment.')),
  })

  function chooseFile(next: File | undefined) {
    setFileError(null)
    if (!next) {
      setFile(null)
      return
    }
    if (!allowedSubmissionTypes.includes(next.type)) {
      setFileError('Use a PDF, DOCX, TXT, JPEG, or PNG file.')
      setFile(null)
      return
    }
    if (next.size > maxSubmissionBytes) {
      setFileError('Submission files must be 20 MB or smaller.')
      setFile(null)
      return
    }
    setFile(next)
  }

  async function openAttachment(path: string) {
    try {
      const url = await createSubmissionUrl(path)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (error) {
      toast.error(toMessage(error, 'Could not open the submitted file.'))
    }
  }

  const assignments = query.data ?? []

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Student workspace"
        title="Assignments"
        description="Work set by your tutors, with the real due date, submission status, score, and feedback."
        actions={
          <Button asChild variant="outline">
            <Link to="/student/progress">View progress records</Link>
          </Button>
        }
      />

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={ClipboardList}
          title="Assignments need the backend"
          description="Assignments are created by your tutors in the live database. Link the Supabase project and sign in to see real work."
        />
      ) : query.isLoading ? (
        <SkeletonCards count={3} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'Assignments could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No assignments yet"
          description="When a tutor publishes an assignment for you, it appears here. Nothing is generated automatically."
          action={
            <Button asChild variant="outline">
              <Link to="/student/bookings">Open bookings</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {assignments.map((assignment) => {
            const submission = assignment.submission
            const canSubmit =
              assignment.status === 'published' &&
              (!submission || submission.status === 'returned')

            return (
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
                        {assignment.status === 'published'
                          ? 'Open'
                          : assignment.status === 'closed'
                            ? 'Closed'
                            : 'Not published'}
                      </Badge>
                      {assignment.subjects?.name ? (
                        <Badge variant="outline">{assignment.subjects.name}</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {assignment.tutor?.full_name ?? 'Your tutor'}
                      {assignment.due_at ? ` · due ${formatDateTime(assignment.due_at)}` : ''}
                    </p>
                    {assignment.description ? (
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        {assignment.description}
                      </p>
                    ) : null}
                    {assignment.instructions ? (
                      <div className="mt-3 rounded-xl bg-brand-paper/70 p-3 text-xs leading-relaxed text-brand-ink/80">
                        <p className="font-semibold text-brand-ink">Instructions</p>
                        <p className="mt-1 whitespace-pre-line">{assignment.instructions}</p>
                      </div>
                    ) : null}
                  </div>

                  <div className="shrink-0">
                    {!submission ? (
                      <Badge variant="warning">Not submitted</Badge>
                    ) : (
                      <Badge
                        variant={
                          submission.status === 'graded'
                            ? 'success'
                            : submission.status === 'returned'
                              ? 'warning'
                              : 'cyan'
                        }
                      >
                        {submissionStatusLabels[submission.status]}
                      </Badge>
                    )}
                  </div>
                </div>

                {submission ? (
                  <div className="mt-3 rounded-xl border border-border/70 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                        Your submission
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDateTime(submission.submitted_at)}
                        {submission.score !== null ? ` · Score ${submission.score}` : ''}
                      </p>
                    </div>
                    {submission.content ? (
                      <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-brand-ink/80">
                        {submission.content}
                      </p>
                    ) : null}
                    {submission.attachment_path ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-2 max-w-full"
                        onClick={() => void openAttachment(submission.attachment_path!)}
                      >
                        <Paperclip aria-hidden="true" />
                        <span className="min-w-0 truncate">
                          {fileName(submission.attachment_path)}
                        </span>
                      </Button>
                    ) : null}
                    {submission.feedback ? (
                      <div className="mt-2 rounded-lg bg-secondary/60 p-2.5">
                        <p className="text-[10px] font-bold text-brand-violet uppercase">
                          Tutor feedback
                        </p>
                        <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-brand-ink/80">
                          {submission.feedback}
                        </p>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={canSubmit ? 'default' : 'outline'}
                    disabled={!canSubmit}
                    onClick={() => {
                      setTarget(assignment)
                      setContent(submission?.content ?? '')
                      setFile(null)
                      setFileError(null)
                    }}
                  >
                    <Send aria-hidden="true" />
                    {submission?.status === 'returned'
                      ? 'Revise and resubmit'
                      : canSubmit
                        ? 'Submit work'
                        : submission
                          ? 'Submitted'
                          : 'Closed'}
                  </Button>
                  {assignment.status !== 'published' && !submission ? (
                    <span className="text-[11px] text-muted-foreground">
                      This assignment is not open for submission.
                    </span>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <Dialog
        open={Boolean(target)}
        onOpenChange={(open) => {
          if (!open) {
            setTarget(null)
            setContent('')
            setFile(null)
            setFileError(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit “{target?.title}”</DialogTitle>
            <DialogDescription>
              Write your work or attach a file. Your tutor sees the submission and can return it for
              revision.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={7}
            maxLength={10000}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Your answer, working, or a summary of the attached file…"
            aria-label="Assignment submission"
          />
          <p className="text-[10px] text-muted-foreground">{content.length} / 10,000 characters</p>
          <div>
            <label
              htmlFor="submission-file"
              className="text-xs font-semibold text-brand-ink"
            >
              Attachment (optional)
            </label>
            <Input
              id="submission-file"
              type="file"
              className="mt-1.5"
              accept={allowedSubmissionTypes.join(',')}
              onChange={(event) => chooseFile(event.target.files?.[0])}
            />
            {fileError ? (
              <p role="alert" className="mt-1 text-[11px] text-red-800">
                {fileError}
              </p>
            ) : (
              <p className="mt-1 text-[10px] break-words text-muted-foreground">
                PDF, DOCX, TXT, JPEG, or PNG · up to 20 MB
                {target?.submission?.attachment_path && !file
                  ? ` · keeping ${fileName(target.submission.attachment_path)}`
                  : ''}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={
                submitMutation.isPending ||
                (!content.trim() &&
                  !file &&
                  !target?.submission?.attachment_path)
              }
              onClick={() => submitMutation.mutate()}
            >
              {submitMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <CheckCircle2 aria-hidden="true" />
              )}
              Submit assignment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default StudentAssignmentsPage
