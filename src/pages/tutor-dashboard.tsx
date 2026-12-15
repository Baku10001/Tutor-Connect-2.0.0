import { useQuery } from '@tanstack/react-query'
import { formatInTimeZone } from 'date-fns-tz'
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  GraduationCap,
  Loader2,
  Star,
  UsersRound,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, LoadingPanel } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { StatusNote } from '@/components/common/status-note'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDateTime, formatMoney, toMessage } from '@/lib/supabase/data'
import { useAuth } from '@/providers/auth-provider'
import { fetchTutorDashboard } from '@/services/bookings'
import { bookingStatusLabels } from '@/types/bookings'
import { teachingModeLabels } from '@/types/marketplace'

export function TutorDashboardPage() {
  const { profile } = useAuth()

  useDocumentMeta({
    title: 'Tutor overview',
    description: 'Your TutorConnect tutor workspace: verification, requests, sessions, and earnings guidance.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['tutor-dashboard'],
    queryFn: fetchTutorDashboard,
    enabled: isSupabaseConfigured,
  })

  if (!isSupabaseConfigured) {
    return (
      <div className="space-y-6">
        <PageHeading
          eyebrow="Tutor workspace"
          title={`Welcome, ${profile?.full_name.split(/\s+/)[0] ?? 'there'}`}
          description="Your tutor workspace is ready. Link the backend to manage real verification, requests, and sessions."
        />
        <EmptyState
          icon={GraduationCap}
          title="No invented tutor metrics"
          description="TutorConnect never fabricates students, ratings, or earnings. Connect Supabase and sign in with a tutor account to see your real workspace."
          action={
            <Button asChild variant="outline">
              <Link to="/become-a-tutor">How tutor verification works</Link>
            </Button>
          }
        />
      </div>
    )
  }

  if (query.isLoading) return <LoadingPanel label="Loading your tutor overview…" />

  if (query.isError || !query.data) {
    return (
      <ErrorPanel
        message={toMessage(query.error, 'Your tutor overview could not be loaded.')}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    )
  }

  const dashboard = query.data
  const next = dashboard.next_session
  const firstName = profile?.full_name.split(/\s+/)[0] ?? 'there'
  const verified = dashboard.verification_status === 'verified'

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Tutor workspace"
        title={`Welcome back, ${firstName}`}
        description="Verification, real booking requests, and your teaching schedule in one place."
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/tutor/profile">
                <GraduationCap aria-hidden="true" />
                Profile & services
              </Link>
            </Button>
            {dashboard.is_published ? (
              <Button asChild variant="gradient">
                <Link to={`/tutors/${profile?.id ?? ''}`}>
                  <Eye aria-hidden="true" />
                  View public profile
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      {!verified || !dashboard.is_published || dashboard.profile_completion_pct < 80 ? (
        <div className="rounded-[1.75rem] border border-brand-lavender/70 bg-brand-lavender-soft/60 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-white text-brand-violet">
                {dashboard.verification_status === 'pending' ? (
                  <Loader2 className="size-4" aria-hidden="true" />
                ) : (
                  <BadgeCheck className="size-4" aria-hidden="true" />
                )}
              </span>
              <div>
                <p className="font-display text-sm font-bold text-brand-ink">
                  {dashboard.verification_status === 'verified'
                    ? dashboard.is_published
                      ? 'Profile visibility'
                      : 'Ready to publish'
                    : dashboard.verification_status === 'pending'
                      ? 'Verification under review'
                      : 'Finish verification to appear in the directory'}
                </p>
                <p className="mt-0.5 max-w-2xl text-[11px] leading-relaxed text-muted-foreground">
                  {dashboard.profile_completion_pct}% complete. Publishing needs administrator
                  verification, 80% completion, one enabled priced service, and weekly availability.
                </p>
              </div>
            </div>
            <Button asChild variant="default" size="sm" className="shrink-0">
              <Link to="/tutor/profile">
                Open workspace
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Pending requests', value: dashboard.pending_count, icon: Clock3, href: '/tutor/bookings' },
          { label: 'Upcoming sessions', value: dashboard.upcoming_count, icon: CalendarDays, href: '/tutor/bookings' },
          { label: 'Sessions today', value: dashboard.today_count, icon: CalendarDays, href: '/tutor/bookings' },
          { label: 'Active students', value: dashboard.active_students, icon: UsersRound, href: '/tutor/students' },
        ].map(({ label, value, icon: Icon, href }) => (
          <Link
            key={label}
            to={href}
            className="group rounded-2xl border border-border/70 bg-white p-4 shadow-soft transition-colors hover:border-brand-lavender"
          >
            <div className="flex items-center justify-between">
              <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-brand-violet">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <ArrowUpRight className="size-3.5 text-muted-foreground/50 transition-colors group-hover:text-brand-violet" aria-hidden="true" />
            </div>
            <p className="mt-3 font-display text-2xl font-extrabold text-brand-ink">{value}</p>
            <p className="text-[11px] text-muted-foreground">{label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="space-y-5">
          <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-extrabold text-brand-ink">Next session</h2>
              <Button asChild variant="ghost" size="sm">
                <Link to="/tutor/bookings">All bookings</Link>
              </Button>
            </div>
            {!next ? (
              <div className="mt-4 rounded-2xl border border-dashed border-border p-6 text-center">
                <CalendarDays className="mx-auto size-6 text-muted-foreground/50" aria-hidden="true" />
                <p className="mt-2 font-display text-sm font-bold text-brand-ink">Nothing scheduled</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Accepted student requests appear here. Check pending requests and respond promptly.
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3">
                  <Link to="/tutor/bookings">Review requests</Link>
                </Button>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-brand-lavender/60 bg-brand-lavender-soft/40 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="cyan">{teachingModeLabels[next.teaching_mode]}</Badge>
                  <Badge variant="secondary">{bookingStatusLabels[next.status]}</Badge>
                </div>
                <p className="mt-2 font-display text-base font-extrabold text-brand-ink">
                  {next.subject_name}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {next.student_name ? `${next.student_name} · ` : ''}
                  {formatInTimeZone(new Date(next.starts_at), profile?.timezone || 'UTC', 'EEEE d MMMM, h:mm a')}
                  {' · '}
                  {formatMoney(next.total_price, next.currency)}
                </p>
                <Button asChild variant="default" size="sm" className="mt-3">
                  <Link to="/tutor/bookings">Open booking</Link>
                </Button>
              </div>
            )}
          </section>

          <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-extrabold text-brand-ink">Recent notifications</h2>
              <Button asChild variant="ghost" size="sm">
                <Link to="/notifications">View all</Link>
              </Button>
            </div>
            {dashboard.recent_notifications.length === 0 ? (
              <p className="mt-4 text-xs text-muted-foreground">
                No notifications yet. New requests, messages, and review events appear here.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {dashboard.recent_notifications.slice(0, 5).map((notification) => (
                  <li key={notification.id} className="rounded-xl border border-border/70 p-3">
                    <p className="text-xs font-semibold text-brand-ink">{notification.title}</p>
                    {notification.body ? (
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                        {notification.body}
                      </p>
                    ) : null}
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {formatDateTime(notification.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
            <h2 className="font-display text-base font-extrabold text-brand-ink">Teaching record</h2>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" /> Completed
                </dt>
                <dd className="font-semibold text-brand-ink">{dashboard.completed_count}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <Star className="size-3.5" aria-hidden="true" /> Rating
                </dt>
                <dd className="font-semibold text-brand-ink">
                  {dashboard.review_count > 0
                    ? `${Number(dashboard.average_rating).toFixed(1)} (${dashboard.review_count})`
                    : 'No reviews yet'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <Wallet className="size-3.5" aria-hidden="true" /> Accepted value this month
                </dt>
                <dd className="font-semibold text-brand-ink">
                  {formatMoney(dashboard.month_value, 'NPR')}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
              This is an agreed booking value, not a payout. TutorConnect does not process payments.
            </p>
          </section>

          <StatusNote tone="info" title="Respond quickly">
            Pending requests expire automatically when the platform setting requires it. Declining
            with a clear reason keeps your calendar honest and informs the student.
          </StatusNote>

          <div className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
            <h2 className="font-display text-base font-extrabold text-brand-ink">Quick links</h2>
            <div className="mt-3 space-y-2">
              {[
                ['/tutor/availability', 'Manage availability'],
                ['/tutor/students', 'Your students'],
                ['/tutor/reviews', 'Reviews'],
                ['/tutor/payments', 'Payout guidance'],
              ].map(([href, label]) => (
                <Link
                  key={href}
                  to={href}
                  className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2.5 text-xs font-semibold text-brand-ink transition-colors hover:border-brand-lavender hover:text-brand-violet"
                >
                  {label}
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default TutorDashboardPage
