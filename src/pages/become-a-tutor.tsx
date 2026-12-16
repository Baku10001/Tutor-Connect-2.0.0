import {
  ArrowUpRight,
  BadgeDollarSign,
  CalendarClock,
  Check,
  FileCheck2,
  Globe2,
  GraduationCap,
  HeartHandshake,
  Inbox,
  LineChart,
  MapPin,
  MonitorSmartphone,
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { tutorFaqs } from '@/content/faqs'
import { useDocumentMeta } from '@/hooks/use-document-meta'

const requirements = [
  'A profile photo and a clear biography.',
  'At least one qualification and one certificate file.',
  'The subjects and education levels you teach.',
  'Online, in-person, or both — with a rate for each mode.',
  'Weekly availability in your own timezone.',
  'A completed verification review before publishing.',
]

const tools = [
  {
    icon: BadgeDollarSign,
    title: 'Independent rates',
    description: 'Set separate online and face-to-face prices, durations, and travel options.',
  },
  {
    icon: CalendarClock,
    title: 'Availability control',
    description: 'Publish recurring weekly slots, block time, and review requests before accepting.',
  },
  {
    icon: Inbox,
    title: 'Request inbox',
    description: 'Accept, decline, or propose a reschedule without losing the booking history.',
  },
  {
    icon: LineChart,
    title: 'Teaching workspace',
    description: 'Share materials, assign work, and record progress for each student.',
  },
  {
    icon: Globe2,
    title: 'Online sessions',
    description: 'Meet through an external video link while keeping the schedule in one place.',
  },
  {
    icon: MapPin,
    title: 'Local learning',
    description: 'Offer in-person teaching by service area, with student or tutor travel options.',
  },
]

const journey = [
  {
    icon: UserRoundCheck,
    title: 'Apply',
    description: 'Complete your professional profile and submit your qualifications.',
  },
  {
    icon: ShieldCheck,
    title: 'Get verified',
    description: 'An administrator reviews your submission. Documents stay private.',
  },
  {
    icon: Globe2,
    title: 'Publish',
    description: 'Set your services and availability, then become visible to students.',
  },
  {
    icon: HeartHandshake,
    title: 'Teach',
    description: 'Accept requests, run sessions, and keep learning support in one place.',
  },
]

export function BecomeTutorPage() {
  useDocumentMeta({
    title: 'Become a Tutor',
    description:
      'Join TutorConnect as a tutor. Build a verified profile, set your own rates and availability, and teach online, in person, or both.',
  })

  return (
    <>
      <PageIntro
        eyebrow="For tutors"
        title={
          <>
            Teach what you love.{' '}
            <span className="block text-gradient">Reach students everywhere.</span>
          </>
        }
        description="TutorConnect gives you a professional profile, independent pricing, and a booking workflow that respects your schedule. Verification keeps the marketplace honest — and your certificates private."
        actions={
          <>
            <Button asChild variant="gradient">
              <Link to="/register/tutor">
                Start your application
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/how-it-works#verification">How verification works</Link>
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: MonitorSmartphone, label: 'Online, in person, or both' },
            { icon: BadgeDollarSign, label: 'You set your own rates' },
            { icon: CalendarClock, label: 'You control your availability' },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-3 rounded-xl border border-white/80 bg-white/75 px-4 py-3 text-xs font-semibold text-brand-ink shadow-sm backdrop-blur-sm"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-brand-violet">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              {label}
            </div>
          ))}
        </div>
      </PageIntro>

      <section className="py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <Reveal>
              <SectionHeading
                eyebrow="Requirements"
                title="A complete application, not a blank page."
                description="Students should be able to judge your experience before they book. These requirements exist to make every listing genuinely useful."
              />

              <ul className="mt-8 space-y-3.5">
                {requirements.map((requirement) => (
                  <li key={requirement} className="flex items-start gap-3 text-sm text-brand-ink/80">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-secondary text-brand-violet">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                    {requirement}
                  </li>
                ))}
              </ul>

              <div className="mt-8 rounded-2xl border border-brand-blue/20 bg-blue-50/75 p-5 text-sm leading-relaxed text-blue-950/80">
                <h3 className="font-display font-bold text-blue-950">Apply through your tutor workspace</h3>
                <p className="mt-1.5">
                  Create a tutor account, complete your profile and credentials, then submit it for
                  manual review. Approval is required before your profile can be published.
                </p>
                <Button asChild variant="outline" size="sm" className="mt-4">
                  <Link to="/register/tutor">Create a tutor account</Link>
                </Button>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="relative isolate overflow-hidden rounded-[2rem] border border-border/80 bg-white p-6 shadow-lift sm:p-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-20 size-52 rounded-full bg-brand-lavender/25 blur-3xl"
                />
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.18em] text-brand-violet uppercase">
                      Your profile
                    </p>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-brand-ink">
                      What students will see
                    </h3>
                  </div>
                  <Badge variant="secondary">
                    <FileCheck2 aria-hidden="true" />
                    Reviewed
                  </Badge>
                </div>

                <div className="mt-6 space-y-4">
                  {[
                    { label: 'Photo & biography', value: 'Public' },
                    { label: 'Subjects & levels', value: 'Public' },
                    { label: 'Teaching modes & rates', value: 'Public' },
                    { label: 'Availability', value: 'Public' },
                    { label: 'Verification status', value: 'Public badge' },
                    { label: 'Certificates & documents', value: 'Private' },
                  ].map(({ label, value }) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-4 border-b border-border/60 pb-3.5 text-sm last:border-0 last:pb-0"
                    >
                      <span className="text-muted-foreground">{label}</span>
                      <span
                        className={
                          value === 'Private'
                            ? 'flex items-center gap-1.5 text-xs font-bold text-brand-navy'
                            : 'flex items-center gap-1.5 text-xs font-bold text-success'
                        }
                      >
                        {value === 'Private' ? (
                          <ShieldCheck className="size-3.5" aria-hidden="true" />
                        ) : (
                          <Check className="size-3.5" aria-hidden="true" />
                        )}
                        {value}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
                  Service areas are shown — never a tutor’s home address. Exact in-person locations
                  are agreed privately between the student and tutor.
                </p>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="border-y border-border/60 bg-brand-navy py-16 text-white sm:py-20 lg:py-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Your tools"
              title="Everything the teaching side needs."
              description="Rates, availability, requests, and learning support are part of the tutor workspace — not bolted-on afterthoughts."
              tone="dark"
            />
          </Reveal>

          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map(({ icon: Icon, title, description }, index) => (
              <Reveal key={title} delay={index * 0.04} className="h-full">
                <div className="flex h-full gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-brand-lavender">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-sm font-bold text-white">{title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/55">{description}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <Reveal>
              <SectionHeading
                eyebrow="From application to first lesson"
                title="Four deliberate steps."
                description="Manual review is not a bottleneck we hide. It is the quality bar that makes a verified profile meaningful."
              />
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild variant="gradient">
                  <Link to="/register/tutor">
                    Apply to teach
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/about">Meet the project</Link>
                </Button>
              </div>
            </Reveal>

            <ol className="space-y-4">
              {journey.map(({ icon: Icon, title, description }, index) => (
                <Reveal key={title} delay={index * 0.06}>
                  <li className="flex items-center gap-4 rounded-2xl border border-border/80 bg-white p-5 shadow-soft">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-brand-violet">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-display text-sm font-bold text-brand-ink">{title}</h3>
                        <span className="font-display text-xs font-bold tracking-widest text-brand-lavender">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {description}
                      </p>
                    </div>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      <section className="border-t border-border/60 bg-secondary/40 py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <Reveal>
              <SectionHeading
                eyebrow="Tutor questions"
                title="The practical details."
                description="Honest answers about pricing, verification, payments, and the current scope."
              />
            </Reveal>
            <Reveal delay={0.08}>
              <Accordion type="single" collapsible className="rounded-2xl border border-border/80 bg-white px-5 shadow-soft sm:px-6">
                {tutorFaqs.map((faq) => (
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

      <section className="py-16 sm:py-20">
        <Container>
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-brand-gradient p-8 text-white shadow-glow sm:p-12 lg:p-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-grid-dark opacity-30"
            />
            <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] uppercase">
                  <GraduationCap className="size-4" aria-hidden="true" />
                  Free to join
                </div>
                <h2 className="mt-4 max-w-2xl font-display text-3xl leading-[1.02] font-extrabold tracking-[-0.04em] sm:text-4xl">
                  Ready to build a tutoring profile that means something?
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">
                  Applications open when tutor onboarding launches. Until then, review the
                  verification process and prepare your qualifications.
                </p>
              </div>
              <Button
                asChild
                size="lg"
                className="w-fit bg-white text-brand-navy shadow-lift hover:bg-brand-lavender-soft"
              >
                <Link to="/register/tutor">
                  Start your application
                  <ArrowUpRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}

export default BecomeTutorPage
