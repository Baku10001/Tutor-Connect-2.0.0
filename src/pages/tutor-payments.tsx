import { CreditCard, ExternalLink, ShieldCheck, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'

import { PageHeading } from '@/components/common/page-heading'
import { StatusNote } from '@/components/common/status-note'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function TutorPaymentsPage() {
  useDocumentMeta({
    title: 'Payout guidance',
    description: 'How TutorConnect records agreed lesson value and why it never collects payment.',
    noIndex: true,
  })

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Tutor workspace"
        title="Payments and payouts"
        description="TutorConnect records the agreed session value but does not process payments. This page explains the boundary so no tutor assumes money is held by the platform."
        actions={
          <Button asChild variant="outline">
            <Link to="/tutor/bookings">Open bookings</Link>
          </Button>
        }
      />

      <StatusNote tone="warning" title="TutorConnect is not a payment processor">
        Students and tutors agree lesson fees directly. No card details are collected, no escrow is
        held, and no automatic payout exists in this build. The booking total is a record of the
        agreed rate, not proof of payment.
      </StatusNote>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: Wallet,
            title: 'Agreed value',
            body: 'Each booking stores the hourly rate, duration, travel fee, and computed total at the moment the request is created. Later price edits never change an existing booking.',
          },
          {
            icon: CreditCard,
            title: 'Direct settlement',
            body: 'Use the method you and the student agree on. Keep receipts for your own records. Never ask a student to share card numbers or one-time codes.',
          },
          {
            icon: ShieldCheck,
            title: 'Disputes',
            body: 'If a session did not happen as agreed, cancel or reschedule inside TutorConnect so the history reflects it. Use the report flow for safety concerns.',
          },
        ].map(({ icon: Icon, title, body }) => (
          <section
            key={title}
            className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-brand-violet">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <h2 className="mt-3 font-display text-base font-extrabold text-brand-ink">{title}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{body}</p>
          </section>
        ))}
      </div>

      <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7">
        <h2 className="font-display text-xl font-extrabold text-brand-ink">Recommended practice</h2>
        <ol className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
          {[
            'State the fee and cancellation expectations in your own words before the first session.',
            'Keep in-person payments to a safe public place and avoid carrying large amounts.',
            'Record the real session outcome in TutorConnect so reviews and progress stay accurate.',
            'Never publish bank details, wallet IDs, or private addresses on your public profile.',
          ].map((item, index) => (
            <li key={item} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-bold text-brand-violet">
                {index + 1}
              </span>
              {item}
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">
          <Badge variant="secondary">No card collection</Badge>
          <Badge variant="secondary">No escrow</Badge>
          <Badge variant="secondary">No automatic payout</Badge>
          <Button asChild variant="ghost" size="sm" className="ml-auto">
            <Link to="/terms">
              Read the terms
              <ExternalLink aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>
    </div>
  )
}

export default TutorPaymentsPage
