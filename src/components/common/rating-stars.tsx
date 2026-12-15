import { Star } from 'lucide-react'

import { cn } from '@/lib/utils'

type RatingStarsProps = {
  rating: number
  reviewCount?: number
  size?: 'sm' | 'md' | 'lg'
  showValue?: boolean
  className?: string
}

const starSizes = {
  sm: 'size-3.5',
  md: 'size-4',
  lg: 'size-5',
} as const

/**
 * Displays a real aggregate rating. When there are no reviews, it says so
 * rather than showing fabricated stars.
 */
export function RatingStars({
  rating,
  reviewCount,
  size = 'md',
  showValue = true,
  className,
}: RatingStarsProps) {
  const safeRating = Math.max(0, Math.min(5, Number(rating) || 0))
  const rounded = Math.round(safeRating * 2) / 2
  const hasReviews = reviewCount === undefined || reviewCount > 0

  if (!hasReviews || (reviewCount === 0 && safeRating === 0)) {
    return (
      <span className={cn('inline-flex items-center gap-1.5 text-xs text-muted-foreground', className)}>
        <Star className={cn('text-muted-foreground/50', starSizes[size])} aria-hidden="true" />
        {reviewCount === 0 ? 'No reviews yet' : 'Not rated yet'}
      </span>
    )
  }

  return (
    <span
      className={cn('inline-flex flex-wrap items-center gap-1.5', className)}
      aria-label={`Rated ${safeRating.toFixed(1)} out of 5${reviewCount ? ` from ${reviewCount} reviews` : ''}`}
    >
      <span className="flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              starSizes[size],
              star <= rounded
                ? 'fill-amber-400 text-amber-400'
                : 'fill-transparent text-muted-foreground/35',
            )}
          />
        ))}
      </span>
      {showValue ? (
        <span className="text-xs font-bold text-brand-ink">{safeRating.toFixed(1)}</span>
      ) : null}
      {reviewCount !== undefined ? (
        <span className="text-xs text-muted-foreground">
          ({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
        </span>
      ) : null}
    </span>
  )
}
