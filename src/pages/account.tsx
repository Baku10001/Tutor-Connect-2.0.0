import { CalendarDays, Clock3, LogOut, MailCheck, ShieldCheck, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { Container } from '@/components/common/container'
import { PageIntro } from '@/components/common/page-intro'
import { PhaseNotice } from '@/components/common/phase-notice'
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
  const { profile, role, user, signOut, isEmailVerified } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  useDocumentMeta({
    title: 'Your Account',
    description: 'Your TutorConnect account details and verification status.',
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

  return (
    <>
      <PageIntro
        eyebrow="Your account"
        title={
          <>
            Hello, {firstName}.{' '}
            <span className="block text-gradient">Your place is secure.</span>
          </>
        }
        description="Phase 2 brings real accounts to TutorConnect. Your profile, verification, and role live in the database — never in editable metadata."
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
          >
            <LogOut aria-hidden="true" />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </Button>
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
                    <Badge variant="success">
                      <MailCheck aria-hidden="true" />
                      Email verified
                    </Badge>
                  </div>
                </div>
              </div>

              <dl className="mt-8 grid gap-4 border-t border-border/70 pt-6 sm:grid-cols-2">
                <div>
                  <dt className="text-[10px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
                    Account status
                  </dt>
                  <dd className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-brand-ink">
                    <ShieldCheck className="size-4 text-green-600" aria-hidden="true" />
                    Active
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
                    Email
                  </dt>
                  <dd className="mt-1.5 truncate text-sm font-semibold text-brand-ink">
                    {isEmailVerified ? 'Confirmed' : 'Not confirmed'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-[2rem] border border-border/80 bg-white p-6 shadow-soft sm:p-8">
              <h2 className="font-display text-xl font-extrabold tracking-tight text-brand-ink">
                What unlocks next
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                This account home is intentionally small. The product grows in phases, and no
                dashboard is shown before its data exists.
              </p>

              <ul className="mt-6 space-y-4">
                {[
                  role === 'tutor'
                    ? 'Tutor onboarding: profile, qualifications, subjects, rates, and availability.'
                    : 'Tutor discovery and verified profiles.',
                  'Booking requests, availability, and session history.',
                  'Messages, materials, and progress records.',
                  role === 'admin'
                    ? 'Administration and verification queues.'
                    : 'Reviews only after completed sessions.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-brand-ink/75">
                    <span
                      className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-violet"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild variant="outline" size="sm">
                  <Link to="/how-it-works">How TutorConnect works</Link>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/find-tutors">Tutor directory preview</Link>
                </Button>
              </div>
            </div>
          </div>

          <PhaseNotice phase="Phase 2" title="Accounts are in place. The rest follows deliberately." className="mt-6">
            Dashboards, bookings, messaging, materials, and administration are built in later
            phases. Until then, this page shows only real account data and the next honest step.
          </PhaseNotice>
        </Container>
      </section>
    </>
  )
}

export default AccountPage
