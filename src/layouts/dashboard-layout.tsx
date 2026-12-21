import {
  Bell,
  BookOpenCheck,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  CreditCard,
  FolderOpen,
  GraduationCap,
  Heart,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Search,
  Settings,
  ShieldCheck,
  Star,
  UsersRound,
} from 'lucide-react'
import { Suspense, useState } from 'react'
import { NavLink } from 'react-router-dom'

import { AnimatedOutlet } from '@/components/common/animated-outlet'
import { AdminNav } from '@/components/layout/admin-nav'
import { Container } from '@/components/common/container'
import { PageLoader } from '@/components/common/page-loader'
import { SiteHeader } from '@/components/layout/site-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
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

function DashboardNav({ role, onNavigate }: { role: AppRole; onNavigate?: () => void }) {
  if (role === 'admin') return <AdminNav onNavigate={onNavigate} />

  const items = role === 'tutor' ? tutorNav : studentNav

  return (
    <nav aria-label={`${role === 'tutor' ? 'Tutor' : 'Student'} dashboard`} className="space-y-1">
      {items.map(({ label, href, icon: Icon, end }) => (
        <NavLink
          key={href}
          to={href}
          end={end}
          onClick={onNavigate}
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
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false)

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
              <div className="border-border/80 shadow-soft mb-5 flex items-center justify-between gap-3 rounded-2xl border bg-white p-2.5 pl-4 lg:hidden">
                <div className="min-w-0">
                  <p className="text-muted-foreground text-[10px] font-bold tracking-[0.16em] uppercase">
                    {roleCopy[role].label}
                  </p>
                  <p className="font-display text-brand-ink truncate text-sm font-bold">
                    {profile?.full_name ?? 'Your account'}
                  </p>
                </div>
                <Sheet open={workspaceMenuOpen} onOpenChange={setWorkspaceMenuOpen}>
                  <SheetTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="shrink-0 rounded-xl"
                      aria-label="Open workspace menu"
                    >
                      <Menu className="size-5" aria-hidden="true" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent className="w-[min(88vw,20rem)]">
                    <SheetHeader className="pr-14">
                      <SheetTitle>{roleCopy[role].label}</SheetTitle>
                      <SheetDescription>{roleCopy[role].description}</SheetDescription>
                    </SheetHeader>
                    <div className="flex-1 overflow-y-auto px-3 pb-6">
                      <DashboardNav role={role} onNavigate={() => setWorkspaceMenuOpen(false)} />
                    </div>
                  </SheetContent>
                </Sheet>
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
