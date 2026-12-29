import {
  ArrowRight,
  Check,
  FolderOpen,
  Globe2,
  MapPin,
  MessageCircle,
  PenLine,
  Video,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { SectionHeading } from '@/components/common/section-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const onlineFeatures = ['Live video sessions', 'Shared learning materials', 'Learn from anywhere']
const inPersonFeatures = [
  'Face-to-face sessions',
  'Tutor visits or student visits',
  'Service-area discovery',
]

function OnlineVisual() {
  return (
    <div
      aria-hidden="true"
      className="rounded-xl border border-white/15 bg-brand-navy-soft p-4"
    >
      <div className="flex items-center gap-2 text-sm font-semibold text-brand-mist">
        <Video className="size-4" />
        Live online session
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { label: 'Whiteboard', icon: PenLine },
          { label: 'Chat', icon: MessageCircle },
          { label: 'Materials', icon: FolderOpen },
        ].map(({ label, icon: Icon }) => (
          <div
            key={label}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-2 text-xs font-medium text-white/75"
          >
            <Icon className="size-3.5 shrink-0" />
            {label}
          </div>
        ))}
      </div>
    </div>
  )
}

function InPersonVisual() {
  return (
    <div aria-hidden="true" className="rounded-xl border border-border bg-brand-paper p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-brand-deep">
        <MapPin className="size-4" />
        Local learning
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 text-xs font-medium text-muted-foreground">
        <span className="rounded-md border border-border bg-white px-2.5 py-1.5">Tutor visits</span>
        <span className="h-px flex-1 border-t border-dashed border-brand-mist" />
        <span className="rounded-md border border-border bg-white px-2.5 py-1.5">
          Student visits
        </span>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Service areas are shown, never private addresses.
      </p>
    </div>
  )
}

export function TeachingMethods() {
  return (
    <section className="border-y border-border/80 bg-brand-sky/60 py-16 sm:py-20 lg:py-24">
      <Container>
        <SectionHeading
          eyebrow="Two ways to learn"
          title="One platform. Every way to learn."
          description="Online and face-to-face tutoring are independent services, not an afterthought. Choose the format that fits your schedule, your subject, and the way you focus best."
        />

        <div className="mt-9 grid gap-5 lg:mt-12 lg:grid-cols-2 lg:gap-6">
          <article className="flex h-full flex-col rounded-xl bg-brand-navy p-6 text-white sm:p-8">
            <div>
              <Badge variant="inverse">
                <Globe2 aria-hidden="true" />
                Online learning
              </Badge>
              <h3 className="mt-4 font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
                Learn from anywhere.
              </h3>
              <p className="mt-3 max-w-md text-base leading-relaxed text-white/70">
                Meet your tutor through live online sessions, share materials in one place, and
                keep learning when distance is not on your side.
              </p>
            </div>

            <div className="mt-6">
              <OnlineVisual />
            </div>

            <ul className="mt-6 space-y-2.5">
              {onlineFeatures.map((feature) => (
                <li key={feature} className="flex items-center gap-2.5 text-sm text-white/80">
                  <Check className="size-4 shrink-0 text-brand-mist" aria-hidden="true" />
                  {feature}
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-7">
              <Button
                asChild
                variant="outline"
                className="border-white/25 bg-transparent text-white hover:border-white/50 hover:bg-white/10 hover:text-white"
              >
                <Link to="/find-tutors?mode=online">
                  Explore online tutors
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </article>

          <article className="flex h-full flex-col rounded-xl border border-border bg-white p-6 sm:p-8">
            <div>
              <Badge variant="secondary">
                <MapPin aria-hidden="true" />
                Personal learning
              </Badge>
              <h3 className="mt-4 font-display text-2xl font-bold tracking-[-0.03em] text-brand-ink sm:text-3xl">
                Learn face to face.
              </h3>
              <p className="mt-3 max-w-md text-base leading-relaxed text-muted-foreground">
                Find tutors who teach in your area, agree on a comfortable location, and bring
                the focus of an in-person session to your learning.
              </p>
            </div>

            <div className="mt-6">
              <InPersonVisual />
            </div>

            <ul className="mt-6 space-y-2.5">
              {inPersonFeatures.map((feature) => (
                <li key={feature} className="flex items-center gap-2.5 text-sm text-brand-ink/80">
                  <Check className="size-4 shrink-0 text-brand-ocean" aria-hidden="true" />
                  {feature}
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-7">
              <Button asChild>
                <Link to="/find-tutors?mode=in-person">
                  Explore in-person tutors
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </article>
        </div>
      </Container>
    </section>
  )
}
