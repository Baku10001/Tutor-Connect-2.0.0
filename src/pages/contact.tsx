import { ArrowUpRight, LifeBuoy, Mail, MessageSquareText, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { PageIntro } from '@/components/common/page-intro'
import { PhaseNotice } from '@/components/common/phase-notice'
import { Reveal } from '@/components/common/motion'
import { SectionHeading } from '@/components/common/section-heading'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { useDocumentMeta } from '@/hooks/use-document-meta'

const supportTopics = [
  {
    icon: LifeBuoy,
    title: 'Product & account questions',
    description:
      'Questions about registration, profiles, bookings, or how verification works. Check the FAQ first — it covers the current scope honestly.',
  },
  {
    icon: ShieldCheck,
    title: 'Safety & verification',
    description:
      'Report a profile concern or ask how documents are stored. Safety reports will have a dedicated, private channel before profiles go live.',
  },
  {
    icon: MessageSquareText,
    title: 'Partnerships & feedback',
    description:
      'Suggestions about the marketplace, accessibility feedback, or collaboration enquiries. A monitored inbox is being set up.',
  },
]

export function ContactPage() {
  useDocumentMeta({
    title: 'Contact',
    description:
      'Contact TutorConnect about the product, verification, safety, or feedback. A monitored support inbox is being established before public registration opens.',
  })

  return (
    <>
      <PageIntro
        eyebrow="Contact"
        title={
          <>
            Talk to us.{' '}
            <span className="block text-gradient">Honestly, once we can answer.</span>
          </>
        }
        description="TutorConnect is in its foundation phase. A monitored support inbox and formal response expectations will be published before accounts open — this page explains what is available now."
      />

      <section className="py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
            <Reveal>
              <div>
                <SectionHeading
                  eyebrow="Support topics"
                  title="What we can help with."
                  description="These categories map to real product areas. Where a channel does not exist yet, the answer will say so instead of routing you to a dead address."
                />

                <ul className="mt-8 space-y-4">
                  {supportTopics.map(({ icon: Icon, title, description }) => (
                    <li
                      key={title}
                      className="flex gap-4 rounded-2xl border border-border/80 bg-white p-5 shadow-soft"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-brand-violet">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-display text-sm font-bold text-brand-ink">{title}</h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                          {description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <Mail className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
                  <p className="text-xs leading-relaxed text-amber-900/80">
                    <strong className="font-semibold">No support email is published yet.</strong> A
                    working inbox and response target will be added before registration opens. We
                    will not display an address that nobody monitors.
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="rounded-[2rem] border border-border/80 bg-white p-6 shadow-lift sm:p-8">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.18em] text-brand-violet uppercase">
                      Message preview
                    </p>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-brand-ink">
                      Contact form
                    </h3>
                  </div>
                  <span className="rounded-full border border-border bg-secondary px-2.5 py-1 text-[10px] font-bold tracking-wide text-secondary-foreground uppercase">
                    Not connected
                  </span>
                </div>

                <form
                  className="mt-6 space-y-4"
                  onSubmit={(event) => event.preventDefault()}
                  aria-describedby="contact-form-note"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label htmlFor="contact-name" className="text-xs font-semibold text-brand-ink">
                        Full name
                      </label>
                      <Input id="contact-name" name="name" autoComplete="name" placeholder="Your name" disabled />
                    </div>
                    <div className="space-y-2">
                      <label
                        htmlFor="contact-email"
                        className="text-xs font-semibold text-brand-ink"
                      >
                        Email
                      </label>
                      <Input
                        id="contact-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        disabled
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="contact-topic" className="text-xs font-semibold text-brand-ink">
                      Topic
                    </label>
                    <select
                      id="contact-topic"
                      name="topic"
                      disabled
                      className="h-11 w-full rounded-md border border-input bg-white px-3.5 text-sm text-muted-foreground shadow-inset disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option>Product question</option>
                      <option>Verification or safety</option>
                      <option>Feedback</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="contact-message" className="text-xs font-semibold text-brand-ink">
                      Message
                    </label>
                    <Textarea
                      id="contact-message"
                      name="message"
                      placeholder="What would you like to ask?"
                      disabled
                    />
                  </div>

                  <Button type="submit" variant="gradient" size="lg" className="w-full" disabled>
                    Send message
                    <ArrowUpRight aria-hidden="true" />
                  </Button>

                  <p
                    id="contact-form-note"
                    className="text-center text-[11px] leading-relaxed text-muted-foreground"
                  >
                    This form is a layout preview. Delivery is enabled when the support workflow
                    launches; submissions are not stored or sent today.
                  </p>
                </form>
              </div>
            </Reveal>
          </div>

          <div className="mt-12">
            <PhaseNotice phase="Phase 2" title="Support channel still being connected">
              Account registration is implemented, but this form remains a layout preview and no
              monitored support email is published. Use the FAQ for product questions and keep
              sensitive documents out of email until a monitored channel exists.
            </PhaseNotice>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-border/80 bg-brand-paper p-6 sm:flex-row sm:items-center">
            <p className="text-sm text-muted-foreground">
              Looking for how verification, bookings, or payments work?
            </p>
            <Button asChild variant="outline">
              <Link to="/how-it-works">Read the FAQ</Link>
            </Button>
          </div>
        </Container>
      </section>
    </>
  )
}

export default ContactPage
