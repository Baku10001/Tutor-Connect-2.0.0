import { ArrowRight, BadgeCheck, Clock3, Quote, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { Reveal } from '@/components/common/motion'
import { SectionHeading } from '@/components/common/section-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const reviewPrinciples = [
  'Reviews can only come from completed bookings.',
  'Ratings feed the tutor’s real average, not a marketing carousel.',
  'Moderation removes abuse and spam — not honest criticism.',
]

export function Testimonials() {
  return (
    <section className="relative py-20 sm:py-24 lg:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Student voices"
            title="Real words, earned over time."
            description="Genuine feedback matters more than a polished quote wall. This space stays empty until a real student completes a real session."
            align="center"
          />
        </Reveal>

        <Reveal delay={0.08}>
          <div className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-[2rem] border border-border/80 bg-white shadow-soft lg:mt-14">
            <div className="grid lg:grid-cols-[1.08fr_0.92fr]">
              <div className="relative isolate overflow-hidden bg-brand-gradient-soft p-7 sm:p-10 lg:p-12">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -z-10 bg-grid-fine opacity-60"
                />
                <Quote className="size-9 text-brand-violet/35" aria-hidden="true" />
                <h3 className="mt-5 max-w-md font-display text-[clamp(1.7rem,3vw,2.5rem)] leading-[1.06] font-extrabold tracking-[-0.04em] text-brand-ink">
                  We don&apos;t invent student stories.
                </h3>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                  No stock quotes. No paid testimonials. No made-up five-star walls. When the first
                  sessions are complete, real reviews will appear here with their ratings and
                  booking context.
                </p>
                <div className="mt-7">
                  <Badge variant="outline" className="bg-white/75">
                    <Clock3 aria-hidden="true" />
                    Waiting for the first completed session
                  </Badge>
                </div>
                <div className="mt-8">
                  <Button asChild variant="outline">
                    <Link to="/about#trust">
                      Read our trust principles
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="p-7 sm:p-10 lg:p-12">
                <p className="text-[11px] font-bold tracking-[0.18em] text-brand-violet uppercase">
                  What will appear here
                </p>
                <ul className="mt-6 space-y-5">
                  {reviewPrinciples.map((principle) => (
                    <li key={principle} className="flex gap-3">
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-brand-violet">
                        <BadgeCheck className="size-3.5" aria-hidden="true" />
                      </span>
                      <p className="text-sm leading-relaxed text-brand-ink/75">{principle}</p>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex items-start gap-3 rounded-xl border border-border/70 bg-brand-paper p-4">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Reviews are tied to a booking, so a rating cannot be posted by someone who
                    never had a session. Admin moderation can hide abusive content and recalculates
                    the tutor&apos;s average.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
