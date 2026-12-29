import {
  ArrowRight,
  CalendarClock,
  Check,
  Globe2,
  MapPin,
  MessagesSquare,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { Button } from '@/components/ui/button'

const proofPoints = [
  {
    icon: ShieldCheck,
    title: 'Verified profiles',
    description: 'Qualifications reviewed before publishing',
  },
  {
    icon: Globe2,
    title: 'Online + in person',
    description: 'Choose the format that fits your life',
  },
  {
    icon: CalendarClock,
    title: 'Flexible scheduling',
    description: 'Request times around your week',
  },
  {
    icon: MessagesSquare,
    title: 'Direct messaging',
    description: 'Align on goals before you book',
  },
]

const previewRows = [
  { label: 'Subject', value: 'Math, English, Science or Code' },
  { label: 'Level', value: 'Match the stage you are studying' },
  { label: 'Format', value: 'Online, in person, or compare both' },
]

function HeroVisual() {
  return (
    <div className="rounded-xl border border-border bg-white p-5 shadow-soft sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-ocean">Search the directory</p>
          <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-brand-ink">
            Start with what you need to learn.
          </h2>
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-sky text-brand-ocean">
          <Search className="size-5" aria-hidden="true" />
        </span>
      </div>

      <dl className="mt-5 divide-y divide-border/80 border-y border-border/80">
        {previewRows.map((row) => (
          <div key={row.label} className="grid gap-1 py-3 sm:grid-cols-[5.5rem_1fr] sm:gap-4">
            <dt className="text-xs font-semibold text-muted-foreground">{row.label}</dt>
            <dd className="text-sm text-brand-ink">{row.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
        <MapPin className="size-4 shrink-0 text-brand-aqua" aria-hidden="true" />
        Add a city or area when you want face-to-face lessons.
      </div>

      <div className="mt-5 rounded-xl bg-brand-sky p-4">
        <p className="flex items-start gap-2 text-sm leading-relaxed text-brand-deep">
          <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Results come from verified, published profiles. An empty directory stays empty until a
          real tutor passes review.
        </p>
      </div>

      <Button asChild className="mt-5 w-full">
        <Link to="/find-tutors">
          Browse verified tutors
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </div>
  )
}

function TrustStrip() {
  return (
    <div className="mt-14 grid grid-cols-1 gap-x-8 gap-y-5 border-t border-border pt-7 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
      {proofPoints.map(({ icon: Icon, title, description }) => (
        <div key={title} className="flex items-start gap-3">
          <Icon className="mt-0.5 size-4 shrink-0 text-brand-ocean" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm leading-tight font-semibold text-brand-ink">{title}</p>
            <p className="mt-1 text-sm leading-snug text-muted-foreground">{description}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export function Hero() {
  return (
    <section className="border-b border-border/80 bg-white pt-12 pb-14 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20">
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 xl:gap-20">
          <div>
            <p className="text-sm font-semibold text-brand-ocean">
              Tutoring for online and in-person learning
            </p>

            <h1 className="mt-4 font-display text-[clamp(3rem,6.6vw,5.4rem)] leading-[0.98] font-bold tracking-[-0.05em] text-brand-ink">
              Learn without limits.
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Connect with experienced tutors, discover new opportunities, and learn your way.
              Whether online or face-to-face, the right tutor is closer than you think.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link to="/find-tutors">
                  Find a tutor
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/become-a-tutor">Become a tutor</Link>
              </Button>
            </div>

            <p className="mt-5 text-sm text-muted-foreground">
              Free to explore. Tutor profiles are reviewed before they appear in search.
            </p>
          </div>

          <HeroVisual />
        </div>

        <TrustStrip />
      </Container>
    </section>
  )
}
