import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpenCheck,
  SearchCheck,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { Reveal } from '@/components/common/motion'
import { SectionHeading } from '@/components/common/section-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const verificationPoints = [
  {
    icon: BadgeCheck,
    title: 'Qualifications reviewed',
    description: 'Certificates are uploaded privately and checked by an administrator.',
  },
  {
    icon: BookOpenCheck,
    title: 'Subjects and levels confirmed',
    description: 'Tutors state exactly what they teach and which education levels they support.',
  },
  {
    icon: Wallet,
    title: 'Rates set by the tutor',
    description: 'Online and in-person prices are configured independently by each tutor.',
  },
  {
    icon: SearchCheck,
    title: 'Published only after approval',
    description: 'A profile appears in search only when it is verified, complete, and published.',
  },
]

export function FeaturedTutors() {
  return (
    <section className="border-y border-border/60 bg-secondary/45 py-20 sm:py-24 lg:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Featured tutors"
            title="Real tutors. Reviewed profiles. No invented listings."
            description="A featured card should mean something. TutorConnect only lists profiles after a manual verification review, so this space stays honest until there are real tutors to show."
          />
        </Reveal>

        <Reveal delay={0.08}>
          <div className="mt-10 grid overflow-hidden rounded-[2rem] border border-border/80 bg-white shadow-lift lg:mt-14 lg:grid-cols-[1.08fr_0.92fr]">
            <div className="flex flex-col p-7 sm:p-10 lg:p-12">
              <Badge variant="secondary">
                <ShieldCheck aria-hidden="true" />
                Verification-first marketplace
              </Badge>

              <h3 className="mt-5 max-w-lg font-display text-[clamp(1.8rem,3vw,2.6rem)] leading-[1.04] font-extrabold tracking-[-0.04em] text-brand-ink">
                The first featured profile will be a real person.
              </h3>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                No stock photos. No sample tutors. No made-up ratings. When tutor verification
                opens, genuine profiles with reviewed qualifications will appear here — and nowhere
                before that.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild variant="gradient">
                  <Link to="/become-a-tutor">
                    Become a tutor
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/how-it-works#verification">
                    How verification works
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>

              <p className="mt-auto pt-8 text-xs leading-relaxed text-muted-foreground">
                Featured profiles arrive with the marketplace in Phase 3, after authentication and
                tutor onboarding are live.
              </p>
            </div>

            <div className="relative isolate overflow-hidden bg-brand-navy p-7 text-white sm:p-10 lg:p-11">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
                <div className="absolute -top-24 -right-24 size-72 rounded-full bg-brand-violet/30 blur-3xl" />
                <div className="absolute -bottom-28 -left-20 size-72 rounded-full bg-brand-cyan/15 blur-3xl" />
                <div className="absolute inset-0 bg-grid-dark opacity-40" />
              </div>

              <div className="flex items-center justify-between gap-4">
                <p className="text-[11px] font-bold tracking-[0.18em] text-white/60 uppercase">
                  A profile earns its place
                </p>
                <Badge variant="inverse">Phase 3</Badge>
              </div>

              <ul className="mt-7 space-y-5">
                {verificationPoints.map(({ icon: Icon, title, description }) => (
                  <li key={title} className="flex gap-3.5">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-brand-lavender">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-white/55">{description}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-white/55">
                No profile is published automatically. Admin approval comes first.
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
