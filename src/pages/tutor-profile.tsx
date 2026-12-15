import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  Clock3,
  Flag,
  GraduationCap,
  Heart,
  Loader2,
  MapPin,
  MessageSquare,
  MonitorSmartphone,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  UsersRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Avatar } from '@/components/common/avatar'
import { Container } from '@/components/common/container'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, LoadingPanel } from '@/components/common/data-states'
import { RatingStars } from '@/components/common/rating-stars'
import { StatusNote } from '@/components/common/status-note'
import { ReportDialog } from '@/components/safety/report-dialog'
import { CompareTray } from '@/components/tutors/compare-tray'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { useFavourites } from '@/hooks/use-favourites'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDate, formatMoney, isUuid, toMessage } from '@/lib/supabase/data'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth-provider'
import { fetchTutorProfile, fetchTutorReviews } from '@/services/marketplace'
import { getOrCreateConversation } from '@/services/messaging'
import { MAX_COMPARE, useCompareStore } from '@/stores/marketplace-store'
import { dayLabels, teachingModeLabels } from '@/types/marketplace'

const reviewsPageSize = 5

export function TutorProfilePage() {
  const { tutorId = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { user, role } = useAuth()
  const favourites = useFavourites()
  const compareIds = useCompareStore((state) => state.ids)
  const toggleCompare = useCompareStore((state) => state.toggle)
  const [reviewPage, setReviewPage] = useState(1)
  const [messaging, setMessaging] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReview, setReportReview] = useState<{ id: string; label: string } | null>(null)
  const validId = isUuid(tutorId)

  const profileQuery = useQuery({
    queryKey: ['tutor-profile', tutorId],
    queryFn: () => fetchTutorProfile(tutorId),
    enabled: isSupabaseConfigured && validId,
    retry: 1,
  })

  const reviewsQuery = useQuery({
    queryKey: ['tutor-reviews', tutorId, reviewPage],
    queryFn: () => fetchTutorReviews(tutorId, reviewPage, reviewsPageSize),
    enabled: isSupabaseConfigured && validId,
  })

  const tutor = profileQuery.data

  useDocumentMeta({
    title: tutor ? `${tutor.full_name} · Tutor` : 'Tutor profile',
    description: tutor
      ? `Book ${tutor.full_name} for ${tutor.subjects.map((subject) => subject.name).join(', ') || 'tutoring'} in ${tutor.city || 'online'} on TutorConnect.`
      : 'A verified TutorConnect tutor profile.',
  })

  useEffect(() => {
    setReviewPage(1)
  }, [tutorId])

  function handleFavourite() {
    if (!user) {
      navigate(`/login?redirectTo=${encodeURIComponent(`${location.pathname}${location.search}`)}`)
      return
    }
    void favourites.toggle(tutorId)
  }

  function handleCompare() {
    const result = toggleCompare(tutorId)
    if (result === 'full') toast.error(`You can compare up to ${MAX_COMPARE} tutors at a time.`)
  }

  function handleBook() {
    if (role === 'student') {
      navigate(`/student/book/${tutorId}`)
      return
    }
    if (!user) {
      navigate(
        `/login?redirectTo=${encodeURIComponent(`/student/book/${tutorId}`)}`,
      )
      return
    }
    toast.error('Sign in with a student account to request a session.')
  }

  async function handleMessage() {
    if (!user) {
      navigate(`/login?redirectTo=${encodeURIComponent(`/tutors/${tutorId}`)}`)
      return
    }
    if (role !== 'student') {
      toast.error('Messaging a tutor starts from a student account.')
      return
    }
    setMessaging(true)
    try {
      const conversationId = await getOrCreateConversation(tutorId)
      navigate(`/messages?conversation=${conversationId}`)
    } catch (error) {
      toast.error(toMessage(error, 'Could not open the conversation.'))
    } finally {
      setMessaging(false)
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <Container className="py-16 sm:py-24">
        <EmptyState
          icon={ShieldCheck}
          title="Tutor profiles are not connected in this build"
          description="Individual profiles load from the verified TutorConnect database. Connect the Supabase project to view real qualifications, services, availability, and reviews — no example profile is shown in its place."
          action={
            <Button asChild variant="outline">
              <Link to="/find-tutors">Back to the directory</Link>
            </Button>
          }
        />
      </Container>
    )
  }

  if (!validId) {
    return (
      <Container className="py-16 sm:py-24">
        <EmptyState
          icon={BookOpen}
          title="This tutor link is not valid"
          description="The profile address is malformed. Return to the directory and choose a verified tutor."
          action={
            <Button asChild variant="outline">
              <Link to="/find-tutors">Back to the directory</Link>
            </Button>
          }
        />
      </Container>
    )
  }

  if (profileQuery.isLoading) {
    return (
      <Container className="py-16 sm:py-24">
        <LoadingPanel label="Loading the tutor profile…" />
      </Container>
    )
  }

  if (profileQuery.isError) {
    return (
      <Container className="py-16 sm:py-24">
        <ErrorPanel
          message={toMessage(profileQuery.error, 'This tutor profile could not be loaded.')}
          onRetry={() => void profileQuery.refetch()}
          retrying={profileQuery.isFetching}
        />
      </Container>
    )
  }

  if (!tutor) {
    return (
      <Container className="py-16 sm:py-24">
        <EmptyState
          icon={BookOpen}
          title="This tutor is not published"
          description="The profile may be awaiting verification, unpublished, or no longer available. Only verified, published tutors appear in the directory."
          action={
            <Button asChild variant="outline">
              <Link to="/find-tutors">Back to the directory</Link>
            </Button>
          }
        />
      </Container>
    )
  }

  const modeLabels = tutor.modes.map((mode) => teachingModeLabels[mode.mode])
  const reviews = reviewsQuery.data?.reviews ?? []
  const reviewTotal = reviewsQuery.data?.total ?? 0

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-border/60 pt-10 pb-12 sm:pt-14 sm:pb-16">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-40 left-1/4 size-[32rem] rounded-full bg-brand-lavender/35 blur-3xl" />
          <div className="absolute top-10 right-0 size-[24rem] rounded-full bg-brand-cyan/10 blur-3xl" />
          <div className="absolute inset-0 bg-grid-fine opacity-50 mask-fade-b" />
        </div>

        <Container>
          <Link
            to="/find-tutors"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-brand-violet"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to the directory
          </Link>

          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
            <div className="rounded-[2rem] border border-white/80 bg-white/80 p-6 shadow-soft backdrop-blur-sm sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <Avatar src={tutor.avatar_url} name={tutor.full_name} size="xl" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="success">
                      <BadgeCheck aria-hidden="true" />
                      Verified tutor
                    </Badge>
                    {modeLabels.map((mode) => (
                      <Badge key={mode} variant="cyan">
                        {mode === 'Online' ? (
                          <MonitorSmartphone aria-hidden="true" />
                        ) : (
                          <MapPin aria-hidden="true" />
                        )}
                        {mode}
                      </Badge>
                    ))}
                  </div>
                  <h1 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.4rem)] leading-[1.02] font-extrabold tracking-[-0.045em] text-brand-ink">
                    {tutor.full_name}
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {tutor.headline || 'Verified tutor on TutorConnect.'}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                    <RatingStars
                      rating={tutor.average_rating}
                      reviewCount={tutor.review_count}
                      size="sm"
                    />
                    {tutor.city ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5 text-brand-violet" aria-hidden="true" />
                        {[tutor.area, tutor.city].filter(Boolean).join(', ')}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="size-3.5 text-brand-violet" aria-hidden="true" />
                      {tutor.experience_years} year{tutor.experience_years === 1 ? '' : 's'} of
                      teaching
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <UsersRound className="size-3.5 text-brand-violet" aria-hidden="true" />
                      {tutor.total_students} student{tutor.total_students === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2">
                    <Button type="button" variant="gradient" size="lg" onClick={handleBook}>
                      Request a session
                      <ArrowUpRight aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={handleFavourite}
                      disabled={favourites.isPending}
                      aria-pressed={favourites.favouriteIds.has(tutor.tutor_id)}
                    >
                      <Heart
                        className={cn(
                          favourites.favouriteIds.has(tutor.tutor_id) && 'fill-rose-500 text-rose-500',
                        )}
                        aria-hidden="true"
                      />
                      {favourites.favouriteIds.has(tutor.tutor_id) ? 'Saved' : 'Save tutor'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => void handleMessage()}
                      disabled={messaging}
                    >
                      {messaging ? (
                        <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                      ) : (
                        <MessageSquare aria-hidden="true" />
                      )}
                      Message tutor
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="lg"
                      onClick={handleCompare}
                      aria-pressed={compareIds.includes(tutor.tutor_id)}
                    >
                      <Sparkles aria-hidden="true" />
                      {compareIds.includes(tutor.tutor_id) ? 'In comparison' : 'Compare'}
                    </Button>
                    {user && user.id !== tutor.tutor_id ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="lg"
                        onClick={() => setReportOpen(true)}
                      >
                        <Flag aria-hidden="true" />
                        Report profile
                      </Button>
                    ) : null}
                  </div>

                  {role === 'tutor' || role === 'admin' ? (
                    <p className="mt-3 text-[11px] text-muted-foreground">
                      Booking is available from a student account. You are signed in as a{' '}
                      {role}.
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-8 grid gap-3 border-t border-border/70 pt-6 sm:grid-cols-3">
                <div className="rounded-2xl bg-secondary/70 p-4">
                  <p className="text-[10px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                    Completed sessions
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-brand-ink">
                    {tutor.completed_sessions}
                  </p>
                </div>
                <div className="rounded-2xl bg-secondary/70 p-4">
                  <p className="text-[10px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                    Reviews
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-brand-ink">
                    {tutor.review_count}
                  </p>
                </div>
                <div className="rounded-2xl bg-secondary/70 p-4">
                  <p className="text-[10px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                    Member since
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-brand-ink">
                    {formatDate(tutor.created_at, { month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>
            </div>

            <aside className="space-y-4 lg:sticky lg:top-24">
              <div className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
                <h2 className="font-display text-base font-extrabold text-brand-ink">
                  Teaching services
                </h2>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  Rates are independent per mode. The booking stores the agreed rate so later price
                  changes never alter an existing session.
                </p>
                <ul className="mt-4 space-y-3">
                  {tutor.modes.length === 0 ? (
                    <li className="text-xs text-muted-foreground">No services published yet.</li>
                  ) : (
                    tutor.modes.map((mode) => (
                      <li
                        key={mode.id}
                        className="rounded-xl border border-border/70 bg-brand-paper/70 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-ink">
                            {mode.mode === 'online' ? (
                              <MonitorSmartphone className="size-3.5 text-brand-violet" aria-hidden="true" />
                            ) : (
                              <MapPin className="size-3.5 text-brand-cyan" aria-hidden="true" />
                            )}
                            {teachingModeLabels[mode.mode]}
                          </span>
                          <span className="font-display text-sm font-extrabold text-brand-ink">
                            {formatMoney(mode.hourly_rate, mode.currency)}
                            <span className="ml-0.5 font-sans text-[10px] font-medium text-muted-foreground">
                              /hr
                            </span>
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] text-muted-foreground">
                          {mode.min_duration_minutes}–{mode.max_duration_minutes} minute sessions ·
                          default {mode.default_duration_minutes} min
                        </p>
                        {mode.mode === 'in_person' ? (
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {[
                              mode.travel_available ? 'Travels to students' : null,
                              mode.student_visits ? 'Students can visit' : null,
                              mode.external_meeting_allowed ? 'External meeting possible' : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || 'Location agreed after booking'}
                          </p>
                        ) : null}
                      </li>
                    ))
                  )}
                </ul>
                <Button type="button" variant="default" className="mt-4 w-full" onClick={handleBook}>
                  Choose a time
                </Button>
              </div>

              <div className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
                <h2 className="font-display text-base font-extrabold text-brand-ink">
                  Weekly availability
                </h2>
                <div className="mt-3 space-y-2">
                  {tutor.availability.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No recurring slots published. Ask about a time from your booking request.
                    </p>
                  ) : (
                    Array.from(new Set(tutor.availability.map((slot) => slot.day_of_week))).map(
                      (day) => (
                        <div key={day} className="flex items-start justify-between gap-3 text-xs">
                          <span className="font-semibold text-brand-ink">{dayLabels[day]}</span>
                          <span className="text-right text-muted-foreground">
                            {tutor.availability
                              .filter((slot) => slot.day_of_week === day)
                              .map((slot) => `${slot.start_time}–${slot.end_time}`)
                              .join(', ')}
                          </span>
                        </div>
                      ),
                    )
                  )}
                </div>
                <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
                  Times use the tutor&apos;s timezone ({tutor.timezone}). The booking flow converts
                  them to yours before you confirm.
                </p>
              </div>

              {tutor.service_areas.length > 0 ? (
                <div className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
                  <h2 className="font-display text-base font-extrabold text-brand-ink">
                    In-person service areas
                  </h2>
                  <ul className="mt-3 space-y-2">
                    {tutor.service_areas.map((area) => (
                      <li key={area.id} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <MapPin className="mt-0.5 size-3.5 shrink-0 text-brand-cyan" aria-hidden="true" />
                        <span>
                          {[area.area, area.city].filter(Boolean).join(', ')}
                          {area.radius_km ? ` · up to ${area.radius_km} km` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
                    Only approximate areas are shown. Private residential addresses are never
                    published.
                  </p>
                </div>
              ) : null}
            </aside>
          </div>
        </Container>
      </section>

      <section className="py-12 sm:py-16">
        <Container>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
            <div className="min-w-0 space-y-5">
              <div className="rounded-[1.75rem] border border-border/80 bg-white p-6 shadow-soft sm:p-7">
                <h2 className="font-display text-xl font-extrabold tracking-tight text-brand-ink">
                  About {tutor.full_name.split(/\s+/)[0]}
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {tutor.bio || 'This tutor has not added a biography yet.'}
                </p>
                {tutor.teaching_methodology ? (
                  <div className="mt-5 rounded-2xl bg-brand-paper/80 p-4">
                    <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-brand-ink">
                      <GraduationCap className="size-4 text-brand-violet" aria-hidden="true" />
                      Teaching methodology
                    </h3>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                      {tutor.teaching_methodology}
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="rounded-[1.75rem] border border-border/80 bg-white p-6 shadow-soft sm:p-7">
                <h2 className="font-display text-xl font-extrabold tracking-tight text-brand-ink">
                  Subjects and levels
                </h2>
                {tutor.subjects.length === 0 ? (
                  <p className="mt-3 text-sm text-muted-foreground">No subjects published yet.</p>
                ) : (
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {tutor.subjects.map((subject) => (
                      <li key={subject.id} className="rounded-2xl border border-border/70 p-4">
                        <p className="flex items-center gap-1.5 font-display text-sm font-bold text-brand-ink">
                          <BookOpen className="size-4 text-brand-violet" aria-hidden="true" />
                          {subject.name}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {subject.levels.map((level) => (
                            <Badge key={level.id} variant="secondary" className="px-2 py-0.5 text-[10px]">
                              {level.name}
                            </Badge>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {tutor.qualifications.length > 0 ? (
                <div className="rounded-[1.75rem] border border-border/80 bg-white p-6 shadow-soft sm:p-7">
                  <h2 className="font-display text-xl font-extrabold tracking-tight text-brand-ink">
                    Qualifications
                  </h2>
                  <ul className="mt-4 space-y-4">
                    {tutor.qualifications.map((qualification) => (
                      <li key={qualification.id} className="border-l-2 border-brand-lavender pl-4">
                        <p className="font-display text-sm font-bold text-brand-ink">
                          {qualification.qualification}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {qualification.institution}
                          {qualification.field_of_study ? ` · ${qualification.field_of_study}` : ''}
                          {qualification.start_year || qualification.end_year
                            ? ` · ${qualification.start_year ?? ''}${qualification.end_year ? `–${qualification.end_year}` : ''}`
                            : ''}
                        </p>
                        {qualification.description ? (
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {qualification.description}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {tutor.verified_certificates.length > 0 ? (
                <div className="rounded-[1.75rem] border border-border/80 bg-white p-6 shadow-soft sm:p-7">
                  <h2 className="font-display text-xl font-extrabold tracking-tight text-brand-ink">
                    Verified certificates
                  </h2>
                  <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                    {tutor.verified_certificates.map((certificate) => (
                      <li
                        key={certificate.id}
                        className="flex items-start gap-2 rounded-xl border border-green-200/70 bg-green-50/60 p-3 text-xs"
                      >
                        <BadgeCheck className="mt-0.5 size-4 shrink-0 text-green-700" aria-hidden="true" />
                        <span>
                          <span className="font-semibold text-green-950">{certificate.title}</span>
                          <span className="mt-0.5 block text-green-900/70">
                            {certificate.issuer || 'Issuer not listed'}
                            {certificate.issued_at ? ` · ${formatDate(certificate.issued_at)}` : ''}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="rounded-[1.75rem] border border-border/80 bg-white p-6 shadow-soft sm:p-7">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-extrabold tracking-tight text-brand-ink">
                      Student reviews
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Reviews come only from completed sessions and are never invented.
                    </p>
                  </div>
                  <RatingStars
                    rating={tutor.average_rating}
                    reviewCount={tutor.review_count}
                    size="md"
                  />
                </div>

                {reviewsQuery.isLoading ? (
                  <LoadingPanel className="mt-4 min-h-28" label="Loading reviews…" />
                ) : reviewsQuery.isError ? (
                  <p className="mt-4 rounded-xl bg-red-50 p-4 text-xs text-red-800">
                    {toMessage(reviewsQuery.error, 'Reviews could not be loaded.')}
                  </p>
                ) : reviews.length === 0 ? (
                  <div className="mt-5 rounded-2xl border border-dashed border-border p-6 text-center">
                    <Quote className="mx-auto size-6 text-muted-foreground/50" aria-hidden="true" />
                    <p className="mt-2 font-display text-sm font-bold text-brand-ink">
                      No reviews yet
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      After a completed session, the student can leave the first genuine review.
                    </p>
                  </div>
                ) : (
                  <>
                    <ul className="mt-5 space-y-4">
                      {reviews.map((review) => (
                        <li key={review.review_id} className="rounded-2xl border border-border/70 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-display text-sm font-bold text-brand-ink">
                              {review.student_name}
                            </p>
                            <span className="inline-flex items-center gap-1 text-xs">
                              {Array.from({ length: 5 }).map((_, index) => (
                                <Star
                                  key={index}
                                  className={cn(
                                    'size-3.5',
                                    index < Number(review.rating)
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-muted-foreground/30',
                                  )}
                                  aria-hidden="true"
                                />
                              ))}
                              <span className="ml-1 font-semibold text-brand-ink">
                                {Number(review.rating)}.0
                              </span>
                            </span>
                          </div>
                          {review.review_text ? (
                            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                              {review.review_text}
                            </p>
                          ) : null}
                          <p className="mt-2 flex items-center gap-2 text-[10px] text-muted-foreground">
                            {formatDate(review.created_at)}
                            {user ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setReportReview({
                                    id: review.review_id,
                                    label: `a review of ${tutor.full_name}`,
                                  })
                                }
                                className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                              >
                                <Flag className="size-2.5" aria-hidden="true" />
                                Report
                              </button>
                            ) : null}
                          </p>
                        </li>
                      ))}
                    </ul>
                    {reviewTotal > reviews.length ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="mt-4 w-full sm:w-auto"
                        onClick={() => setReviewPage((page) => page + 1)}
                        disabled={reviewsQuery.isFetching}
                      >
                        {reviewsQuery.isFetching ? 'Loading…' : 'Load more reviews'}
                      </Button>
                    ) : null}
                  </>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <StatusNote tone="info" title="How booking works">
                Send a request with your preferred time. The tutor accepts or declines it, and you
                receive an in-app notification. No payment is collected inside TutorConnect; lesson
                fees are agreed directly with the tutor.
              </StatusNote>
              <div className="rounded-[1.75rem] border border-brand-lavender/60 bg-brand-lavender-soft/60 p-5">
                <h2 className="flex items-center gap-1.5 font-display text-base font-extrabold text-brand-ink">
                  <CalendarDays className="size-4 text-brand-violet" aria-hidden="true" />
                  Before you book
                </h2>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
                  <li>Check the subject and education level match your goal.</li>
                  <li>Review the mode-specific rate and duration.</li>
                  <li>Choose a time inside the published weekly availability.</li>
                  <li>Share a safe meeting location — never a private address in public notes.</li>
                </ul>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <CompareTray />
      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        targetType="profile"
        targetId={tutor.tutor_id}
        targetLabel={tutor.full_name}
      />
      <ReportDialog
        open={Boolean(reportReview)}
        onOpenChange={(open) => {
          if (!open) setReportReview(null)
        }}
        targetType="review"
        targetId={reportReview?.id ?? ''}
        targetLabel={reportReview?.label ?? 'this review'}
      />
    </>
  )
}

export default TutorProfilePage
