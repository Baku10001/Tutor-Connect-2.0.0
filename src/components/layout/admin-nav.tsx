import {
  BarChart3,
  BookMarked,
  CalendarDays,
  ClipboardCheck,
  Flag,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldCheck,
  Star,
  UsersRound,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

type AdminLink = { label: string; href: string; icon: LucideIcon; end?: boolean }

const adminLinks: readonly AdminLink[] = [
  { label: 'Overview', href: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Tutor verification', href: '/admin/verifications', icon: ShieldCheck },
  { label: 'Users', href: '/admin/users', icon: UsersRound },
  { label: 'Subjects', href: '/admin/subjects', icon: BookMarked },
  { label: 'Bookings', href: '/admin/bookings', icon: CalendarDays },
  { label: 'Reviews', href: '/admin/reviews', icon: Star },
  { label: 'Reports', href: '/admin/reports', icon: Flag },
  { label: 'Platform statistics', href: '/admin/stats', icon: BarChart3 },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
  { label: 'Audit trail', href: '/admin/audit', icon: ScrollText },
  { label: 'Security checklist', href: '/admin/security', icon: ClipboardCheck },
] as const

export function AdminNav({ onNavigate }: { onNavigate?: () => void } = {}) {
  return (
    <nav aria-label="Administration" className="space-y-1">
      {adminLinks.map(({ label, href, icon: Icon, end }) => (
        <NavLink
          key={href}
          to={href}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none',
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
