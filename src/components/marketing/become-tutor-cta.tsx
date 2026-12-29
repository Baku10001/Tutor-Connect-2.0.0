import {
  ArrowRight,
  BadgeDollarSign,
  CalendarClock,
  Inbox,
  LineChart,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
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
    <section className="bg-brand-navy py-16 text-white sm:py-20 lg:py-24">
      <Container>
        <div className="grid items-start gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <div>
            <p className="text-sm font-semibold text-brand-mist">For tutors</p>

            <h2 className="mt-3 max-w-2xl font-display text-[clamp(2.2rem,4vw,3.5rem)] leading-[1.04] font-bold tracking-[-0.04em] text-white">
              Teach what you love. Reach students everywhere.
            </h2>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              Build a professional profile, set your own terms, and connect with students who
              want exactly what you teach, online or in person.
            </p>

            <ul className="mt-6 space-y-3">
              {[
                'Choose online, in-person, or both.',
                'Set your own rates and availability.',
                'Keep bookings, messages, and materials together.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-white/80">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-mist" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="bg-white text-brand-navy hover:bg-brand-sky"
              >
                <Link to="/become-a-tutor">
                  Become a tutor
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                size="lg"
                className="text-white hover:bg-white/10 hover:text-white"
              >
                <Link to="/how-it-works">See how it works</Link>
              </Button>
            </div>

            <p className="mt-5 flex items-center gap-2 text-sm text-white/65">
              <ShieldCheck className="size-4 text-brand-mist" aria-hidden="true" />
              Free to join. Manual verification keeps the marketplace trustworthy.
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-brand-mist">Your teaching, your terms</p>
            <ul className="mt-4 divide-y divide-white/15 border-y border-white/15">
              {tutorBenefits.map(({ icon: Icon, title, description }) => (
                <li key={title} className="flex gap-3.5 py-4">
                  <Icon className="mt-0.5 size-4 shrink-0 text-brand-mist" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-white/65">{description}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-6">
              <p className="text-sm font-semibold text-white">Profile journey</p>
              <p className="mt-2 text-sm text-white/70">
                Build profile, get verified, publish. Approval is required before students can find
                you.
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
