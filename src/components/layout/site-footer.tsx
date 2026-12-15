import { Link } from 'react-router-dom'

import { Logo } from '@/components/brand/logo'
import { Container } from '@/components/common/container'
import { footerNav, workspaceHomePath, type NavItem } from '@/config/site'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { useAuth } from '@/providers/auth-provider'

const socialChannels = [
  { label: 'Instagram', short: 'IG' },
  { label: 'LinkedIn', short: 'in' },
  { label: 'YouTube', short: 'YT' },
] as const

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
    <footer className="relative isolate mt-24 overflow-hidden bg-brand-navy text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-48 left-1/4 size-[34rem] rounded-full bg-brand-violet/25 blur-3xl" />
        <div className="absolute -right-24 bottom-0 size-[28rem] rounded-full bg-brand-cyan/15 blur-3xl" />
        <div className="absolute inset-0 bg-grid-dark opacity-40 mask-fade-b" />
      </div>

      <Container className="relative py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.35fr_1fr_1fr_1fr]">
          <div>
            <Link
              to="/"
              aria-label="TutorConnect home"
              className="inline-flex rounded-full focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand-cyan/60"
            >
              <Logo tone="inverse" />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/60">
              A tutoring marketplace where online and face-to-face learning coexist. Find the
              right tutor, choose your format, and learn without limits.
            </p>

            <div className="mt-7 flex items-center gap-2">
              {socialChannels.map(({ label, short }) => (
                <span
                  key={label}
                  className="flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/5 font-display text-[10px] font-bold text-white/55"
                  aria-hidden="true"
                  title={`${label} — launching soon`}
                >
                  {short}
                </span>
              ))}
              <span className="ml-1 text-[11px] leading-tight text-white/60">
                Social channels
                <br />
                launching soon
              </span>
            </div>
          </div>

          {navGroups.map((group) => (
            <div key={group.title}>
              <h2 className="text-[11px] font-bold tracking-[0.18em] text-white/60 uppercase">
                {group.title}
              </h2>
              <ul className="mt-5 space-y-3.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      to={link.href}
                      className="text-sm text-white/65 transition-colors hover:text-white focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/60"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-7 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear} TutorConnect. Built for learning without limits.</p>
          <p className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-brand-cyan" aria-hidden="true" />
            {isSupabaseConfigured
              ? 'Phase 2 · Secure accounts connected'
              : 'Phase 2 · Account backend not configured'}
          </p>
        </div>
      </Container>
    </footer>
  )
}
