import { useQuery } from '@tanstack/react-query'
import { ArrowRight, BookOpenCheck, SearchCheck, ShieldCheck, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { SectionHeading } from '@/components/common/section-heading'
import { TutorCard } from '@/components/tutors/tutor-card'
import { Button } from '@/components/ui/button'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { toMessage } from '@/lib/supabase/data'
import { searchTutors } from '@/services/marketplace'

const verificationPoints = [
  {
    icon: ShieldCheck,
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
    <section className="py-16 sm:py-20 lg:py-24">
      <Container>
        <SectionHeading
          eyebrow="Featured tutors"
          title="Real tutors. Reviewed profiles. No invented listings."
          description="Profiles shown here come from the live directory and are manually verified before publication."
        />

        <div className="mt-10 grid gap-10 border-y border-border py-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-10">
          <div>
            <h3 className="max-w-lg font-display text-[clamp(1.6rem,2.6vw,2.2rem)] leading-[1.1] font-bold tracking-[-0.03em] text-brand-ink">
              Every profile earns its place.
            </h3>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
              No stock photos, sample tutors, or made-up ratings. Search results are drawn from
              verified profiles in the TutorConnect directory.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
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

          <div>
            <p className="text-sm font-semibold text-brand-ocean">What verification checks</p>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {verificationPoints.map(({ icon: Icon, title, description }) => (
                <li key={title} className="flex gap-3 py-3.5">
                  <Icon className="mt-0.5 size-4 shrink-0 text-brand-ocean" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-brand-ink">{title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8">
          {!isSupabaseConfigured ? (
            <div className="rounded-xl border border-dashed border-border bg-white p-6 text-center text-sm text-muted-foreground">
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
            <div className="rounded-xl border border-dashed border-border bg-white p-6 text-center">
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
