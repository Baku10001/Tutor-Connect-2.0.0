import {
  BarChart3,
  Bell,
  BookMarked,
  BookOpenCheck,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Flag,
  FolderOpen,
  GraduationCap,
  Heart,
  LayoutDashboard,
  MessageSquare,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Star,
  UsersRound,
} from 'lucide-react'
import { Suspense } from 'react'
import { NavLink } from 'react-router-dom'

import { AnimatedOutlet } from '@/components/common/animated-outlet'
import { AdminNav } from '@/components/layout/admin-nav'
import { Container } from '@/components/common/container'
import { PageLoader } from '@/components/common/page-loader'
import { SiteHeader } from '@/components/layout/site-header'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/providers/auth-provider'
import { cn } from '@/lib/utils'
import type { AppRole } from '@/types/auth'
import type { LucideIcon } from 'lucide-react'

type NavItem = { label: string; href: string; icon: LucideIcon; end?: boolean }

const studentNav: NavItem[] = [
  { label: 'Overview', href: '/student', icon: LayoutDashboard, end: true },
  { label: 'My bookings', href: '/student/bookings', icon: CalendarDays },
  { label: 'Saved tutors', href: '/student/favourites', icon: Heart },
  { label: 'Find tutors', href: '/student/find-tutors', icon: Search },
  { label: 'Messages', href: '/messages', icon: MessageSquare },
  { label: 'Materials', href: '/student/materials', icon: FolderOpen },
  { label: 'Assignments', href: '/student/assignments', icon: ClipboardList },
  { label: 'Progress', href: '/student/progress', icon: BookOpenCheck },
  { label: 'Notifications', href: '/notifications', icon: Bell },
  { label: 'Settings', href: '/settings', icon: Settings },
]

const tutorNav: NavItem[] = [
  { label: 'Overview', href: '/tutor', icon: LayoutDashboard, end: true },
  { label: 'Profile & services', href: '/tutor/profile', icon: GraduationCap },
  { label: 'Availability', href: '/tutor/availability', icon: CalendarClock },
  { label: 'Bookings', href: '/tutor/bookings', icon: CalendarDays },
  { label: 'Students', href: '/tutor/students', icon: UsersRound },
  { label: 'Messages', href: '/messages', icon: MessageSquare },
  { label: 'Materials', href: '/tutor/materials', icon: FolderOpen },
  { label: 'Assignments', href: '/tutor/assignments', icon: ClipboardList },
  { label: 'Progress', href: '/tutor/progress', icon: BookOpenCheck },
  { label: 'Reviews', href: '/tutor/reviews', icon: Star },
  { label: 'Payout guidance', href: '/tutor/payments', icon: CreditCard },
  { label: 'Notifications', href: '/notifications', icon: Bell },
  { label: 'Settings', href: '/settings', icon: Settings },
]

function DashboardNav({ role }: { role: AppRole }) {
  if (role === 'admin') return <AdminNav />
  const items = role === 'tutor' ? tutorNav : studentNav

  return (
    <nav aria-label={`${role === 'tutor' ? 'Tutor' : 'Student'} dashboard`} className="space-y-1">
      {items.map(({ label, href, icon: Icon, end }) => (
        <NavLink
          key={href}
          to={href}
          end={end}
          className={({ isActive }) =>
            cn(
              'focus-visible:ring-ring/40 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:ring-[3px] focus-visible:outline-none',
              isActive
                ? 'bg-brand-navy shadow-soft text-white'
                : 'text-brand-ink/70 hover:bg-secondary hover:text-brand-violet',
            )
          }
        >
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

const roleCopy: Record<AppRole, { label: string; description: string }> = {
  student: { label: 'Student workspace', description: 'Bookings, progress, and saved tutors.' },
  tutor: { label: 'Tutor workspace', description: 'Services, schedule, and student learning.' },
  admin: { label: 'Administration', description: 'Verification, moderation, and platform health.' },
}

export function DashboardLayout() {
  const { role, profile } = useAuth()
  if (!role) return null

  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main-content"
        className="focus:bg-brand-navy focus:shadow-lift sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-full focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content" className="min-w-0 flex-1 py-8 sm:py-10">
        <Container className="max-w-none">
          <div className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-5">
            <aside className="hidden lg:block">
              <div className="sticky top-24 space-y-4">
                <div className="border-border/80 shadow-soft rounded-2xl border bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary">{roleCopy[role].label}</Badge>
                    <ShieldCheck className="size-4 text-green-600" aria-hidden="true" />
                  </div>
                  <p className="font-display text-brand-ink mt-2.5 truncate text-sm font-bold">
                    {profile?.full_name ?? 'Your account'}
                  </p>
                  <p className="text-muted-foreground mt-1 text-[11px] leading-relaxed">
                    {roleCopy[role].description}
                  </p>
                </div>
                <div className="border-border/80 shadow-soft rounded-2xl border bg-white p-3">
                  <DashboardNav role={role} />
                </div>
              </div>
            </aside>

            <div className="min-w-0">
              <div className="border-border/80 shadow-soft mb-5 rounded-2xl border bg-white p-2.5 lg:hidden">
                <p className="text-muted-foreground px-2 pb-2 text-[10px] font-bold tracking-[0.16em] uppercase">
                  {roleCopy[role].label}
                </p>
                <nav
                  aria-label="Dashboard mobile navigation"
                  className="-mx-0.5 flex gap-1 overflow-x-auto pb-0.5"
                >
                  {(role === 'admin'
                    ? [
                        { label: 'Overview', href: '/admin', icon: LayoutDashboard, end: true },
                        { label: 'Verification', href: '/admin/verifications', icon: ShieldCheck },
                        { label: 'Users', href: '/admin/users', icon: UsersRound },
                        { label: 'Subjects', href: '/admin/subjects', icon: BookMarked },
                        { label: 'Bookings', href: '/admin/bookings', icon: CalendarDays },
                        { label: 'Reviews', href: '/admin/reviews', icon: Star },
                        { label: 'Reports', href: '/admin/reports', icon: Flag },
                        { label: 'Stats', href: '/admin/stats', icon: BarChart3 },
                        { label: 'Settings', href: '/admin/settings', icon: Settings },
                        { label: 'Audit', href: '/admin/audit', icon: ScrollText },
                        { label: 'Security', href: '/admin/security', icon: ClipboardCheck },
                      ]
                    : role === 'tutor'
                      ? tutorNav
                      : studentNav
                  ).map(({ label, href, icon: Icon, end }) => (
                    <NavLink
                      key={href}
                      to={href}
                      end={end}
                      className={({ isActive }) =>
                        cn(
                          'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors',
                          isActive
                            ? 'bg-brand-navy text-white'
                            : 'text-brand-ink/70 hover:bg-secondary',
                        )
                      }
                    >
                      <Icon className="size-3.5" aria-hidden="true" />
                      {label}
                    </NavLink>
                  ))}
                </nav>
              </div>

              <Suspense fallback={<PageLoader />}>
                <AnimatedOutlet />
              </Suspense>
            </div>
          </div>
        </Container>
      </main>
    </div>
  )
}
