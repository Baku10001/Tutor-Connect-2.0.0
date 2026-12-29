import { useQuery } from '@tanstack/react-query'
import { formatInTimeZone } from 'date-fns-tz'
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Heart,
  Search,
  Target,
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
import { fetchStudentDashboard } from '@/services/bookings'
import { bookingStatusLabels } from '@/types/bookings'
import { teachingModeLabels } from '@/types/marketplace'

export function StudentDashboardPage() {
  const { profile } = useAuth()

  useDocumentMeta({
    title: 'Student overview',
    description: 'Your TutorConnect student workspace: upcoming sessions, bookings, saved tutors, and notifications.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['student-dashboard'],
    queryFn: fetchStudentDashboard,
    enabled: isSupabaseConfigured,
  })

  if (!isSupabaseConfigured) {
    return (
      <div className="space-y-6">
        <PageHeading
          eyebrow="Student workspace"
          title="Your student workspace"
          description="Your workspace is ready. Connect the backend to load real bookings, saved tutors, and notifications."
        />
        <EmptyState
          icon={GraduationCap}
          title="No placeholder statistics"
          description="TutorConnect does not invent upcoming sessions or progress. Link the Supabase project and sign in to see your real account data."
          action={
            <Button asChild variant="outline">
              <Link to="/find-tutors">Browse the directory</Link>
            </Button>
          }
        />
      </div>
    )
  }

  if (query.isLoading) return <LoadingPanel label="Loading your student overview…" />

  if (query.isError || !query.data) {
    return (
      <ErrorPanel
        message={toMessage(query.error, 'Your student overview could not be loaded.')}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    )
  }

  const dashboard = query.data
  const next = dashboard.next_session
  const needsOnboarding = !profile?.onboarding_completed_at

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Student workspace"
        title="Student overview"
        description="Your next session, real booking status, and the tutors you chose to keep in one place."
        actions={
          <Button asChild variant="default">
            <Link to="/find-tutors">
              <Search aria-hidden="true" />
              Find a tutor
            </Link>
          </Button>
        }
      />

      {needsOnboarding ? (
        <div className="flex flex-col gap-3 rounded-xl border border-brand-mist bg-brand-sky p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Target className="mt-0.5 size-4 shrink-0 text-brand-ocean" aria-hidden="true" />
            <div>
              <p className="font-display text-sm font-bold text-brand-ink">Finish your learning profile</p>
              <p className="mt-0.5 text-sm text-brand-ink/70">
                Choose your education level and goals. It takes less than a minute.
              </p>
            </div>
          </div>
          <Button asChild variant="default" size="sm">
            <Link to="/student/onboarding">
              Complete onboarding
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      ) : null}

      <div className="grid overflow-hidden rounded-xl border border-border bg-white sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Upcoming sessions', value: dashboard.upcoming_count, icon: CalendarDays, href: '/student/bookings' },
          { label: 'Pending requests', value: dashboard.pending_count, icon: Clock3, href: '/student/bookings' },
          { label: 'Completed sessions', value: dashboard.completed_count, icon: CheckCircle2, href: '/student/progress' },
          { label: 'Saved tutors', value: dashboard.favourite_count, icon: Heart, href: '/student/favourites' },
        ].map(({ label, value, icon: Icon, href }) => (
          <Link
            key={label}
            to={href}
            className="flex flex-col gap-1 border-b border-border p-4 transition-colors last:border-b-0 hover:bg-brand-sky/50 sm:border-r sm:[&:nth-child(2n)]:border-r-0 sm:[&:nth-last-child(-n+2)]:border-b-0 xl:border-b-0 xl:[&:nth-child(2n)]:border-r xl:[&:nth-child(4n)]:border-r-0"
          >
            <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Icon className="size-4 text-brand-ocean" aria-hidden="true" />
              {label}
            </span>
            <span className="font-display text-2xl font-bold text-brand-ink">{value}</span>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="space-y-5">
          <section className="rounded-xl border border-border/80 bg-white p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-brand-ink">Next session</h2>
              <Button asChild variant="ghost" size="sm">
                <Link to="/student/bookings">All bookings</Link>
              </Button>
            </div>
            {!next ? (
              <div className="mt-4 rounded-xl border border-dashed border-border p-6 text-center">
                <CalendarDays className="mx-auto size-6 text-muted-foreground/50" aria-hidden="true" />
                <p className="mt-2 font-display text-sm font-bold text-brand-ink">Nothing scheduled</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Find a verified tutor and send a request from their real availability.
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3">
                  <Link to="/find-tutors">Find a tutor</Link>
                </Button>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-brand-mist/60 bg-brand-sky/40 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="cyan">{teachingModeLabels[next.teaching_mode]}</Badge>
                  <Badge variant="secondary">{bookingStatusLabels[next.status]}</Badge>
                </div>
                <p className="mt-2 font-display text-base font-bold text-brand-ink">
                  {next.subject_name}
                </p>
                <p className="mt-1 flex flex-wrap gap-x-2 text-sm text-muted-foreground">
                  {next.tutor_name ? <span>{next.tutor_name}</span> : null}
                  <span>
                    {formatInTimeZone(new Date(next.starts_at), profile?.timezone || 'UTC', 'EEEE d MMMM, h:mm a')}
                  </span>
                  <span>{formatMoney(next.total_price, next.currency)}</span>
                </p>
                <Button asChild variant="default" size="sm" className="mt-3">
                  <Link to="/student/bookings">Open booking</Link>
                </Button>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border/80 bg-white p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-brand-ink">Recent notifications</h2>
              <Button asChild variant="ghost" size="sm">
                <Link to="/notifications">View all</Link>
              </Button>
            </div>
            {dashboard.recent_notifications.length === 0 ? (
              <p className="mt-4 text-xs text-muted-foreground">
                No notifications yet. Real booking and account events will appear here.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {dashboard.recent_notifications.slice(0, 5).map((notification) => (
                  <li key={notification.id} className="rounded-xl border border-border/70 p-3">
                    <p className="text-xs font-semibold text-brand-ink">{notification.title}</p>
                    {notification.body ? (
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                        {notification.body}
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDateTime(notification.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <StatusNote tone="info" title="Your data is private by default">
            Student learning goals and progress records are only visible to you and the tutors you
            book. Public profiles never show your notes.
          </StatusNote>
          <section className="rounded-xl border border-border/80 bg-white p-5 shadow-soft">
            <h2 className="flex items-center gap-1.5 font-display text-base font-bold text-brand-ink">
              <Bell className="size-4 text-brand-ocean" aria-hidden="true" />
              Unread notifications
            </h2>
            <p className="mt-2 font-display text-3xl font-bold text-brand-ink">
              {dashboard.unread_notifications}
            </p>
            <Button asChild variant="outline" size="sm" className="mt-3 w-full">
              <Link to="/notifications">Open notification centre</Link>
            </Button>
          </section>
          <div className="rounded-xl border border-border/80 bg-white p-5 shadow-soft">
            <h2 className="font-display text-base font-bold text-brand-ink">Keep learning</h2>
            <div className="mt-3 space-y-2">
              {[
                ['/student/materials', 'Lesson materials'],
                ['/student/assignments', 'Assignments'],
                ['/student/progress', 'Progress records'],
              ].map(([href, label]) => (
                <Link
                  key={href}
                  to={href}
                  className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2.5 text-xs font-semibold text-brand-ink transition-colors hover:border-brand-mist hover:text-brand-ocean"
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

export default StudentDashboardPage
