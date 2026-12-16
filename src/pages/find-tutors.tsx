import { useQuery } from '@tanstack/react-query'
import { AlertCircle, GraduationCap, Search, Sparkles, UsersRound } from 'lucide-react'
import { useMemo } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { CompareTray } from '@/components/tutors/compare-tray'
import { DirectoryFiltersPanel } from '@/components/tutors/directory-filters'
import { TutorCard } from '@/components/tutors/tutor-card'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { PageIntro } from '@/components/common/page-intro'
import { Pagination } from '@/components/common/pagination'
import { StatusNote } from '@/components/common/status-note'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { useFavourites } from '@/hooks/use-favourites'
import {
  activeFilterCount,
  filtersToSearchParams,
  parseDirectoryFilters,
} from '@/lib/directory-filters'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { plural, toMessage } from '@/lib/supabase/data'
import { useAuth } from '@/providers/auth-provider'
import { fetchCatalog, searchTutors } from '@/services/marketplace'
import { MAX_COMPARE, useCompareStore } from '@/stores/marketplace-store'
import type { DirectoryFilters } from '@/types/marketplace'

const PAGE_SIZE = 9

const sortOptions: { value: DirectoryFilters['sort']; label: string }[] = [
  { value: 'rating', label: 'Highest rated' },
  { value: 'price_asc', label: 'Lowest price' },
  { value: 'price_desc', label: 'Highest price' },
  { value: 'experience', label: 'Most experienced' },
  { value: 'newest', label: 'Recently joined' },
]

