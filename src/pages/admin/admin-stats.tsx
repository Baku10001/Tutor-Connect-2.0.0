import { useQuery } from '@tanstack/react-query'
import { BarChart3, Link as LinkIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, LoadingPanel } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { toMessage } from '@/lib/supabase/data'
import { fetchAdminStats } from '@/services/admin'

function percent(part: number, total: number) {
  if (!total) return '0%'
  return `${Math.round((part / total) * 100)}%`
}

export function AdminStatsPage() {
  useDocumentMeta({
    title: 'Platform statistics',
    description: 'Real aggregate counts for TutorConnect accounts, tutors, bookings, and reviews.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchAdminStats,
    enabled: isSupabaseConfigured,
  })

  if (!isSupabaseConfigured) {
    return (
      <div className="space-y-6">
        <PageHeading eyebrow="Administration" title="Platform statistics" />
        <EmptyState
          icon={BarChart3}
          title="Statistics need the live database"
          description="Every figure is computed from real rows. There is no demo dataset in the application."
        />
      </div>
    )
  }

  if (query.isLoading) return <LoadingPanel label="Calculating real platform statistics…" />

  if (query.isError || !query.data) {
    return (
      <ErrorPanel
        message={toMessage(query.error, 'Platform statistics could not be loaded.')}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    )
  }

  const stats = query.data
  const groups = [
    {
      title: 'Accounts',
      href: '/admin/users',
      rows: [
        ['Total accounts', stats.total_users],
        ['Active', stats.active_users],
        ['Suspended', stats.suspended_users],
        ['New in the last 30 days', stats.new_users_30d],
      ],
    },
    {
      title: 'Tutors',
      href: '/admin/verifications',
      rows: [
        ['Verified', stats.tutors_verified],
        ['Published', stats.tutors_published],
        ['Pending verification', stats.tutors_pending],
      ],
    },
    {
      title: 'Bookings',
      href: '/admin/bookings',
      rows: [
        ['All bookings', stats.total_bookings],
        ['Pending', stats.pending_bookings],
        ['Completed', stats.completed_bookings],
      ],
    },
    {
      title: 'Trust and safety',
      href: '/admin/reports',
      rows: [
        ['All reviews', stats.total_reviews],
        ['Flagged reviews', stats.flagged_reviews],
        ['Open reports', stats.open_reports],
        ['Unread admin alerts', stats.unread_admin_notifications],
      ],
    },
  ] as const

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration"
        title="Platform statistics"
        description="Aggregate values computed from the live database at request time. No figure is cached from a fixture or entered by hand."
        actions={
          <Button asChild variant="outline">
            <Link to="/admin">Back to overview</Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Active accounts', stats.active_users],
          ['Published tutors', stats.tutors_published],
          ['Completed bookings', stats.completed_bookings],
          ['Open reports', stats.open_reports],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-2xl border border-border/70 bg-white p-4 shadow-soft"
          >
            <p className="font-display text-3xl font-extrabold text-brand-ink">{value}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {groups.map((group) => (
          <section
            key={group.title}
            className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-extrabold text-brand-ink">
                {group.title}
              </h2>
              <Button asChild variant="ghost" size="sm">
                <Link to={group.href}>
                  Open
                  <LinkIcon className="size-3" aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <dl className="mt-3 space-y-2.5 text-xs">
              {group.rows.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-semibold text-brand-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
        <h2 className="font-display text-base font-extrabold text-brand-ink">
          Completion and safety ratios
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge variant="secondary">
            Booking completion {percent(stats.completed_bookings, stats.total_bookings)}
          </Badge>
          <Badge variant="secondary">
            Verified tutors {percent(stats.tutors_verified, stats.tutors_verified + stats.tutors_pending)}
          </Badge>
          <Badge variant="warning">
            Flagged reviews {percent(stats.flagged_reviews, stats.total_reviews)}
          </Badge>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          Ratios use the same live counts shown above. A zero denominator is displayed as 0%, never
          as an invented baseline.
        </p>
      </section>
    </div>
  )
}

export default AdminStatsPage
