import { Link } from 'react-router-dom'

import { Logo } from '@/components/brand/logo'
import { Container } from '@/components/common/container'
import { footerNav, workspaceHomePath, type NavItem } from '@/config/site'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { useAuth } from '@/providers/auth-provider'

const currentYear = new Date().getFullYear()

export function SiteFooter() {
  const { status, role } = useAuth()
  const signedIn = status === 'authenticated'
  const workspaceLinks: NavItem[] = [
    { label: 'Dashboard', href: workspaceHomePath(role) },
    { label: 'Messages', href: '/messages' },
    { label: 'Notifications', href: '/notifications' },
    { label: 'Settings', href: '/settings' },
  ]
  const navGroups = signedIn
    ? footerNav.map((group) =>
        group.title === 'Account' ? { title: 'Workspace', links: workspaceLinks } : group,
      )
    : footerNav

  return (
    <footer className="mt-20 bg-brand-navy text-white">
      <Container className="py-14 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link
              to="/"
              aria-label="TutorConnect home"
              className="inline-flex rounded-md focus-visible:ring-[3px] focus-visible:ring-brand-mist/60 focus-visible:outline-none"
            >
              <Logo tone="inverse" />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/65">
              A tutoring marketplace where online and face-to-face learning coexist. Find the
              right tutor, choose your format, and learn without limits.
            </p>
            <p className="mt-5 text-xs leading-relaxed text-white/50">
              Social channels are launching soon. In-product reporting is available for safety
              and content concerns.
            </p>
          </div>

          {navGroups.map((group) => (
            <div key={group.title}>
              <h2 className="text-sm font-semibold text-white">{group.title}</h2>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      to={link.href}
                      className="text-sm text-white/65 transition-colors hover:text-white focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mist/60"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/15 pt-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear} TutorConnect. Built for learning without limits.</p>
          <p>
            {isSupabaseConfigured
              ? 'Development backend connected'
              : 'Supabase backend not configured'}
          </p>
        </div>
      </Container>
    </footer>
  )
}
