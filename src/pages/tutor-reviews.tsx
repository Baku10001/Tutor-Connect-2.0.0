import { useQuery } from '@tanstack/react-query'
import { Star } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Avatar } from '@/components/common/avatar'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { RatingStars } from '@/components/common/rating-stars'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { formatDate, toMessage } from '@/lib/supabase/data'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { useAuth } from '@/providers/auth-provider'
import { fetchTutorReviewRecords } from '@/services/learning'

export function TutorReviewsPage() {
  const { user } = useAuth()

  useDocumentMeta({
    title: 'Reviews',
    description: 'Genuine reviews left by students after completed TutorConnect sessions.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['tutor-review-records', user?.id],
    queryFn: () => fetchTutorReviewRecords(user!.id),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const reviews = query.data ?? []
  const visible = reviews.filter((review) => review.moderation_status === 'visible')
  const average =
    visible.length > 0
      ? visible.reduce((sum, review) => sum + review.rating, 0) / visible.length
      : 0

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Tutor workspace"
        title="Reviews"
        description="Every review comes from a completed booking. Hidden or flagged reviews are shown here for transparency but never counted in your public rating."
        actions={
          <Button asChild variant="outline">
            <Link to={`/tutors/${user?.id ?? ''}`}>View public profile</Link>
          </Button>
        }
      />

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={Star}
          title="Reviews need the backend"
          description="Reviews are generated only by completed sessions stored in the database. Link the Supabase project to see real reviews."
        />
      ) : query.isLoading ? (
        <SkeletonCards count={3} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'Reviews could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews yet"
          description="After you mark a session complete, the student can leave one genuine review. Nothing is seeded or imported."
          action={
            <Button asChild variant="outline">
              <Link to="/tutor/bookings">Open bookings</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-border/70 bg-white p-5 shadow-soft">
            <p className="font-display text-4xl font-extrabold text-brand-ink">
              {average.toFixed(1)}
            </p>
            <div>
              <RatingStars rating={average} reviewCount={visible.length} size="md" />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Public average across {visible.length} visible review
                {visible.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <ul className="space-y-3">
            {reviews.map((review) => (
              <li
                key={review.id}
                className="rounded-[1.75rem] border border-border/80 bg-white p-4 shadow-soft sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Avatar src={review.student?.avatar_url ?? null} name={review.student?.full_name ?? 'Student'} size="md" />
                    <div>
                      <p className="font-display text-sm font-bold text-brand-ink">
                        {review.student?.full_name ?? 'Student'}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <RatingStars rating={review.rating} size="sm" />
                        <span className="text-[10px] text-muted-foreground">
                          {formatDate(review.created_at)}
                        </span>
                        {review.moderation_status !== 'visible' ? (
                          <Badge variant="warning">{review.moderation_status}</Badge>
                        ) : null}
                        {review.is_featured ? <Badge variant="cyan">Featured</Badge> : null}
                      </div>
                    </div>
                  </div>
                  <Link
                    to={`/tutor/bookings`}
                    className="text-[11px] font-semibold text-brand-violet hover:underline"
                  >
                    Related booking
                  </Link>
                </div>
                {review.review_text ? (
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {review.review_text}
                  </p>
                ) : (
                  <p className="mt-3 text-xs text-muted-foreground">
                    The student left a rating without written feedback.
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

export default TutorReviewsPage
