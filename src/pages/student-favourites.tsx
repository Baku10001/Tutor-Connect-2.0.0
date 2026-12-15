import { useQuery } from '@tanstack/react-query'
import { Heart, Search } from 'lucide-react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { TutorCard } from '@/components/tutors/tutor-card'
import { Button } from '@/components/ui/button'
import { useCompareStore } from '@/stores/marketplace-store'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { useFavourites } from '@/hooks/use-favourites'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { toMessage } from '@/lib/supabase/data'
import { fetchTutorSummaries } from '@/services/marketplace'

export function StudentFavouritesPage() {
  const favourites = useFavourites()
  const compareIds = useCompareStore((state) => state.ids)
  const toggleCompare = useCompareStore((state) => state.toggle)
  const ids = Array.from(favourites.favouriteIds)

  useDocumentMeta({
    title: 'Saved tutors',
    description: 'Tutors you saved for later on TutorConnect.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['favourite-tutors', ids],
    queryFn: () => fetchTutorSummaries(ids),
    enabled: isSupabaseConfigured && ids.length > 0,
    staleTime: 60_000,
  })

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Student workspace"
        title="Saved tutors"
        description="Favourites are private to your account. Saving a tutor does not book a session or share your details with them."
        actions={
          <Button asChild variant="outline">
            <Link to="/find-tutors">
              <Search aria-hidden="true" />
              Find more tutors
            </Link>
          </Button>
        }
      />

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={Heart}
          title="Favourites need the backend"
          description="Saved tutors are stored in your TutorConnect account. Link the Supabase project and sign in as a student to save real profiles."
          action={
            <Button asChild variant="outline">
              <Link to="/find-tutors">Browse the directory</Link>
            </Button>
          }
        />
      ) : ids.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No saved tutors yet"
          description="Tap the heart on a tutor card or profile to keep it here. Nothing is suggested automatically — this list only contains tutors you choose."
          action={
            <Button asChild variant="default">
              <Link to="/find-tutors">Browse verified tutors</Link>
            </Button>
          }
        />
      ) : query.isLoading ? (
        <SkeletonCards count={Math.min(ids.length, 6)} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'Your saved tutors could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(query.data ?? []).map((tutor) => (
            <TutorCard
              key={tutor.tutor_id}
              tutor={tutor}
              isFavourite
              canFavourite
              favouritePending={favourites.pendingTutorId === tutor.tutor_id}
              onToggleFavourite={(tutorId) => void favourites.toggle(tutorId)}
              compareSelected={compareIds.includes(tutor.tutor_id)}
              onToggleCompare={(tutorId) => toggleCompare(tutorId)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default StudentFavouritesPage
