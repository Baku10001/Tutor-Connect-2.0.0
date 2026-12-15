import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, Flag, Loader2, Star } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { Pagination } from '@/components/common/pagination'
import { RatingStars } from '@/components/common/rating-stars'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDateTime, toMessage } from '@/lib/supabase/data'
import { fetchAdminReviews, moderateReview } from '@/services/admin'
import type { ModerationStatus } from '@/types/learning'

const pageSize = 25

export function AdminReviewsPage() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)

  useDocumentMeta({
    title: 'Reviews',
    description: 'Moderate genuine reviews, feature useful feedback, and hide content that breaks the rules.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['admin-reviews', status, page],
    queryFn: () => fetchAdminReviews({ status, page, pageSize }),
    enabled: isSupabaseConfigured,
  })

  const moderationMutation = useMutation({
    mutationFn: (input: {
      reviewId: string
      status: ModerationStatus
      isFeatured: boolean | null
    }) => moderateReview(input.reviewId, input.status, input.isFeatured),
    onSuccess: () => {
      toast.success('Review moderation updated.')
      void queryClient.invalidateQueries({ queryKey: ['admin-reviews'] })
      void queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (error) => toast.error(toMessage(error, 'Could not update the review.')),
  })

  const rows = query.data?.rows ?? []

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration"
        title="Review moderation"
        description="Every review comes from a completed booking. Hiding a review removes it from the public average; featuring marks genuinely useful feedback."
        actions={
          <Button asChild variant="outline">
            <Link to="/admin">Back to overview</Link>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <Select
          aria-label="Filter reviews by moderation status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
          className="max-w-56"
        >
          <option value="">All moderation statuses</option>
          <option value="visible">Visible</option>
          <option value="flagged">Flagged</option>
          <option value="hidden">Hidden</option>
        </Select>
        <Badge variant="secondary">
          {query.data?.total ?? 0} review{query.data?.total === 1 ? '' : 's'}
        </Badge>
      </div>

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={Star}
          title="Reviews need the live database"
          description="Reviews are generated only by completed sessions. Link Supabase and sign in as an administrator."
        />
      ) : query.isLoading ? (
        <SkeletonCards count={3} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'Reviews could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews match"
          description="Try another moderation status. Reviews appear after students complete a session."
        />
      ) : (
        <>
          <ul className="space-y-3">
            {rows.map((review) => {
              const pending = moderationMutation.isPending
              return (
                <li
                  key={review.id}
                  className="rounded-[1.75rem] border border-border/80 bg-white p-4 shadow-soft sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-sm font-extrabold text-brand-ink">
                          {review.student_name} reviewed {review.tutor_name}
                        </p>
                        <Badge
                          variant={
                            review.moderation_status === 'visible'
                              ? 'success'
                              : review.moderation_status === 'flagged'
                                ? 'warning'
                                : 'destructive'
                          }
                        >
                          {review.moderation_status}
                        </Badge>
                        {review.is_featured ? <Badge variant="cyan">Featured</Badge> : null}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <RatingStars rating={review.rating} size="sm" />
                        <span className="text-[10px] text-muted-foreground">
                          {formatDateTime(review.created_at)}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1">
                      {review.moderation_status !== 'visible' ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-[10px]"
                          disabled={pending}
                          onClick={() =>
                            moderationMutation.mutate({
                              reviewId: review.id,
                              status: 'visible',
                              isFeatured: review.is_featured,
                            })
                          }
                        >
                          <Eye className="size-3" aria-hidden="true" />
                          Show
                        </Button>
                      ) : null}
                      {review.moderation_status !== 'hidden' ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-[10px]"
                          disabled={pending}
                          onClick={() =>
                            moderationMutation.mutate({
                              reviewId: review.id,
                              status: 'hidden',
                              isFeatured: false,
                            })
                          }
                        >
                          Hide
                        </Button>
                      ) : null}
                      {review.moderation_status !== 'flagged' ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[10px]"
                          disabled={pending}
                          onClick={() =>
                            moderationMutation.mutate({
                              reviewId: review.id,
                              status: 'flagged',
                              isFeatured: review.is_featured,
                            })
                          }
                        >
                          <Flag className="size-3" aria-hidden="true" />
                          Flag
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-[10px]"
                        disabled={pending || review.moderation_status === 'hidden'}
                        onClick={() =>
                          moderationMutation.mutate({
                            reviewId: review.id,
                            status: review.moderation_status,
                            isFeatured: !review.is_featured,
                          })
                        }
                      >
                        {pending ? (
                          <Loader2
                            className="size-3 animate-spin motion-reduce:animate-none"
                            aria-hidden="true"
                          />
                        ) : (
                          <Star className="size-3" aria-hidden="true" />
                        )}
                        {review.is_featured ? 'Unfeature' : 'Feature'}
                      </Button>
                    </div>
                  </div>
                  {review.review_text ? (
                    <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                      {review.review_text}
                    </p>
                  ) : (
                    <p className="mt-3 text-xs text-muted-foreground">
                      The student left a rating without written feedback.
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={query.data?.total ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  )
}

export default AdminReviewsPage
