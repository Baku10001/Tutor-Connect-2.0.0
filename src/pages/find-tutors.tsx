import {
  ArrowUpRight,
  BadgeDollarSign,
  CalendarClock,
  GraduationCap,
  MapPin,
  MonitorSmartphone,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { EmptyState } from '@/components/common/empty-state'
import { PageIntro } from '@/components/common/page-intro'
import { PhaseNotice } from '@/components/common/phase-notice'
import { Reveal } from '@/components/common/motion'
import { SectionHeading } from '@/components/common/section-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'

const plannedFilters = [
  {
    icon: GraduationCap,
    title: 'Subject & level',
    description: 'Search by subject, curriculum, and education level.',
  },
  {
    icon: MonitorSmartphone,
    title: 'Teaching mode',
    description: 'Filter for live online, face-to-face, or both.',
  },
  {
    icon: BadgeDollarSign,
    title: 'Price range',
    description: 'Compare independent rates per teaching mode.',
  },
  {
    icon: CalendarClock,
    title: 'Availability',
    description: 'Find tutors whose weekly slots match your timezone.',
  },
  {
    icon: MapPin,
    title: 'Service area',
    description: 'For in-person learning, search by area — never an exact address.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified only',
    description: 'Every listed profile passes a manual verification review.',
  },
]

export function FindTutorsPage() {
  const [searchParams] = useSearchParams()
  const requestedMode = searchParams.get('mode')
  const modeLabel =
    requestedMode === 'online'
      ? 'Online learning'
      : requestedMode === 'in-person'
        ? 'In-person learning'
        : null
  const ModeIcon = requestedMode === 'in-person' ? MapPin : MonitorSmartphone

  useDocumentMeta({
    title: 'Find Tutors',
    description:
      'The TutorConnect tutor directory is opening with the marketplace in Phase 3. Verified tutor profiles will be searchable by subject, level, mode, price, and availability.',
  })

  return (
    <>
      <PageIntro
        eyebrow="Find your tutor"
        title={
          <>
            The right tutor,{' '}
            <span className="block text-gradient">one clear search away.</span>
          </>
        }
        description="Search will cover subject, level, teaching mode, independent rates, and availability — with verified profiles only. The directory opens once tutor onboarding and verification are live."
        actions={
          <>
            <Button asChild variant="gradient">
              <Link to="/become-a-tutor">
                Apply as a tutor
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/how-it-works">See how it works</Link>
            </Button>
          </>
        }
      />

      <section className="py-16 sm:py-20 lg:py-24">
        <Container>
          <PhaseNotice phase="Phase 3" title="The tutor directory is not live yet">
            TutorConnect is in its Phase 1 foundation. There are no tutor profiles to search until
            authentication, tutor onboarding, and the verification review exist. This page is a
            preview of the discovery experience — not a listing.
          </PhaseNotice>

          {modeLabel ? (
            <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-brand-violet/20 bg-white p-4 shadow-soft sm:flex-row sm:items-center">
              <Badge variant="secondary" className="w-fit shrink-0">
                <ModeIcon aria-hidden="true" />
                {modeLabel} preview
              </Badge>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Your teaching-mode preference is carried from the landing page. Filtering begins
                when real profiles exist in Phase 3; no results are being hidden.
              </p>
            </div>
          ) : null}

          <div className="mt-10 lg:mt-12">
            <EmptyState
              icon={Search}
              title="No tutors to show — yet"
              description="We will not invent profiles to fill this space. When verified tutors are published, their real profiles will appear here with qualifications, teaching modes, rates, and availability."
              action={
                <>
                  <Button asChild variant="default">
                    <Link to="/register/tutor">
                      Start a tutor application
                      <ArrowUpRight aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/about">Why verification matters</Link>
                  </Button>
                </>
              }
            />
          </div>

          <div className="mt-16 sm:mt-20">
            <Reveal>
              <SectionHeading
                eyebrow="What discovery will include"
                title="Built to answer real search questions."
                description="Each filter maps to a field in the tutor profile and service model. Nothing here is decorative: price, mode, and availability are independent, so a tutor can be online-only with a different in-person rate."
              />
            </Reveal>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {plannedFilters.map(({ icon: Icon, title, description }, index) => (
                <Reveal key={title} delay={index * 0.04}>
                  <div className="flex h-full gap-4 rounded-2xl border border-border/80 bg-white p-5 shadow-soft">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-brand-violet">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-bold text-brand-ink">{title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {description}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}

export default FindTutorsPage
