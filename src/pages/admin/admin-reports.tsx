import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Flag, Loader2, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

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
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/input'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDateTime, toMessage } from '@/lib/supabase/data'
import { fetchAdminReports, resolveReport } from '@/services/admin'
import type { ContentReport, ReportStatus } from '@/types/admin'
import { reportStatusLabels } from '@/types/admin'

const pageSize = 25

export function AdminReportsPage() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState('open')
  const [page, setPage] = useState(1)
  const [target, setTarget] = useState<ContentReport | null>(null)
  const [resolutionStatus, setResolutionStatus] = useState<Exclude<ReportStatus, 'open'>>('resolved')
  const [note, setNote] = useState('')

  useDocumentMeta({
    title: 'Content reports',
    description: 'Review safety and policy reports, record a resolution, and keep an audited trail.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['admin-reports', status, page],
    queryFn: () => fetchAdminReports({ status, page, pageSize }),
    enabled: isSupabaseConfigured,
  })

  const resolveMutation = useMutation({
    mutationFn: async () => {
      if (!target) throw new Error('Choose a report first.')
      if (resolutionStatus !== 'reviewing' && !note.trim()) {
        throw new Error('Record what was decided before resolving or dismissing the report.')
      }
      await resolveReport(target.id, resolutionStatus, note.trim() || undefined)
    },
    onSuccess: () => {
      toast.success('Report updated and the decision recorded.')
      setTarget(null)
      setNote('')
      void queryClient.invalidateQueries({ queryKey: ['admin-reports'] })
      void queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (error) => toast.error(toMessage(error, 'Could not update the report.')),
  })

  const rows = query.data?.rows ?? []

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration"
        title="Content reports"
        description="Reports submitted by real users about profiles, bookings, messages, or reviews. Record a clear outcome so the audit trail is useful."
        actions={
          <Button asChild variant="outline">
            <Link to="/admin">Back to overview</Link>
          </Button>
        }
      />

      <Select
        aria-label="Filter reports by status"
        value={status}
        onChange={(event) => {
          setStatus(event.target.value)
          setPage(1)
        }}
        className="max-w-56"
      >
        <option value="">All statuses</option>
        <option value="open">Open</option>
        <option value="reviewing">Reviewing</option>
        <option value="resolved">Resolved</option>
        <option value="dismissed">Dismissed</option>
      </Select>

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={Flag}
          title="Reports need the live database"
          description="Reports are created by signed-in users through a protected RPC. Link Supabase to review real reports."
        />
      ) : query.isLoading ? (
        <SkeletonCards count={3} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'Reports could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No reports in this view"
          description="There are no reports with the selected status. This is not a fixture count; it reflects the live database."
        />
      ) : (
        <>
          <ul className="space-y-3">
            {rows.map((report) => (
              <li
                key={report.id}
                className="rounded-[1.75rem] border border-border/80 bg-white p-4 shadow-soft sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-sm font-extrabold text-brand-ink">
                        {report.reason}
                      </p>
                      <Badge
                        variant={
                          report.status === 'open'
                            ? 'warning'
                            : report.status === 'reviewing'
                              ? 'cyan'
                              : report.status === 'resolved'
                                ? 'success'
                                : 'secondary'
                        }
                      >
                        {reportStatusLabels[report.status]}
                      </Badge>
                      <Badge variant="outline">{report.target_type}</Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Reported by {report.reporter_name} · {formatDateTime(report.created_at)}
                    </p>
                    {report.details ? (
                      <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                        {report.details}
                      </p>
                    ) : null}
                    <p className="mt-2 font-mono text-[10px] text-muted-foreground">
                      Target: {report.target_id}
                    </p>
                    {report.resolution_note ? (
                      <p className="mt-2 rounded-lg bg-brand-paper/70 p-2 text-[11px] text-brand-ink/80">
                        Resolution: {report.resolution_note}
                      </p>
                    ) : null}
                  </div>
                  {report.status === 'open' || report.status === 'reviewing' ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setTarget(report)
                        setResolutionStatus('resolved')
                        setNote(report.resolution_note ?? '')
                      }}
                    >
                      Record outcome
                    </Button>
                  ) : null}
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
            setNote('')
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record a report outcome</DialogTitle>
            <DialogDescription>
              The reporter and the audit trail see this decision. Do not include private information
              that the reporter should not receive.
            </DialogDescription>
          </DialogHeader>
          <Select
            aria-label="Resolution status"
            value={resolutionStatus}
            onChange={(event) =>
              setResolutionStatus(event.target.value as Exclude<ReportStatus, 'open'>)
            }
          >
            <option value="reviewing">Mark as reviewing</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </Select>
          <Textarea
            rows={4}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="What was checked and what action was taken?"
            aria-label="Resolution note"
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={resolveMutation.isPending}
              onClick={() => resolveMutation.mutate()}
            >
              {resolveMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <ShieldCheck aria-hidden="true" />
              )}
              Save outcome
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AdminReportsPage
