import { useQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { Pagination } from '@/components/common/pagination'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDateTime, toMessage } from '@/lib/supabase/data'
import { fetchAdminAudit } from '@/services/admin'

const pageSize = 25

export function AdminAuditPage() {
  const [page, setPage] = useState(1)

  useDocumentMeta({
    title: 'Audit trail',
    description: 'An append-only record of administrative decisions in TutorConnect.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['admin-audit', page],
    queryFn: () => fetchAdminAudit({ page, pageSize }),
    enabled: isSupabaseConfigured,
  })

  const rows = query.data?.rows ?? []

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration"
        title="Audit trail"
        description="An append-only record of verification, account, moderation, and settings decisions. Administrators cannot edit or delete audit entries."
        actions={
          <Button asChild variant="outline">
            <Link to="/admin">Back to overview</Link>
          </Button>
        }
      />

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={ScrollText}
          title="The audit trail needs the live database"
          description="There are no fabricated audit entries. Link Supabase and sign in as an administrator."
        />
      ) : query.isLoading ? (
        <SkeletonCards count={3} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'The audit trail could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No audit entries yet"
          description="Administrative decisions appear here as soon as they are made."
        />
      ) : (
        <>
          <ol className="space-y-2">
            {rows.map((entry) => (
              <li
                key={entry.id}
                className="rounded-2xl border border-border/80 bg-white p-4 shadow-soft"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-sm font-bold text-brand-ink">{entry.action}</p>
                      {entry.target_type ? (
                        <Badge variant="outline">{entry.target_type}</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {entry.actor_name ?? 'System'} · {formatDateTime(entry.created_at)}
                    </p>
                    {entry.target_id ? (
                      <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                        Target: {entry.target_id}
                      </p>
                    ) : null}
                  </div>
                  {Object.keys(entry.metadata ?? {}).length > 0 ? (
                    <pre className="max-w-full overflow-auto rounded-lg bg-brand-paper/70 p-2 text-[10px] text-brand-ink/75 sm:max-w-sm">
                      {JSON.stringify(entry.metadata, null, 2)}
                    </pre>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={query.data?.total ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  )
}

export default AdminAuditPage
