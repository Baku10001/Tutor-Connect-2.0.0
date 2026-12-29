import { ArrowUpRight, LifeBuoy, Mail, MessageSquareText, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { PageIntro } from '@/components/common/page-intro'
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
      'Questions about registration, profiles, bookings, or how verification works. Check the FAQ first because it covers the current scope honestly.',
  },
  {
    icon: ShieldCheck,
    title: 'Safety & verification',
    description:
      'Use the in-product reporting controls for profile or content concerns. A monitored support email is not published yet.',
  },
  {
    icon: MessageSquareText,
    title: 'Partnerships & feedback',
    description:
      'Suggestions about the marketplace, accessibility feedback, or collaboration enquiries. No monitored inbox is currently published.',
  },
]

export function ContactPage() {
  useDocumentMeta({
    title: 'Contact',
    description:
      'Contact TutorConnect about the product, verification, safety, or feedback. No monitored support inbox is currently published.',
  })

  return (
    <>
      <PageIntro
        eyebrow="Contact"
        title={
          <>
            Contact the project.{' '}
            <span className="block">Know what is monitored.</span>
          </>
        }
        description="The product has in-app reporting, but a monitored support inbox and formal response expectations are not published yet."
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

                <ul className="mt-8 divide-y divide-border border-y border-border">
                  {supportTopics.map(({ icon: Icon, title, description }) => (
                    <li key={title} className="flex gap-3 py-5">
                      <Icon className="mt-0.5 size-5 shrink-0 text-brand-ocean" aria-hidden="true" />
                      <div>
                        <h3 className="font-display text-base font-bold text-brand-ink">{title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          {description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <Mail className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
                  <p className="text-sm leading-relaxed text-amber-900/80">
                    <strong className="font-semibold">No support email is published yet.</strong> A
                    working inbox and response target have not been published. We will not display
                    an address that nobody monitors.
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="rounded-xl border border-border bg-white p-6 shadow-soft sm:p-8">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-brand-ink">Contact form</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Message preview</p>
                  </div>
                  <span className="rounded-md border border-border bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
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
                      <label htmlFor="contact-name" className="text-sm font-semibold text-brand-ink">
                        Full name
                      </label>
                      <Input id="contact-name" name="name" autoComplete="name" placeholder="Your name" disabled />
                    </div>
                    <div className="space-y-2">
                      <label
                        htmlFor="contact-email"
                        className="text-sm font-semibold text-brand-ink"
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
                    <label htmlFor="contact-topic" className="text-sm font-semibold text-brand-ink">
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
                    <label htmlFor="contact-message" className="text-sm font-semibold text-brand-ink">
                      Message
                    </label>
                    <Textarea
                      id="contact-message"
                      name="message"
                      placeholder="What would you like to ask?"
                      disabled
                    />
                  </div>

                  <Button type="submit" variant="default" size="lg" className="w-full" disabled>
                    Send message
                    <ArrowUpRight aria-hidden="true" />
                  </Button>

                  <p
                    id="contact-form-note"
                    className="text-center text-sm leading-relaxed text-muted-foreground"
                  >
                    This form is a layout preview. Delivery is enabled when the support workflow
                    launches; submissions are not stored or sent today.
                  </p>
                </form>
              </div>
            </Reveal>
          </div>

          <div className="mt-12 rounded-xl border border-brand-ocean/20 bg-brand-sky p-5 text-sm leading-relaxed text-brand-deep">
            <h2 className="font-display font-bold text-brand-deep">Support status</h2>
            <p className="mt-1.5">
              The form above is a non-submitting preview. No support email is monitored. Use in-app
              reporting for safety or content concerns, and do not send sensitive documents by email.
            </p>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-white p-6 sm:flex-row sm:items-center">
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
