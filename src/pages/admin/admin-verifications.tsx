import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BadgeCheck, Check, FileSearch, Loader2, RotateCcw, Search, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { Avatar } from '@/components/common/avatar'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { Pagination } from '@/components/common/pagination'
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
import { fetchAdminVerifications, reviewTutorVerification } from '@/services/admin'
import type { AdminTutorVerification } from '@/types/admin'
import { AdminCredentialsDialog } from '@/pages/admin/admin-credentials-dialog'
import { AdminTutorProfileDialog } from '@/pages/admin/admin-tutor-profile-dialog'

const pageSize = 20

export function AdminVerificationsPage() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState('pending')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [page, setPage] = useState(1)
  const [target, setTarget] = useState<{
    tutor: AdminTutorVerification
    decision: 'approve' | 'reject' | 'reset'
  } | null>(null)
  const [credentialsTarget, setCredentialsTarget] = useState<AdminTutorVerification | null>(null)
  const [profileTarget, setProfileTarget] = useState<AdminTutorVerification | null>(null)
  const [reason, setReason] = useState('')

  useDocumentMeta({
    title: 'Tutor verification',
    description: 'Review tutor qualifications, certificates, and profile completeness before verification.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['admin-verifications', status, search, page],
    queryFn: () => fetchAdminVerifications({ status, search, page, pageSize }),
    enabled: isSupabaseConfigured,
  })

  const decisionMutation = useMutation({
    mutationFn: async () => {
      if (!target) throw new Error('Choose a tutor first.')
      if (target.decision !== 'approve' && !reason.trim()) {
        throw new Error('Add a clear reason for this decision.')
      }
      await reviewTutorVerification(target.tutor.tutor_id, target.decision, reason.trim() || undefined)
    },
    onSuccess: () => {
      toast.success(
        target?.decision === 'approve'
          ? 'Tutor verified and notified.'
          : target?.decision === 'reject'
            ? 'Verification rejected with a reason.'
            : 'Verification reset to draft.',
      )
      setTarget(null)
      setReason('')
      void queryClient.invalidateQueries({ queryKey: ['admin-verifications'] })
      void queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (error) => toast.error(toMessage(error, 'Could not update the verification decision.')),
  })

  const rows = query.data?.rows ?? []

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration"
        title="Tutor verification"
        description="Approve only tutors whose identity, qualifications, and profile are credible. Decisions are audited and the tutor is notified."
        actions={
          <Button asChild variant="outline">
            <Link to="/admin">Back to overview</Link>
          </Button>
        }
      />

      <form
        className="grid gap-3 rounded-2xl border border-border/70 bg-white p-4 shadow-soft sm:grid-cols-[10rem_minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault()
          setPage(1)
          setSearch(searchInput.trim())
        }}
      >
        <Select
          aria-label="Verification status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="draft">Draft</option>
          <option value="all">All statuses</option>
        </Select>
        <Input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search by name, headline, or city"
          aria-label="Search tutors"
        />
        <Button type="submit" variant="default">
          <Search aria-hidden="true" />
          Search
        </Button>
      </form>

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={BadgeCheck}
          title="Verification needs the live database"
          description="There is no sample queue. Link the Supabase project and sign in as a bootstrapped administrator."
        />
      ) : query.isLoading ? (
        <SkeletonCards count={3} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'The verification queue could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={BadgeCheck}
          title="No tutors in this queue"
          description="No tutor currently matches the selected status and search. Try another status."
        />
      ) : (
        <>
          <ul className="space-y-3">
            {rows.map((tutor) => (
              <li
                key={tutor.tutor_id}
                className="rounded-[1.75rem] border border-border/80 bg-white p-4 shadow-soft sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <Avatar src={tutor.avatar_url} name={tutor.full_name} size="lg" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-base font-extrabold text-brand-ink">
                          {tutor.full_name}
                        </h2>
                        <Badge
                          variant={
                            tutor.verification_status === 'verified'
                              ? 'success'
                              : tutor.verification_status === 'pending'
                                ? 'warning'
                                : tutor.verification_status === 'rejected'
                                  ? 'destructive'
                                  : 'secondary'
                          }
                        >
                          {tutor.verification_status}
                        </Badge>
                        {tutor.is_published ? <Badge variant="cyan">Published</Badge> : null}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {tutor.headline || 'No headline'}
                        {tutor.city ? ` · ${tutor.city}${tutor.area ? `, ${tutor.area}` : ''}` : ''}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                        <span>{tutor.experience_years} years experience</span>
                        <span>{tutor.profile_completion_pct}% profile complete</span>
                        <span>
                          {tutor.qualification_count} qualification
                          {tutor.qualification_count === 1 ? '' : 's'}
                        </span>
                        <span>
                          {tutor.verified_certificate_count} verified certificate
                          {tutor.verified_certificate_count === 1 ? '' : 's'}
                        </span>
                      </div>
                      {tutor.submitted_at ? (
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          Submitted {formatDate(tutor.submitted_at)}
                        </p>
                      ) : null}
                      {tutor.rejection_reason ? (
                        <p className="mt-2 rounded-lg bg-red-50 p-2 text-[11px] text-red-800">
                          Previous rejection: {tutor.rejection_reason}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setProfileTarget(tutor)}
                    >
                      View profile
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCredentialsTarget(tutor)}
                    >
                      <FileSearch aria-hidden="true" />
                      Credentials
                    </Button>
                    {tutor.verification_status !== 'verified' ? (
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => {
                          setTarget({ tutor, decision: 'approve' })
                          setReason('')
                        }}
                      >
                        <Check aria-hidden="true" />
                        Approve
                      </Button>
                    ) : null}
                    {tutor.verification_status !== 'rejected' ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setTarget({ tutor, decision: 'reject' })
                          setReason('')
                        }}
                      >
                        <X aria-hidden="true" />
                        Reject
                      </Button>
                    ) : null}
                    {tutor.verification_status === 'verified' ||
                    tutor.verification_status === 'rejected' ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setTarget({ tutor, decision: 'reset' })
                          setReason('')
                        }}
                      >
                        <RotateCcw aria-hidden="true" />
                        Reset
                      </Button>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={query.data?.total ?? 0}
            onPageChange={setPage}
          />
        </>
      )}

      <Dialog
        open={Boolean(target)}
        onOpenChange={(open) => {
          if (!open) {
            setTarget(null)
            setReason('')
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {target?.decision === 'approve'
                ? `Approve ${target.tutor.full_name}?`
                : target?.decision === 'reject'
                  ? `Reject ${target?.tutor.full_name}?`
                  : `Reset ${target?.tutor.full_name}?`}
            </DialogTitle>
            <DialogDescription>
              {target?.decision === 'approve'
                ? 'The tutor becomes verified and can publish a complete profile. The decision is recorded in the audit trail.'
                : target?.decision === 'reject'
                  ? 'The tutor sees your reason in their workspace and can correct the profile before resubmitting.'
                  : 'The verification status returns to draft. Use this only when the profile must be reviewed again.'}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={
              target?.decision === 'approve'
                ? 'Optional internal note'
                : 'Explain what must be corrected'
            }
            aria-label="Decision reason"
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={target?.decision === 'reject' ? 'destructive' : 'default'}
              disabled={decisionMutation.isPending}
              onClick={() => decisionMutation.mutate()}
            >
              {decisionMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : target?.decision === 'approve' ? (
                <Check aria-hidden="true" />
              ) : target?.decision === 'reject' ? (
                <X aria-hidden="true" />
              ) : (
                <RotateCcw aria-hidden="true" />
              )}
              Confirm decision
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminCredentialsDialog
        tutor={credentialsTarget}
        onOpenChange={(open) => {
          if (!open) setCredentialsTarget(null)
        }}
      />

      <AdminTutorProfileDialog
        tutor={profileTarget}
        onOpenChange={(open) => {
          if (!open) setProfileTarget(null)
        }}
      />
    </div>
  )
}

export default AdminVerificationsPage
