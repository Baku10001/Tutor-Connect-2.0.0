import { useQuery } from '@tanstack/react-query'
import { ArrowRight, BadgeCheck, BookOpenCheck, SearchCheck, ShieldCheck, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { TutorCard } from '@/components/tutors/tutor-card'
import { Reveal } from '@/components/common/motion'
import { SectionHeading } from '@/components/common/section-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { toMessage } from '@/lib/supabase/data'
import { searchTutors } from '@/services/marketplace'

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
  const query = useQuery({
    queryKey: ['featured-tutors'],
    queryFn: () =>
      searchTutors(
        {
          query: '',
          subjectId: '',
          educationLevelId: '',
          mode: '',
          minPrice: '',
          maxPrice: '',
          minExperience: '',
          minRating: '',
          city: '',
          dayOfWeek: '',
          sort: 'rating',
          page: 1,
        },
        3,
      ),
    enabled: isSupabaseConfigured,
  })

  const tutors = query.data?.tutors ?? []

  return (
    <section className="border-y border-border/60 bg-secondary/45 py-20 sm:py-24 lg:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Featured tutors"
            title="Real tutors. Reviewed profiles. No invented listings."
            description="Profiles shown here come from the live directory and are manually verified before publication."
          />
        </Reveal>

        <Reveal delay={0.08}>
          <div className="mt-10 grid gap-5 rounded-[2rem] border border-border/80 bg-white p-6 shadow-lift sm:p-8 lg:mt-14 lg:grid-cols-[1.08fr_0.92fr] lg:p-10">
            <div className="flex flex-col items-start">
              <Badge variant="secondary">
                <ShieldCheck aria-hidden="true" />
                Verification-first marketplace
              </Badge>
              <h3 className="mt-5 max-w-lg font-display text-[clamp(1.8rem,3vw,2.6rem)] leading-[1.04] font-extrabold tracking-[-0.04em] text-brand-ink">
                Every profile earns its place.
              </h3>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                No stock photos, sample tutors, or made-up ratings. Search results are drawn from
                verified profiles in the TutorConnect directory.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild variant="gradient">
                  <Link to="/find-tutors">
                    Find a tutor
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/how-it-works#verification">How verification works</Link>
                </Button>
              </div>
            </div>

            <div className="rounded-2xl bg-brand-navy p-5 text-white sm:p-6">
              <p className="text-[11px] font-bold tracking-[0.18em] text-white/60 uppercase">
                A profile earns its place
              </p>
              <ul className="mt-5 space-y-4">
                {verificationPoints.map(({ icon: Icon, title, description }) => (
                  <li key={title} className="flex gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/10 text-brand-lavender">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-white">{title}</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-white/60">{description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>

        <div className="mt-8">
          {!isSupabaseConfigured ? (
            <div className="rounded-2xl border border-dashed border-border bg-white p-6 text-center text-sm text-muted-foreground">
              The tutor directory is not connected in this deployment, so no profile cards are shown.
            </div>
          ) : query.isLoading ? (
            <SkeletonCards count={3} />
          ) : query.isError ? (
            <ErrorPanel
              message={toMessage(query.error, 'Featured tutors could not be loaded.')}
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          ) : tutors.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-white p-6 text-center">
              <p className="font-display text-sm font-bold text-brand-ink">No published tutors yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                When a tutor is verified and publishes a complete profile, it will appear here.
              </p>
            </div>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {tutors.map((tutor) => (
                <li key={tutor.tutor_id}>
                  <TutorCard tutor={tutor} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </section>
  )
}
