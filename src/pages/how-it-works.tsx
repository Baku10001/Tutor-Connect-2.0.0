import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarCheck2,
  CalendarClock,
  CircleSlash,
  ClipboardCheck,
  FileCheck2,
  Globe2,
  GraduationCap,
  LockKeyhole,
  ShieldCheck,
  UserRoundCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { PageIntro } from '@/components/common/page-intro'
import { Reveal } from '@/components/common/motion'
import { SectionHeading } from '@/components/common/section-heading'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { howItWorksFaqs } from '@/content/faqs'
import { studentJourney, tutorJourney, type JourneyStep } from '@/content/journeys'
import { useDocumentMeta } from '@/hooks/use-document-meta'

const bookingLifecycle = [
  {
    icon: CalendarClock,
    title: 'Requested',
    description:
      'The student chooses a tutor, subject, level, mode, time, and duration. The server recalculates the price from the tutor’s current rate.',
  },
  {
    icon: ClipboardCheck,
    title: 'Under review',
    description:
      'The request waits for the tutor. Only one active request can hold a given tutor slot, and the student’s own schedule is checked too.',
  },
  {
    icon: CalendarCheck2,
    title: 'Accepted',
    description:
      'The tutor accepts, the session is confirmed, and the agreed price and time are preserved on the booking even if rates change later.',
  },
  {
    icon: CircleSlash,
    title: 'Declined or cancelled',
    description:
      'A decline closes the request and releases the slot. Cancellation rules are explicit, recorded, and visible to both participants.',
  },
  {
    icon: BadgeCheck,
    title: 'Completed',
    description:
      'After the session, the student can leave one review tied to that booking. Completed sessions become part of the learning history.',
  },
]

const verificationSteps = [
  {
    step: '01',
    icon: UserRoundCheck,
    title: 'Build a complete profile',
    description:
      'Name, photo, biography, subjects, education levels, teaching modes, rates, and availability. Nothing is published from a draft.',
  },
  {
    step: '02',
    icon: FileCheck2,
    title: 'Submit qualifications privately',
    description:
      'Certificates are uploaded to private storage and attached to the application. They are never exposed on the public profile.',
  },
  {
    step: '03',
    icon: ShieldCheck,
    title: 'Manual admin review',
    description:
      'An administrator checks the submission and approves or rejects it. Only an approved, complete profile can be published.',
  },
  {
    step: '04',
    icon: Globe2,
    title: 'Publish and teach',
    description:
      'Approved tutors can appear in search, receive booking requests, message students, and manage their availability.',
  },
]

