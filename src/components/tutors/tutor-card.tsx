import { CalendarDays, Check, GraduationCap, Heart, MapPin, MonitorSmartphone, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Avatar } from '@/components/common/avatar'
import { RatingStars } from '@/components/common/rating-stars'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatMoney } from '@/lib/supabase/data'
import { cn } from '@/lib/utils'
import {
  dayLabels,
  teachingModeLabels,
  type TutorSummary,
} from '@/types/marketplace'

type TutorCardProps = {
  tutor: TutorSummary
  isFavourite?: boolean
  favouritePending?: boolean
  onToggleFavourite?: (tutorId: string) => void
  canFavourite?: boolean
  compareSelected?: boolean
  onToggleCompare?: (tutorId: string) => void
  className?: string
}

export function TutorCard({
  tutor,
  isFavourite = false,
  favouritePending = false,
  onToggleFavourite,
  canFavourite = false,
  compareSelected = false,
  onToggleCompare,
  className,
}: TutorCardProps) {
  const visibleSubjects = tutor.subjects.slice(0, 3)
  const extraSubjects = tutor.subjects.length - visibleSubjects.length
  const availableDays = tutor.available_days
    .slice()
    .sort((left, right) => left - right)
    .slice(0, 4)

  return (
    <article
      className={cn(
        'group flex h-full flex-col rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-brand-lavender hover:shadow-lift',
        compareSelected && 'border-brand-violet/60 ring-2 ring-brand-violet/15',
        className,
      )}
    >
      <div className="flex items-start gap-3.5">
        <Avatar src={tutor.avatar_url} name={tutor.full_name} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-display text-lg font-extrabold tracking-tight text-brand-ink">
                <Link
                  to={`/tutors/${tutor.tutor_id}`}
                  className="rounded-sm transition-colors hover:text-brand-violet focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  {tutor.full_name}
                </Link>
              </h3>
              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                {tutor.headline || 'Verified tutor on TutorConnect'}
              </p>
            </div>
            {onToggleFavourite ? (
              <button
                type="button"
                onClick={() => onToggleFavourite(tutor.tutor_id)}
                disabled={favouritePending}
                aria-pressed={isFavourite}
                aria-label={isFavourite ? `Remove ${tutor.full_name} from favourites` : `Save ${tutor.full_name} to favourites`}
                title={canFavourite ? undefined : 'Sign in with a student account to save tutors'}
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none',
                  isFavourite
                    ? 'border-rose-200 bg-rose-50 text-rose-600'
                    : 'border-border bg-white text-muted-foreground hover:border-rose-200 hover:text-rose-500',
                )}
              >
                <Heart className={cn('size-4', isFavourite && 'fill-current')} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <RatingStars rating={tutor.average_rating} reviewCount={tutor.review_count} size="sm" />
            {tutor.city ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <MapPin className="size-3" aria-hidden="true" />
                {tutor.city}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {visibleSubjects.length > 0 ? (
          visibleSubjects.map((subject) => (
            <Badge key={subject} variant="secondary" className="max-w-full truncate px-2.5 py-0.5 text-[11px]">
              <GraduationCap aria-hidden="true" />
              {subject}
            </Badge>
          ))
        ) : (
          <span className="text-xs text-muted-foreground">Subjects not listed yet</span>
        )}
        {extraSubjects > 0 ? (
          <Badge variant="outline" className="px-2.5 py-0.5 text-[11px]">
            +{extraSubjects}
          </Badge>
        ) : null}
      </div>

      <div className="mt-4 grid gap-2 border-t border-border/70 pt-4">
        {tutor.online_rate !== null ? (
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-brand-ink">
              <MonitorSmartphone className="size-3.5 text-brand-violet" aria-hidden="true" />
              {teachingModeLabels.online}
            </span>
            <span className="font-display text-sm font-extrabold text-brand-ink">
              {formatMoney(tutor.online_rate, tutor.currency)}
              <span className="ml-0.5 font-sans text-[10px] font-medium text-muted-foreground">/hr</span>
            </span>
          </div>
        ) : null}
        {tutor.in_person_rate !== null ? (
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-brand-ink">
              <MapPin className="size-3.5 text-brand-cyan" aria-hidden="true" />
              {teachingModeLabels.in_person}
            </span>
            <span className="font-display text-sm font-extrabold text-brand-ink">
              {formatMoney(tutor.in_person_rate, tutor.currency)}
              <span className="ml-0.5 font-sans text-[10px] font-medium text-muted-foreground">/hr</span>
            </span>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <CalendarDays className="size-3" aria-hidden="true" />
          {availableDays.length > 0
            ? availableDays.map((day) => dayLabels[day]?.slice(0, 3)).join(' · ')
            : 'Availability on profile'}
        </span>
        <span aria-hidden="true">·</span>
        <span>{tutor.experience_years} yr{tutor.experience_years === 1 ? '' : 's'} experience</span>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
        <Button asChild variant="default" size="sm" className="flex-1">
          <Link to={`/tutors/${tutor.tutor_id}`}>View profile</Link>
        </Button>
        {onToggleCompare ? (
          <Button
            type="button"
            variant={compareSelected ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => onToggleCompare(tutor.tutor_id)}
            aria-pressed={compareSelected}
          >
            {compareSelected ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
            {compareSelected ? 'Comparing' : 'Compare'}
          </Button>
        ) : null}
      </div>

      {!canFavourite && onToggleFavourite ? (
        <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
          Student accounts can save favourites.
        </p>
      ) : null}
    </article>
  )
}
