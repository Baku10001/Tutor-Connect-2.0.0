import { CheckCircle2, ClipboardCheck, Clock3, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'

import { PageHeading } from '@/components/common/page-heading'
import { StatusNote } from '@/components/common/status-note'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'

const implemented = [
  'Supabase Auth with email verification and PKCE; the service-role key is never shipped to the browser.',
  'Row-level security on profiles, roles, bookings, conversations, messages, materials, assignments, progress, reviews, reports, and classrooms.',
  'Separate student and tutor workspaces guarded by the role stored in the database, not by client-side claims.',
  'The admin role is server-bootstrap only; the browser cannot assign or request it.',
  'Booking conflict prevention uses a PostgreSQL exclusion constraint in addition to application checks.',
  'Storage buckets for avatars, certificates, materials, submissions, and message attachments are private and policy-scoped.',
  'Private contact details are separated from public profile data and are not returned by directory RPCs.',
  'Destructive and moderation actions are recorded in an append-only audit trail.',
  'Meeting links must use https://, and classroom start/end is enforced by database functions with participant checks.',
  'Generated secret scans of the production bundle check for service-role and secret keys.',
]

export function AdminSecurityPage() {
  useDocumentMeta({
    title: 'Security checklist',
    description: 'The implemented TutorConnect security controls and their honest verification status.',
    noIndex: true,
  })

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration"
        title="Security checklist"
        description="What is implemented in the codebase, what has been verified locally, and what still requires a live Supabase project."
        actions={
          <Button asChild variant="outline">
            <Link to="/admin">Back to overview</Link>
          </Button>
        }
      />

      <StatusNote tone="warning" title="Live RLS verification is pending">
        No Supabase project is configured in this environment, so row-level security, email
        delivery, and the authentication flow have not been executed against a live database. Do not
        treat this page as a substitute for an independent security review.
      </StatusNote>

      <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-6">
        <h2 className="flex items-center gap-1.5 font-display text-lg font-extrabold text-brand-ink">
          <CheckCircle2 className="size-4 text-green-600" aria-hidden="true" />
          Implemented controls
        </h2>
        <ul className="mt-4 space-y-3">
          {implemented.map((item) => (
            <li key={item} className="flex gap-2.5 text-xs leading-relaxed text-brand-ink/80">
              <CheckCircle2
                className="mt-0.5 size-3.5 shrink-0 text-green-600"
                aria-hidden="true"
              />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
          <h2 className="flex items-center gap-1.5 font-display text-base font-extrabold text-brand-ink">
            <ClipboardCheck className="size-4 text-brand-violet" aria-hidden="true" />
            Verified locally
          </h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
            <li>TypeScript, ESLint, unit tests, and the production build pass.</li>
            <li>Playwright smoke tests cover public and auth routes in the unconfigured state.</li>
            <li>Responsive checks are run at 320, 390, 768, 1024, and 1440 pixels.</li>
            <li>Client bundles are scanned for accidental secret values before release.</li>
          </ul>
        </section>
        <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
          <h2 className="flex items-center gap-1.5 font-display text-base font-extrabold text-brand-ink">
            <Clock3 className="size-4 text-amber-600" aria-hidden="true" />
            Pending live verification
          </h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
            <li>Apply the nine migrations to a linked Supabase project.</li>
            <li>Execute student, tutor, and admin RLS checks with real accounts.</li>
            <li>Confirm email verification and password recovery delivery through configured SMTP.</li>
            <li>Run two-participant realtime messaging and classroom start/end tests.</li>
            <li>Test audio, video, and screen sharing with the chosen meeting provider.</li>
          </ul>
        </section>
      </div>

      <section className="rounded-[1.75rem] border border-amber-200 bg-amber-50 p-5 text-amber-950">
        <h2 className="flex items-center gap-1.5 font-display text-base font-extrabold">
          <ShieldAlert className="size-4" aria-hidden="true" />
          Before production
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-xs leading-relaxed">
          <li>Apply migrations in order and run the documented RLS verification queries.</li>
          <li>Bootstrap the first administrator server-side, then remove any temporary credentials.</li>
          <li>Configure SMTP and verify real delivery, including password recovery redirects.</li>
          <li>Choose the classroom provider deliberately; the public Jitsi service is a free fallback, not a guarantee.</li>
          <li>Review the audit trail and moderation runbooks with the future operator.</li>
        </ol>
      </section>

      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary">RLS designed</Badge>
        <Badge variant="secondary">Admin server-bootstrap only</Badge>
        <Badge variant="secondary">Private storage</Badge>
        <Badge variant="warning">Live verification pending</Badge>
      </div>
    </div>
  )
}

export default AdminSecurityPage
