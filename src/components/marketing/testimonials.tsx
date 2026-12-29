import { ArrowRight, BadgeCheck, Clock3, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { SectionHeading } from '@/components/common/section-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const reviewPrinciples = [
  'Reviews can only come from completed bookings.',
  'Ratings feed the tutor’s real average, not a marketing carousel.',
  'Moderation removes abuse and spam, not honest criticism.',
]

export function Testimonials() {
  return (
    <section className="py-16 sm:py-20 lg:py-24">
      <Container>
        <SectionHeading
          eyebrow="Student voices"
          title="Real words, earned over time."
          description="Genuine feedback matters more than a polished quote wall. This space stays empty until a real student completes a real session."
        />

        <div className="mt-9 grid gap-10 border-t border-border pt-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <h3 className="max-w-md font-display text-[clamp(1.6rem,2.8vw,2.25rem)] leading-[1.1] font-bold tracking-[-0.03em] text-brand-ink">
              We don&apos;t invent student stories.
            </h3>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
              No stock quotes. No paid testimonials. No made-up five-star walls. When the first
              sessions are complete, real reviews will appear here with their ratings and booking
              context.
            </p>
            <div className="mt-6">
              <Badge variant="outline">
                <Clock3 aria-hidden="true" />
                Waiting for the first completed session
              </Badge>
            </div>
            <div className="mt-7">
              <Button asChild variant="outline">
                <Link to="/about#trust">
                  Read our trust principles
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-brand-ocean">What will appear here</p>
            <ul className="mt-4 space-y-4">
              {reviewPrinciples.map((principle) => (
                <li key={principle} className="flex gap-3">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand-ocean" aria-hidden="true" />
                  <p className="text-sm leading-relaxed text-brand-ink/80">{principle}</p>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex items-start gap-3 border-l-2 border-brand-mist pl-4">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
              <p className="text-sm leading-relaxed text-muted-foreground">
                Reviews are tied to a booking, so a rating cannot be posted by someone who never
                had a session. Admin moderation can hide abusive content and recalculates the
                tutor&apos;s average.
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
