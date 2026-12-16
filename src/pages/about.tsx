import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Code2,
  Compass,
  HeartHandshake,
  LockKeyhole,
  MapPinned,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { PageIntro } from '@/components/common/page-intro'
import { Reveal } from '@/components/common/motion'
import { SectionHeading } from '@/components/common/section-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'

const principles = [
  {
    icon: ShieldCheck,
    title: 'Verification before visibility',
    description:
      'A tutor profile is published only after a complete application and manual review. Nothing goes live automatically.',
  },
  {
    icon: Compass,
    title: 'Two real learning modes',
    description:
      'Online and face-to-face teaching are independent services with their own rates, availability, and location rules.',
  },
  {
    icon: HeartHandshake,
    title: 'Honest signals only',
    description:
      'No invented tutors, reviews, ratings, or activity metrics. Empty states stay empty until real activity exists.',
  },
  {
    icon: LockKeyhole,
    title: 'Private by design',
    description:
      'Certificates, contact details, and verification documents are protected. Public profiles show only what students need.',
  },
  {
    icon: Scale,
    title: 'Clear state, clear rules',
    description:
      'Bookings move through explicit statuses. Both participants can see what happened and what happens next.',
  },
  {
    icon: Code2,
    title: 'Sustainable foundation',
    description:
      'Built on free-tier and open-source infrastructure, with limits documented instead of hidden.',
  },
]

const builtToday = [
  'Student and tutor accounts with role-aware workspaces and settings.',
  'Verified tutor profiles, public search, favourites, and manual credential review.',
  'Booking requests, rescheduling, messaging, reviews, and learning tools.',
  'Administrative workflows for verification, moderation, reports, and account management.',
]

export function AboutPage() {
  useDocumentMeta({
    title: 'About',
    description:
      'TutorConnect is a verification-first tutoring marketplace for online and in-person learning. Read the principles behind the product and its development status.',
  })

  return (
    <>
      <PageIntro
        eyebrow="About TutorConnect"
        title={
          <>
            A tutoring marketplace{' '}
            <span className="block text-gradient">built on trust.</span>
          </>
        }
        description="TutorConnect helps students find and work with tutors for online or in-person learning. The product is verification-first, privacy-conscious, and still in development."
        actions={
          <>
            <Button asChild variant="gradient">
              <Link to="/how-it-works">
                How it works
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/contact">Contact the project</Link>
            </Button>
          </>
        }
      />

      <section className="py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <Reveal>
              <div className="max-w-xl">
                <SectionHeading
                  eyebrow="Why this exists"
                  title="The right tutor should not be a guessing game."
                  description="Most tutoring searches start with scattered recommendations, unclear qualifications, and pricing that changes at the last minute. TutorConnect brings the profile, the format, the rate, and the request into one workflow."
                />
                <p className="mt-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  The marketplace treats online and in-person tutoring as distinct services. A
                  tutor can offer either or both, with independent prices and availability, so
                  students compare like with like instead of parsing a single blended listing.
                </p>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Trust comes from process: qualifications are reviewed before publishing,
                  certificates stay private, and reviews require a completed booking. No profile
                  skips the queue.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="relative isolate overflow-hidden rounded-[2rem] border border-border/80 bg-brand-navy p-7 text-white shadow-lift sm:p-9">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -z-10"
                >
                  <div className="absolute -top-24 -right-24 size-64 rounded-full bg-brand-violet/35 blur-3xl" />
                  <div className="absolute -bottom-24 -left-20 size-64 rounded-full bg-brand-cyan/20 blur-3xl" />
                  <div className="absolute inset-0 bg-grid-dark opacity-40" />
                </div>

                <Badge variant="inverse">
                  <Sparkles aria-hidden="true" />
                  Product principles
                </Badge>

                <div className="mt-6 space-y-5">
                  {principles.slice(0, 3).map(({ icon: Icon, title, description }) => (
                    <div key={title} className="flex gap-3.5">
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-brand-lavender">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-white">{title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-white/55">{description}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-7 rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="text-[10px] font-bold tracking-[0.18em] text-white/60 uppercase">
                    The standard
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">
                    If we cannot show it truthfully, we do not show it at all.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      <section id="trust" className="scroll-mt-28 border-y border-border/60 bg-brand-lavender-soft/60 py-16 sm:py-20 lg:py-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Trust principles"
              title="What we will not fake."
              description="A marketplace earns trust by refusing shortcuts. These principles apply to every phase, including this foundation."
              align="center"
            />
          </Reveal>

          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {principles.map(({ icon: Icon, title, description }, index) => (
              <Reveal key={title} delay={index * 0.04} className="h-full">
                <div className="flex h-full flex-col rounded-2xl border border-border/80 bg-white p-5 shadow-soft">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-brand-violet">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-sm font-bold text-brand-ink">{title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <Reveal>
              <div>
                <SectionHeading
                  eyebrow="Project status"
                  title="A working product in development."
                  description="The application includes account, tutor discovery, booking, messaging, learning, and administration workflows. This development deployment is paused from public promotion while security and booking changes are rolled out; legal and support readiness also remain in progress."
                />
                <ul className="mt-8 space-y-3">
                  {builtToday.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-relaxed text-brand-ink/80">
                      <BadgeCheck
                        className="mt-0.5 size-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="space-y-4">
                <div className="rounded-2xl border border-brand-blue/20 bg-blue-50/75 p-5 text-sm leading-relaxed text-blue-950/80">
                  <h3 className="font-display font-bold text-blue-950">Development deployment status</h3>
                  <p className="mt-1.5">
                    Core product flows are implemented in the application. Public promotion and
                    redeployment remain paused until the new database safeguards are applied and
                    verified. This is not a production service, and the legal and support details
                    still need review.
                  </p>
                </div>

                <div className="rounded-2xl border border-border/80 bg-white p-6 shadow-soft">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-brand-violet">
                      <Building2 className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-display text-sm font-bold text-brand-ink">
                        Who runs TutorConnect?
                      </p>
                      <p className="text-xs text-muted-foreground">
                        A small, independent product project.
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                    Company registration, support hours, and a formal contact address have not been
                    published yet. The contact page explains what can be answered today and avoids
                    inventing details that do not exist.
                  </p>
                  <Link
                    to="/contact"
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-violet hover:underline"
                  >
                    Read the contact page
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="flex flex-wrap gap-3 rounded-2xl border border-border/80 bg-white p-6 shadow-soft">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-brand-violet">
                    <MapPinned className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-brand-ink">
                      Where is in-person learning available?
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Service-area coverage depends on verified tutors. No region is promised before
                      tutors exist there. Exact addresses are never shown publicly.
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="pb-16 sm:pb-20">
        <Container>
          <div className="flex flex-col gap-6 rounded-[2rem] border border-border/80 bg-white p-7 shadow-soft sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-brand-ink sm:text-3xl">
                Want to teach with us?
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                Tutor applications will open with onboarding. The standards are published now, so
                you can prepare before the form exists.
              </p>
            </div>
            <Button asChild variant="gradient" size="lg" className="w-fit shrink-0">
              <Link to="/become-a-tutor">
                Become a tutor
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </Container>
      </section>
    </>
  )
}

export default AboutPage
