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
  MessageSquare,
  Search,
  Settings,
  Star,
  UsersRound,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

import { AdminNav } from '@/components/layout/admin-nav'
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

export function DashboardNav({
  role,
  onNavigate,
}: {
  role: AppRole
  onNavigate?: () => void
}) {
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
                ? 'bg-primary text-primary-foreground shadow-soft'
                : 'text-brand-ink/70 hover:bg-secondary hover:text-brand-ocean',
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
