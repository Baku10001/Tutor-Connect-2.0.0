import { useQuery } from '@tanstack/react-query'
import { ArrowLeftRight, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Avatar } from '@/components/common/avatar'
import { RatingStars } from '@/components/common/rating-stars'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { fetchTutorSummaries } from '@/services/marketplace'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatMoney } from '@/lib/supabase/data'
import { useCompareStore } from '@/stores/marketplace-store'
import { dayLabels, type TutorSummary } from '@/types/marketplace'

function modeSummary(tutor: TutorSummary) {
  const labels = tutor.modes.includes('online') && tutor.modes.includes('in_person')
    ? ['Online', 'In person']
    : tutor.modes.includes('online')
      ? ['Online']
      : tutor.modes.includes('in_person')
        ? ['In person']
        : []
  return labels.length > 0 ? labels.join(' & ') : 'Not listed'
}

export function CompareTray() {
  const ids = useCompareStore((state) => state.ids)
  const remove = useCompareStore((state) => state.remove)
  const clear = useCompareStore((state) => state.clear)
  const [open, setOpen] = useState(false)

  const query = useQuery({
    queryKey: ['compare-tutors', ids],
    queryFn: () => fetchTutorSummaries(ids),
    enabled: isSupabaseConfigured && ids.length > 0,
    staleTime: 60_000,
  })

  if (!isSupabaseConfigured || ids.length === 0) return null

  const tutors = query.data ?? []

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-6 sm:pb-5">
        <div className="mx-auto flex max-w-4xl flex-col gap-3 rounded-[1.5rem] border border-brand-navy/10 bg-brand-navy p-3.5 text-white shadow-lift sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-brand-lavender uppercase">
              <ArrowLeftRight className="size-3.5" aria-hidden="true" />
              Compare
            </span>
            {tutors.length > 0
              ? tutors.map((tutor) => (
                  <span
                    key={tutor.tutor_id}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/10 py-1 pr-1 pl-3 text-xs text-white/85"
                  >
                    <span className="max-w-36 truncate">{tutor.full_name}</span>
                    <button
                      type="button"
                      onClick={() => remove(tutor.tutor_id)}
                      aria-label={`Remove ${tutor.full_name} from comparison`}
                      className="flex size-6 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-brand-cyan/70 focus-visible:outline-none"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </span>
                ))
              : Array.from({ length: ids.length }).map((_, index) => (
                  <span
                    key={index}
                    className="h-6 w-24 animate-pulse rounded-full bg-white/10 motion-reduce:animate-none"
                  />
                ))}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button type="button" variant="ghost" size="sm" className="text-white/70 hover:bg-white/10 hover:text-white" onClick={clear}>
              <Trash2 aria-hidden="true" />
              Clear
            </Button>
            <Button
              type="button"
              variant="gradient"
              size="sm"
              onClick={() => setOpen(true)}
              disabled={tutors.length < 2}
            >
              Compare {tutors.length > 0 ? `${tutors.length} tutors` : ''}
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[88svh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Compare tutors side by side</DialogTitle>
            <DialogDescription>
              Every value comes from published, verified profiles. Rates are per hour in each
              tutor&apos;s configured currency.
            </DialogDescription>
          </DialogHeader>

          {query.isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Loading selected tutors…</p>
          ) : query.isError ? (
            <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
              {query.error instanceof Error ? query.error.message : 'Could not load the comparison.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[38rem] border-collapse text-left text-sm">
                <caption className="sr-only">Comparison of selected tutors</caption>
                <thead>
                  <tr>
                    <th scope="col" className="w-32 border-b border-border/70 px-2 py-3 text-[10px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                      Tutor
                    </th>
                    {tutors.map((tutor) => (
                      <th key={tutor.tutor_id} scope="col" className="border-b border-border/70 px-2 py-3 align-top">
                        <div className="flex flex-col items-start gap-2">
                          <Avatar src={tutor.avatar_url} name={tutor.full_name} size="md" />
                          <Link to={`/tutors/${tutor.tutor_id}`} className="font-display text-sm font-bold text-brand-ink hover:text-brand-violet">
                            {tutor.full_name}
                          </Link>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    {
                      label: 'Rating',
                      render: (tutor: TutorSummary) => (
                        <RatingStars rating={tutor.average_rating} reviewCount={tutor.review_count} size="sm" />
                      ),
                    },
                    {
                      label: 'Experience',
                      render: (tutor: TutorSummary) => `${tutor.experience_years} years`,
                    },
                    {
                      label: 'Modes',
                      render: (tutor: TutorSummary) => modeSummary(tutor),
                    },
                    {
                      label: 'Online rate',
                      render: (tutor: TutorSummary) =>
                        tutor.online_rate === null ? 'Not offered' : formatMoney(tutor.online_rate, tutor.currency),
                    },
                    {
                      label: 'In-person rate',
                      render: (tutor: TutorSummary) =>
                        tutor.in_person_rate === null ? 'Not offered' : formatMoney(tutor.in_person_rate, tutor.currency),
                    },
                    {
                      label: 'Subjects',
                      render: (tutor: TutorSummary) =>
                        tutor.subjects.length > 0 ? tutor.subjects.join(', ') : 'Not listed',
                    },
                    {
                      label: 'Levels',
                      render: (tutor: TutorSummary) =>
                        tutor.levels.length > 0 ? tutor.levels.join(', ') : 'Not listed',
                    },
                    {
                      label: 'Availability',
                      render: (tutor: TutorSummary) =>
                        tutor.available_days.length > 0
                          ? tutor.available_days.map((day) => dayLabels[day]?.slice(0, 3)).join(', ')
                          : 'See profile',
                    },
                    {
                      label: 'Location',
                      render: (tutor: TutorSummary) => tutor.city || 'Online',
                    },
                  ].map((row) => (
                    <tr key={row.label} className="align-top">
                      <th scope="row" className="border-b border-border/60 px-2 py-3 text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                        {row.label}
                      </th>
                      {tutors.map((tutor) => (
                        <td key={tutor.tutor_id} className="border-b border-border/60 px-2 py-3 text-xs leading-relaxed text-brand-ink/80">
                          {row.render(tutor)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Comparison stays on this browser only. Open a profile to check qualifications,
            availability, and reviews before requesting a session.
          </p>
        </DialogContent>
      </Dialog>
    </>
  )
}