function JourneyList({ steps }: { steps: JourneyStep[] }) {
  return (
    <ol className="grid gap-x-10 gap-y-0 rounded-xl border border-border bg-white px-5 sm:px-6 lg:grid-cols-2">
      {steps.map((step, index) => {
        const Icon = step.icon
        return (
          <li key={step.title} className="border-b border-border py-5 last:border-b-0 lg:[&:nth-last-child(-n+2)]:border-b-0">
            <div className="flex gap-4">
              <span className="mt-0.5 font-display text-sm font-bold text-muted-foreground">
                {index + 1}.
              </span>
              <div>
                <h3 className="flex items-center gap-2 font-display text-base font-bold tracking-tight text-brand-ink">
                  <Icon className="size-4 text-brand-ocean" aria-hidden="true" />
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function HowItWorksPage() {
  useDocumentMeta({
    title: 'How It Works',
    description:
      'Understand the TutorConnect journey for students and tutors, how bookings move through their lifecycle, and how profile verification works.',
  })

  return (
    <>
      <PageIntro
        eyebrow="How it works"
        title={
          <>
            Clear steps.{' '}
            <span className="block">No mystery workflow.</span>
          </>
        }
        description="TutorConnect separates discovery, booking, and learning into explicit states. You always know what happens next, who needs to act, and what the platform records."
        actions={
          <>
            <Button asChild variant="default">
              <Link to="/register">
                Create an account
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/become-a-tutor">For tutors</Link>
            </Button>
          </>
        }
      />

      <section className="py-16 sm:py-20 lg:py-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Choose your path"
              title="Two journeys, one platform."
              description="Students and tutors see different tools, but every action runs through the same booking and verification model."
            />
          </Reveal>

          <Tabs defaultValue="student" className="mt-9">
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="student">
                <GraduationCap aria-hidden="true" />
                For students
              </TabsTrigger>
              <TabsTrigger value="tutor">
                <ShieldCheck aria-hidden="true" />
                For tutors
              </TabsTrigger>
            </TabsList>

            <TabsContent value="student">
              <JourneyList steps={studentJourney} />
            </TabsContent>
            <TabsContent value="tutor">
              <JourneyList steps={tutorJourney} />
            </TabsContent>
          </Tabs>
        </Container>
      </section>

      <section className="border-y border-border/60 bg-secondary/40 py-16 sm:py-20 lg:py-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Booking lifecycle"
              title="Every request has a state."
              description="Bookings are not free-text calendar entries. They move through a defined lifecycle, and the database prevents overlapping active sessions for both participants."
            />
          </Reveal>

          <ol className="mt-9 grid gap-0 overflow-hidden rounded-xl border border-border bg-white lg:grid-cols-5">
            {bookingLifecycle.map(({ icon: Icon, title, description }, index) => (
              <li key={title} className="flex flex-col border-b border-border p-5 last:border-b-0 lg:border-r lg:border-b-0 lg:last:border-r-0">
                <span className="font-display text-sm font-bold text-muted-foreground">
                  {index + 1}.
                </span>
                <h3 className="mt-2 flex items-center gap-1.5 font-display text-base font-bold text-brand-ink">
                  <Icon className="size-4 text-brand-ocean" aria-hidden="true" />
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </li>
            ))}
          </ol>

        </Container>
      </section>

      <section id="verification" className="scroll-mt-28 py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <Reveal>
              <div className="lg:sticky lg:top-28">
                <SectionHeading
                  eyebrow="Verification"
                  title="A profile earns its place."
                  description="Verification is manual, deliberate, and privacy-conscious. It is the reason a TutorConnect listing is worth trusting."
                />
                <div className="mt-7 flex items-start gap-3 rounded-xl border border-border/70 bg-brand-paper p-4">
                  <LockKeyhole
                    className="mt-0.5 size-4 shrink-0 text-brand-ocean"
                    aria-hidden="true"
                  />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Certificates and verification documents live in private storage. Public profiles
                    show that verification was completed, not the documents themselves.
                  </p>
                </div>
                <div className="mt-6">
                  <Button asChild variant="default">
                    <Link to="/become-a-tutor">
                      Start your application
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            </Reveal>

            <ol className="divide-y divide-border rounded-xl border border-border bg-white px-5 sm:px-6">
              {verificationSteps.map(({ step, icon: Icon, title, description }) => (
                <li key={step} className="flex gap-4 py-5">
                  <span className="mt-0.5 font-display text-sm font-bold text-muted-foreground">
                    {Number(step)}.
                  </span>
                  <div>
                    <h3 className="flex items-center gap-2 font-display text-base font-bold tracking-tight text-brand-ink">
                      <Icon className="size-4 text-brand-ocean" aria-hidden="true" />
                      {title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      <section className="border-t border-border/60 bg-brand-sky/60 py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <Reveal>
              <SectionHeading
                eyebrow="Questions"
                title="The answers we can give today."
                description="No invented policies. Where a product decision is still open, the answer says so."
              />
            </Reveal>
            <Reveal delay={0.08}>
              <Accordion type="single" collapsible className="rounded-xl border border-border bg-white px-5 sm:px-6">
                {howItWorksFaqs.map((faq) => (
                  <AccordionItem key={faq.question} value={faq.question}>
                    <AccordionTrigger>{faq.question}</AccordionTrigger>
                    <AccordionContent>{faq.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Reveal>
          </div>
        </Container>
      </section>
    </>
  )
}

export default HowItWorksPage