export function FindTutorsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const filters = useMemo(() => parseDirectoryFilters(searchParams), [searchParams])
  const { user, role } = useAuth()
  const isStudentWorkspace = role === 'student' && Boolean(user)
  const favourites = useFavourites()
  const compareIds = useCompareStore((state) => state.ids)
  const toggleCompare = useCompareStore((state) => state.toggle)
  const activeCount = activeFilterCount(filters)

  const catalogQuery = useQuery({
    queryKey: ['catalog'],
    queryFn: fetchCatalog,
    enabled: isSupabaseConfigured,
    staleTime: 10 * 60_000,
  })

  const directoryQuery = useQuery({
    queryKey: ['tutor-directory', filters],
    queryFn: () => searchTutors(filters, PAGE_SIZE),
    enabled: isSupabaseConfigured,
    placeholderData: (previous) => previous,
  })

  useDocumentMeta({
    title: 'Find Tutors',
    description:
      'Search verified TutorConnect tutors by subject, education level, teaching mode, rate, experience, rating, availability, and city.',
  })

  function updateFilters(next: DirectoryFilters) {
    setSearchParams(filtersToSearchParams(next), { replace: false })
  }

  function resetFilters() {
    setSearchParams(new URLSearchParams(), { replace: false })
  }

  function handleCompare(tutorId: string) {
    const result = toggleCompare(tutorId)
    if (result === 'full') {
      toast.error(`You can compare up to ${MAX_COMPARE} tutors at a time.`)
    }
  }

  function handleFavourite(tutorId: string) {
    if (!user) {
      navigate(`/login?redirectTo=${encodeURIComponent(`${location.pathname}${location.search}`)}`)
      return
    }
    void favourites.toggle(tutorId)
  }

  const tutors = directoryQuery.data?.tutors ?? []
  const total = directoryQuery.data?.total ?? 0

  if (isStudentWorkspace && location.pathname === '/find-tutors') {
    return <Navigate to={`/student/find-tutors${location.search}`} replace />
  }

  return (
    <>
      {!isStudentWorkspace ? (
        <PageIntro
          eyebrow="Find your tutor"
          title={
            <>
              The right tutor, <span className="text-gradient block">one clear search away.</span>
            </>
          }
          description="Every published profile is manually verified. Search by subject, level, mode, rate, experience, rating, availability, and city — then compare the shortlist that fits how you learn."
          actions={
            <>
              <Button asChild variant="gradient">
                <Link to="/register/student">
                  Create a student account
                  <Sparkles aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/become-a-tutor">Apply as a tutor</Link>
              </Button>
            </>
          }
        >
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                icon: UsersRound,
                title: 'Verified profiles',
                description: 'Only tutors who passed the manual review appear in results.',
              },
              {
                icon: GraduationCap,
                title: 'Subject and level filters',
                description: 'Match the exact curriculum and stage you are studying.',
              },
              {
                icon: AlertCircle,
                title: 'Real availability',
                description: 'Request a time from the tutor’s recurring weekly schedule.',
              },
            ].map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="flex gap-3 rounded-2xl border border-white/70 bg-white/65 p-4 backdrop-blur-sm"
              >
                <span className="bg-secondary text-brand-violet flex size-9 shrink-0 items-center justify-center rounded-xl">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-brand-ink text-sm font-bold">{title}</p>
                  <p className="text-muted-foreground mt-1 text-[11px] leading-relaxed">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </PageIntro>
      ) : null}

      <section className={isStudentWorkspace ? 'py-0' : 'py-12 sm:py-16 lg:py-20'}>
        <div
          className={
            isStudentWorkspace ? 'w-full' : 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8'
          }
        >
          {!isSupabaseConfigured ? (
            <StatusNote
              tone="warning"
              title="The tutor directory is not connected in this build"
              className="mb-8"
            >
              Tutor profiles, search, and favourites need a configured Supabase project. The filters
              below stay disabled so this page never shows invented tutors or pretends to run a
              search. Once the project is linked and tutor verification is live, real published
              profiles appear here automatically.
            </StatusNote>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start">
            <DirectoryFiltersPanel
              filters={filters}
              subjects={catalogQuery.data?.subjects ?? []}
              levels={catalogQuery.data?.levels ?? []}
              onChange={updateFilters}
              onReset={resetFilters}
              disabled={!isSupabaseConfigured || catalogQuery.isLoading}
              loading={catalogQuery.isLoading}
            />

            <div className="min-w-0">
              <div className="border-border/70 flex flex-col gap-3 rounded-2xl border bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-brand-ink text-sm font-bold">
                    {isSupabaseConfigured
                      ? directoryQuery.isLoading
                        ? 'Searching the directory…'
                        : `${plural(total, 'tutor')} found`
                      : 'Directory unavailable'}
                  </p>
                  <p className="text-muted-foreground mt-0.5 text-[11px]">
                    {activeCount > 0
                      ? `${activeCount} filter${activeCount === 1 ? '' : 's'} applied · they stay in the address bar so you can share this search.`
                      : 'Filters stay in the address bar so a search can be revisited or shared.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="directory-sort" className="text-brand-ink text-xs font-semibold">
                    Sort
                  </label>
                  <Select
                    id="directory-sort"
                    value={filters.sort}
                    onChange={(event) =>
                      updateFilters({
                        ...filters,
                        sort: event.target.value as DirectoryFilters['sort'],
                        page: 1,
                      })
                    }
                    disabled={!isSupabaseConfigured}
                    className="h-9 w-44 text-xs"
                  >
                    {sortOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {filters.mode ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge variant="cyan">
                    {filters.mode === 'online' ? 'Online learning' : 'In-person learning'}
                  </Badge>
                  <p className="text-muted-foreground text-[11px]">
                    Showing tutors who offer this teaching mode at a configured rate.
                  </p>
                </div>
              ) : null}

              <div className="mt-5">
                {!isSupabaseConfigured ? (
                  <EmptyState
                    icon={Search}
                    title="No tutors to show yet"
                    description="We will not invent profiles to fill this space. Tutor cards appear only after a tutor completes onboarding, submits qualifications, and passes manual verification. Connect the Supabase project to run real searches."
                    action={
                      <>
                        <Button asChild variant="default">
                          <Link to="/register/tutor">Start a tutor application</Link>
                        </Button>
                        <Button asChild variant="outline">
                          <Link to="/become-a-tutor">How verification works</Link>
                        </Button>
                      </>
                    }
                  />
                ) : directoryQuery.isLoading ? (
                  <SkeletonCards count={6} />
                ) : directoryQuery.isError ? (
                  <ErrorPanel
                    message={toMessage(
                      directoryQuery.error,
                      'The tutor directory could not be loaded.',
                    )}
                    onRetry={() => void directoryQuery.refetch()}
                    retrying={directoryQuery.isFetching}
                  />
                ) : tutors.length === 0 ? (
                  <EmptyState
                    icon={Search}
                    title="No tutors match these filters"
                    description={
                      total === 0
                        ? 'Published tutors will appear here. No listing is invented to fill an empty directory.'
                        : 'Try removing a filter, widening the price range, or searching a different city.'
                    }
                    action={
                      <Button type="button" variant="outline" onClick={resetFilters}>
                        Clear all filters
                      </Button>
                    }
                  />
                ) : (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {tutors.map((tutor) => (
                        <TutorCard
                          key={tutor.tutor_id}
                          tutor={tutor}
                          isFavourite={favourites.favouriteIds.has(tutor.tutor_id)}
                          favouritePending={favourites.pendingTutorId === tutor.tutor_id}
                          onToggleFavourite={handleFavourite}
                          canFavourite={role === 'student'}
                          compareSelected={compareIds.includes(tutor.tutor_id)}
                          onToggleCompare={handleCompare}
                        />
                      ))}
                    </div>
                    <Pagination
                      className="mt-8"
                      page={filters.page}
                      pageSize={PAGE_SIZE}
                      total={total}
                      onPageChange={(page) => updateFilters({ ...filters, page })}
                    />
                  </>
                )}
              </div>

              {isSupabaseConfigured && catalogQuery.isError ? (
                <p className="mt-4 text-[11px] text-amber-800">
                  Subject and level filters could not be loaded. Keyword, mode, price, and city
                  filters still work.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <CompareTray />
    </>
  )
}

export default FindTutorsPage
