import { useQuery } from '@tanstack/react-query'
import {
  ArrowUpRight,
  BadgeCheck,
  BookOpenCheck,
  CalendarDays,
  Flag,
  ShieldCheck,
  Star,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, LoadingPanel } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { StatusNote } from '@/components/common/status-note'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { toMessage } from '@/lib/supabase/data'
import { useAuth } from '@/providers/auth-provider'
import { fetchAdminStats } from '@/services/admin'

const links = [
  { href: '/admin/verifications', label: 'Tutor verification queue', icon: BadgeCheck },
  { href: '/admin/users', label: 'User accounts', icon: UsersRound },
  { href: '/admin/bookings', label: 'Bookings', icon: CalendarDays },
  { href: '/admin/reviews', label: 'Reviews', icon: Star },
  { href: '/admin/reports', label: 'Content reports', icon: Flag },
  { href: '/admin/audit', label: 'Audit trail', icon: BookOpenCheck },
] as const

export function AdminDashboardPage() {
  const { profile } = useAuth()

  useDocumentMeta({
    title: 'Administration',
    description: 'TutorConnect platform administration: verification, moderation, and platform health.',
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
        <PageHeading
          eyebrow="Administration"
          title="Platform administration"
          description="Administration requires a configured backend and an account bootstrapped as administrator."
        />
        <EmptyState
          icon={ShieldCheck}
          title="Administration needs the live database"
          description="There is no fake admin mode. The admin role is assigned only by a server-side bootstrap process, never from the browser."
        />
      </div>
    )
  }

  if (query.isLoading) return <LoadingPanel label="Loading platform health…" />

  if (query.isError || !query.data) {
    return (
      <ErrorPanel
        message={toMessage(query.error, 'The administration overview could not be loaded.')}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    )
  }

  const stats = query.data
  const cards = [
    { label: 'Active accounts', value: stats.active_users, icon: UsersRound, href: '/admin/users' },
    { label: 'Tutors pending verification', value: stats.tutors_pending, icon: BadgeCheck, href: '/admin/verifications' },
    { label: 'Pending bookings', value: stats.pending_bookings, icon: CalendarDays, href: '/admin/bookings' },
    { label: 'Open reports', value: stats.open_reports, icon: Flag, href: '/admin/reports' },
    { label: 'Flagged reviews', value: stats.flagged_reviews, icon: Star, href: '/admin/reviews' },
    { label: 'New accounts (30 days)', value: stats.new_users_30d, icon: UsersRound, href: '/admin/users' },
  ]

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration"
        title={`Platform health${profile?.full_name ? `, ${profile.full_name.split(/\s+/)[0]}` : ''}`}
        description="Verification, moderation, and activity across the real TutorConnect database. No numbers on this page are simulated."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(({ label, value, icon: Icon, href }) => (
          <Link
            key={label}
            to={href}
            className="group rounded-2xl border border-border/70 bg-white p-4 shadow-soft transition-colors hover:border-brand-lavender"
          >
            <div className="flex items-center justify-between">
              <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-brand-violet">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <ArrowUpRight
                className="size-3.5 text-muted-foreground/50 transition-colors group-hover:text-brand-violet"
                aria-hidden="true"
              />
            </div>
            <p className="mt-3 font-display text-2xl font-extrabold text-brand-ink">{value}</p>
            <p className="text-[11px] text-muted-foreground">{label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-lg font-extrabold text-brand-ink">Administration areas</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                to={href}
                className="flex items-center gap-2.5 rounded-xl border border-border/70 px-3 py-3 text-xs font-semibold text-brand-ink transition-colors hover:border-brand-lavender hover:text-brand-violet"
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
            <h2 className="font-display text-base font-extrabold text-brand-ink">Unread admin alerts</h2>
            <p className="mt-2 font-display text-3xl font-extrabold text-brand-ink">
              {stats.unread_admin_notifications}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Notifications addressed to administrator accounts.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-3 w-full">
              <Link to="/notifications">Open notifications</Link>
            </Button>
          </section>
          <div className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
            <h2 className="font-display text-base font-extrabold text-brand-ink">Platform totals</h2>
            <dl className="mt-3 space-y-2 text-xs">
              {[
                ['All accounts', stats.total_users],
                ['Suspended', stats.suspended_users],
                ['Verified tutors', stats.tutors_verified],
                ['Published tutors', stats.tutors_published],
                ['All bookings', stats.total_bookings],
                ['Completed bookings', stats.completed_bookings],
                ['All reviews', stats.total_reviews],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-semibold text-brand-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <StatusNote tone="info" title="Least privilege">
            Admin actions are recorded in the audit trail. The browser can never grant itself the
            admin role.
          </StatusNote>
        </aside>
      </div>
    </div>
  )
}

export default AdminDashboardPage
