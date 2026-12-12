import {
  ArrowRight,
  ArrowUpRight,
  BadgeDollarSign,
  CalendarClock,
  Inbox,
  LineChart,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { Reveal } from '@/components/common/motion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const tutorBenefits = [
  {
    icon: BadgeDollarSign,
    title: 'Independent pricing',
    description: 'Set separate online and in-person rates that reflect your expertise.',
  },
  {
    icon: CalendarClock,
    title: 'Your availability',
    description: 'Publish weekly slots in your timezone and block time when you need it.',
  },
  {
    icon: Inbox,
    title: 'Booking control',
    description: 'Review requests and accept only the sessions that fit your schedule.',
  },
  {
    icon: LineChart,
    title: 'Learning support',
    description: 'Share materials, set assignments, and keep student progress in one place.',
  },
]

export function BecomeTutorCta() {
  return (
    <section className="relative isolate overflow-hidden bg-brand-navy py-20 text-white sm:py-24 lg:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 left-1/4 size-[36rem] rounded-full bg-brand-violet/30 blur-3xl" />
        <div className="absolute -right-32 bottom-[-10rem] size-[32rem] rounded-full bg-brand-cyan/15 blur-3xl" />
        <div className="absolute inset-0 bg-grid-dark opacity-45 mask-fade-b" />
      </div>

      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
          <Reveal>
            <div>
              <div className="inline-flex items-center gap-2.5 text-[11px] font-bold tracking-[0.22em] text-brand-lavender uppercase">
                <span className="h-px w-7 bg-brand-lavender/50" aria-hidden="true" />
                For tutors
              </div>

              <h2 className="mt-5 max-w-2xl font-display text-[clamp(2.4rem,4.6vw,4.4rem)] leading-[0.98] font-extrabold tracking-[-0.05em] text-white">
                Teach what you love.
                <span className="block text-gradient-light">Reach students everywhere.</span>
              </h2>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">
                Build a professional profile, set your own terms, and connect with students who
                want exactly what you teach — online or in person.
              </p>

              <ul className="mt-7 space-y-3">
                {[
                  'Choose online, in-person, or both.',
                  'Set your own rates and availability.',
                  'Keep bookings, messages, and materials together.',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm text-white/75">
                    <span className="flex size-5 items-center justify-center rounded-full bg-cyan-400/15 text-cyan-200">
                      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button
                  asChild
                  size="lg"
                  className="bg-white text-brand-navy shadow-lift hover:bg-brand-lavender-soft"
                >
                  <Link to="/become-a-tutor">
                    Become a Tutor
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  size="lg"
                  className="text-white hover:bg-white/10 hover:text-white"
                >
                  <Link to="/how-it-works">
                    See how it works
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>

              <p className="mt-5 flex items-center gap-2 text-xs text-white/60">
                <ShieldCheck className="size-3.5 text-brand-lavender" aria-hidden="true" />
                Free to join. Manual verification keeps the marketplace trustworthy.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-[2.4rem] bg-gradient-to-br from-brand-violet/30 via-transparent to-brand-cyan/20 blur-2xl"
              />
              <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.06] p-6 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.7)] backdrop-blur-md sm:p-8">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.2em] text-white/60 uppercase">
                      Your teaching, your terms
                    </p>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-white">
                      A clearer way to tutor.
                    </h3>
                  </div>
                  <Badge variant="inverse">Free to join</Badge>
                </div>

                <ul className="mt-7 space-y-5">
                  {tutorBenefits.map(({ icon: Icon, title, description }) => (
                    <li key={title} className="flex gap-3.5">
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-brand-lavender">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-white">{title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-white/50">{description}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 rounded-xl border border-white/10 bg-brand-navy/50 p-4">
                  <p className="text-[10px] font-bold tracking-[0.18em] text-white/55 uppercase">
                    Profile journey
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-white/65">
                    <span className="rounded-full bg-white/10 px-2.5 py-1">Build profile</span>
                    <ArrowRight className="size-3 text-white/25" aria-hidden="true" />
                    <span className="rounded-full bg-white/10 px-2.5 py-1">Get verified</span>
                    <ArrowRight className="size-3 text-white/25" aria-hidden="true" />
                    <span className="rounded-full bg-cyan-400/15 px-2.5 py-1 text-cyan-100">
                      Publish
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  )
}
