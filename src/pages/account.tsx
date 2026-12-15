import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  LayoutDashboard,
  LogOut,
  MailCheck,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { Container } from '@/components/common/container'
import { PageIntro } from '@/components/common/page-intro'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { useAuth } from '@/providers/auth-provider'
import { roleLabels, type AppRole } from '@/types/auth'

const roleBadgeVariant: Record<AppRole, 'secondary' | 'cyan' | 'warning'> = {
  student: 'secondary',
  tutor: 'cyan',
  admin: 'warning',
}

const workspaceLinks: Record<AppRole, { href: string; label: string }[]> = {
  student: [
    { href: '/student', label: 'Student overview' },
    { href: '/student/bookings', label: 'My bookings' },
    { href: '/messages', label: 'Messages' },
    { href: '/student/materials', label: 'Learning materials' },
    { href: '/student/progress', label: 'Learning progress' },
    { href: '/settings', label: 'Account settings' },
  ],
  tutor: [
    { href: '/tutor', label: 'Tutor overview' },
    { href: '/tutor/profile', label: 'Profile and services' },
    { href: '/tutor/bookings', label: 'Booking requests' },
    { href: '/messages', label: 'Messages' },
    { href: '/tutor/students', label: 'Your students' },
    { href: '/settings', label: 'Account settings' },
  ],
  admin: [
    { href: '/admin', label: 'Administration overview' },
    { href: '/admin/verifications', label: 'Tutor verification' },
    { href: '/admin/reports', label: 'Content reports' },
    { href: '/admin/audit', label: 'Audit trail' },
    { href: '/admin/security', label: 'Security checklist' },
    { href: '/settings', label: 'Account settings' },
  ],
}

function initials(fullName: string) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function formatMemberSince(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not available'
  return new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(date)
}

export function AccountPage() {
  const { profile, role, user, signOut, isEmailVerified, refreshProfile } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  useDocumentMeta({
    title: 'Your Account',
    description: 'Your TutorConnect account details, role, verification status, and workspace shortcuts.',
    noIndex: true,
  })

  if (!profile || !role) return null

  const firstName = profile.full_name.split(/\s+/)[0] || 'there'

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
    } catch {
      toast.error('Could not sign out. Refresh the page and try again.')
      setSigningOut(false)
    }
  }

  async function resendVerification() {
    try {
      const { resendVerificationEmail } = await import('@/lib/supabase/auth')
      const result = await resendVerificationEmail(user?.email ?? '')
      if (result.error) throw result.error
      toast.success('Verification email requested. Check the inbox for this account.')
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not request another verification email.',
      )
    }
  }

  return (
    <>
      <PageIntro
        eyebrow="Your account"
        title={
          <>
            Hello, {firstName}.{' '}
            <span className="block text-gradient">Your workspace is ready.</span>
          </>
        }
        description="Your profile, role, and verification status live in the database — never in editable metadata."
        actions={
          <>
            <Button asChild variant="gradient">
              <Link to={role === 'admin' ? '/admin' : `/${role}`}>
                <LayoutDashboard aria-hidden="true" />
                Open workspace
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
            >
              <LogOut aria-hidden="true" />
              {signingOut ? 'Signing out…' : 'Sign out'}
            </Button>
          </>
        }
      />

      <section className="border-b border-border/60 py-12 sm:py-16">
        <Container>
          <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-[2rem] border border-border/80 bg-white p-6 shadow-soft sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient font-display text-xl font-extrabold text-white shadow-glow">
                  {initials(profile.full_name) || <UserRound aria-hidden="true" />}
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-brand-ink">
                    {profile.full_name}
                  </h2>
                  <p className="mt-1 truncate text-sm text-muted-foreground">{user?.email}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge variant={roleBadgeVariant[role]}>{roleLabels[role]}</Badge>
                    <Badge variant={isEmailVerified ? 'success' : 'warning'}>
                      <MailCheck aria-hidden="true" />
                      {isEmailVerified ? 'Email verified' : 'Email not verified'}
                    </Badge>
                  </div>
                </div>
              </div>

              <dl className="mt-8 grid gap-4 border-t border-border/70 pt-6 sm:grid-cols-2">
                <div>
                  <dt className="text-[10px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
                    Account status
                  </dt>
                  <dd className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-brand-ink capitalize">
                    <ShieldCheck className="size-4 text-green-600" aria-hidden="true" />
                    {profile.account_status}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
                    Member since
                  </dt>
                  <dd className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-brand-ink">
                    <CalendarDays className="size-4 text-brand-violet" aria-hidden="true" />
                    {formatMemberSince(profile.created_at)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
                    Timezone
                  </dt>
                  <dd className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-brand-ink">
                    <Clock3 className="size-4 text-brand-violet" aria-hidden="true" />
                    {profile.timezone}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
                    Email confirmation
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-semibold text-brand-ink">
                    {isEmailVerified ? 'Confirmed' : 'Not confirmed'}
                    {!isEmailVerified ? (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-[10px]"
                          onClick={() => void resendVerification()}
                        >
                          Resend email
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[10px]"
                          onClick={() => void refreshProfile()}
                        >
                          Refresh status
                        </Button>
                      </>
                    ) : null}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-[2rem] border border-border/80 bg-white p-6 shadow-soft sm:p-8">
              <h2 className="font-display text-xl font-extrabold tracking-tight text-brand-ink">
                Your workspace
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Jump straight to the tools available to your {roleLabels[role].toLowerCase()} account.
              </p>

              <ul className="mt-6 space-y-2">
                {workspaceLinks[role].map((link) => (
                  <li key={link.href}>
                    <Link
                      to={link.href}
                      className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2.5 text-sm font-semibold text-brand-ink transition-colors hover:border-brand-lavender hover:text-brand-violet"
                    >
                      {link.label}
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="mt-6 border-t border-border/70 pt-4">
                <Button asChild variant="ghost" size="sm">
                  <Link to="/how-it-works">How TutorConnect works</Link>
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}

export default AccountPage
