import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz'
import {
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquare,
  MonitorSmartphone,
  RotateCcw,
  Star,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { Avatar } from '@/components/common/avatar'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { StatusNote } from '@/components/common/status-note'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatMoney, toMessage } from '@/lib/supabase/data'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth-provider'
import {
  cancelBooking,
  completeBooking,
  fetchStudentBookings,
  fetchTutorBookings,
  requestReschedule,
  respondToBooking,
  respondToReschedule,
} from '@/services/bookings'
import { submitReview } from '@/services/learning'
import type { BookingListItem, BookingStatus } from '@/types/bookings'
import { bookingStatusLabels, bookingStatusVariants, locationLabels } from '@/types/bookings'
import { teachingModeLabels } from '@/types/marketplace'

type BookingsPageProps = { role: 'student' | 'tutor' }

const statusFilters: { value: BookingStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'rejected', label: 'Declined' },
]

function canJoin(booking: BookingListItem) {
  if (booking.status !== 'accepted' && booking.status !== 'rescheduled') return false
  const start = new Date(booking.starts_at).getTime()
  const end = new Date(booking.ends_at).getTime()
  const now = Date.now()
  return now >= start - 15 * 60_000 && now <= end
}

export function BookingsPage({ role }: BookingsPageProps) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState<BookingStatus | 'all'>('all')
  const [reason, setReason] = useState('')
  const [actionTarget, setActionTarget] = useState<{ booking: BookingListItem; action: 'reject' | 'cancel' } | null>(null)
  const [rescheduleTarget, setRescheduleTarget] = useState<BookingListItem | null>(null)
  const [rescheduleDate, setRescheduleDate] = useState('')
  const [rescheduleTime, setRescheduleTime] = useState('')
  const [rescheduleReason, setRescheduleReason] = useState('')
  const [reviewTarget, setReviewTarget] = useState<BookingListItem | null>(null)
  const [reviewRating, setReviewRating] = useState('5')
  const [reviewText, setReviewText] = useState('')

  useDocumentMeta({
    title: role === 'student' ? 'My bookings' : 'Booking requests',
    description:
      role === 'student'
        ? 'Track your TutorConnect session requests, reschedules, and completed lessons.'
        : 'Accept, decline, reschedule, and complete TutorConnect session requests.',
    noIndex: true,
  })

  const bookingsQuery = useQuery({
    queryKey: ['bookings', role, user?.id],
    queryFn: () =>
      role === 'student' ? fetchStudentBookings(user!.id) : fetchTutorBookings(user!.id),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['bookings'] })
    void queryClient.invalidateQueries({ queryKey: ['student-dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['tutor-dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['notifications'] })
  }

  const actionMutation = useMutation({
    mutationFn: async (input: {
      booking: BookingListItem
      action: 'accept' | 'reject' | 'cancel' | 'complete'
      reason?: string
    }) => {
      if (input.action === 'accept' || input.action === 'reject') {
        return await respondToBooking(input.booking.id, input.action, input.reason)
      }
      if (input.action === 'cancel') {
        await cancelBooking(input.booking.id, input.reason)
      } else {
        await completeBooking(input.booking.id)
      }
    },
    onSuccess: (result, variables) => {
      if (
        (variables.action === 'accept' && result !== 'accepted') ||
        (variables.action === 'reject' && result !== 'rejected')
      ) {
        toast.error(
          result === 'cancelled'
            ? 'This request had expired or its session time had passed; it was closed.'
            : 'This request is no longer pending.',
        )
      } else {
        toast.success(
          variables.action === 'accept'
            ? 'Booking accepted. The student has been notified.'
            : variables.action === 'reject'
              ? 'Booking declined with a recorded reason.'
              : variables.action === 'cancel'
                ? 'Booking cancelled.'
                : 'Session marked complete. The student can now leave a review.',
        )
      }
      setActionTarget(null)
      setReason('')
      refresh()
    },
    onError: (error) => toast.error(toMessage(error, 'The booking action could not be completed.')),
  })

  const rescheduleMutation = useMutation({
    mutationFn: async () => {
      if (!rescheduleTarget) throw new Error('Choose a booking first.')
      if (!rescheduleDate || !rescheduleTime) throw new Error('Choose the proposed date and time.')
      // The dialog states times use the booking timezone; converting with the
      // browser's local zone would shift the proposed instant.
      const startsAt = fromZonedTime(
        `${rescheduleDate}T${rescheduleTime}:00`,
        rescheduleTarget.timezone || 'UTC',
      )
      if (Number.isNaN(startsAt.getTime())) throw new Error('Choose a valid date and time.')
      await requestReschedule({
        bookingId: rescheduleTarget.id,
        proposedStartsAt: startsAt.toISOString(),
        proposedDurationMinutes: rescheduleTarget.duration_minutes,
        reason: rescheduleReason.trim() || null,
      })
    },
    onSuccess: () => {
      toast.success('Reschedule request sent. The other participant must respond.')
      setRescheduleTarget(null)
      setRescheduleDate('')
      setRescheduleTime('')
      setRescheduleReason('')
      refresh()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not request a new time.')),
  })

  const rescheduleResponseMutation = useMutation({
    mutationFn: async ({ requestId, action }: { requestId: string; action: 'accept' | 'reject' }) => {
      await respondToReschedule(requestId, action)
    },
    onSuccess: (_data, variables) => {
      toast.success(variables.action === 'accept' ? 'New time confirmed.' : 'Reschedule declined.')
      refresh()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not respond to the reschedule.')),
  })

  const reviewMutation = useMutation({
    mutationFn: async () => {
      if (!reviewTarget) throw new Error('Choose a completed booking.')
      await submitReview(reviewTarget.id, Number(reviewRating), reviewText.trim() || null)
    },
    onSuccess: () => {
      toast.success('Review submitted. It is linked to the completed booking.')
      setReviewTarget(null)
      setReviewRating('5')
      setReviewText('')
      refresh()
      void queryClient.invalidateQueries({ queryKey: ['tutor-reviews'] })
      void queryClient.invalidateQueries({ queryKey: ['tutor-profile'] })
    },
    onError: (error) => toast.error(toMessage(error, 'Could not submit the review.')),
  })

  const bookings = useMemo(() => bookingsQuery.data ?? [], [bookingsQuery.data])
  const visible = filter === 'all' ? bookings : bookings.filter((booking) => booking.status === filter)
  const counts = useMemo(
    () => ({
      pending: bookings.filter((booking) => booking.status === 'pending').length,
      upcoming: bookings.filter(
        (booking) =>
          (booking.status === 'accepted' || booking.status === 'rescheduled') &&
          new Date(booking.starts_at).getTime() > Date.now() - 60 * 60_000,
      ).length,
      completed: bookings.filter((booking) => booking.status === 'completed').length,
    }),
    [bookings],
  )

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow={role === 'student' ? 'Student workspace' : 'Tutor workspace'}
        title={role === 'student' ? 'My bookings' : 'Booking requests'}
        description={
          role === 'student'
            ? 'Every request, acceptance, reschedule, and completed session is recorded. No booking is confirmed until the tutor accepts.'
            : 'Respond to real student requests, propose a new time, and mark finished sessions complete.'
        }
        actions={
          role === 'student' ? (
            <Button asChild variant="gradient">
              <Link to="/find-tutors">
                <CalendarPlus aria-hidden="true" />
                Book a session
              </Link>
            </Button>
          ) : null
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Pending', value: counts.pending, icon: Clock3 },
          { label: 'Upcoming', value: counts.upcoming, icon: CalendarDays },
          { label: 'Completed', value: counts.completed, icon: CheckCircle2 },
        ].map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex items-center gap-3 rounded-2xl border border-border/70 bg-white p-4 shadow-soft"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-brand-violet">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-xl font-extrabold text-brand-ink">{value}</p>
              <p className="text-[11px] text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-border/70 bg-white p-1.5 shadow-soft">
        {statusFilters.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setFilter(option.value)}
            aria-pressed={filter === option.value}
            className={cn(
              'shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition-colors',
              filter === option.value
                ? 'bg-brand-navy text-white'
                : 'text-brand-ink/70 hover:bg-secondary',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {!isSupabaseConfigured ? (
        <StatusNote tone="warning" title="Bookings need the backend">
          Session requests are stored and checked in PostgreSQL. Link the Supabase project and sign
          in with an email-verified account to see real bookings.
        </StatusNote>
      ) : bookingsQuery.isLoading ? (
        <SkeletonCards count={3} />
      ) : bookingsQuery.isError ? (
        <ErrorPanel
          message={toMessage(bookingsQuery.error, 'Bookings could not be loaded.')}
          onRetry={() => void bookingsQuery.refetch()}
          retrying={bookingsQuery.isFetching}
        />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={role === 'student' ? 'No bookings yet' : 'No booking requests yet'}
          description={
            role === 'student'
              ? 'When you send a request from a tutor profile it appears here with its real status. Nothing is pre-filled.'
              : 'Student requests appear here as soon as they are sent. Your profile must be verified and published to receive them.'
          }
          action={
            role === 'student' ? (
              <Button asChild variant="default">
                <Link to="/find-tutors">Find a tutor</Link>
              </Button>
            ) : (
              <Button asChild variant="outline">
                <Link to="/tutor/profile">Finish your profile</Link>
              </Button>
            )
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No bookings in this status"
          description="Choose another filter to see the rest of your real booking history."
          action={
            <Button type="button" variant="outline" onClick={() => setFilter('all')}>
              Show all bookings
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {visible.map((booking) => {
            const start = new Date(booking.starts_at)
            const end = new Date(booking.ends_at)
            const timezone = booking.timezone || 'UTC'
            const joinable = canJoin(booking)
            const canReview =
              role === 'student' && booking.status === 'completed' && !booking.review_id
            return (
              <li
                key={booking.id}
                className="rounded-[1.75rem] border border-border/80 bg-white p-4 shadow-soft sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <Avatar
                      src={booking.counterpart_avatar_url}
                      name={booking.counterpart_name}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate font-display text-base font-extrabold text-brand-ink">
                          {booking.subject_name}
                        </h2>
                        <Badge variant={bookingStatusVariants[booking.status]}>
                          {bookingStatusLabels[booking.status]}
                        </Badge>
                        {booking.reschedule_request ? (
                          <Badge variant="warning">Reschedule pending</Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {role === 'student' ? 'Tutor' : 'Student'}: {booking.counterpart_name}
                      </p>
                      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-ink/80">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="size-3.5 text-brand-violet" aria-hidden="true" />
                          {formatInTimeZone(start, timezone, 'EEE d MMM yyyy')}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="size-3.5 text-brand-violet" aria-hidden="true" />
                          {formatInTimeZone(start, timezone, 'h:mm a')}–
                          {formatInTimeZone(end, timezone, 'h:mm a')} ({booking.duration_minutes} min)
                        </span>
                        <span className="inline-flex items-center gap-1">
                          {booking.teaching_mode === 'online' ? (
                            <MonitorSmartphone className="size-3.5 text-brand-cyan" aria-hidden="true" />
                          ) : (
                            <MapPin className="size-3.5 text-brand-cyan" aria-hidden="true" />
                          )}
                          {teachingModeLabels[booking.teaching_mode]}
                        </span>
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {locationLabels[booking.location_type]}
                        {booking.location_text ? ` · ${booking.location_text}` : ''}
                      </p>
                      {booking.student_notes ? (
                        <p className="mt-2 rounded-xl bg-brand-paper/80 p-2.5 text-[11px] leading-relaxed text-brand-ink/75">
                          “{booking.student_notes}”
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="shrink-0 text-left sm:text-right">
                    <p className="font-display text-lg font-extrabold text-brand-ink">
                      {formatMoney(booking.total_price, booking.currency)}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {formatMoney(booking.agreed_hourly_rate, booking.currency)}/hr agreed rate
                    </p>
                  </div>
                </div>

                {booking.reschedule_request ? (
                  <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3">
                    <p className="text-xs text-amber-950">
                      <span className="font-semibold">Proposed new time:</span>{' '}
                      {formatInTimeZone(
                        new Date(booking.reschedule_request.proposed_starts_at),
                        timezone,
                        'EEE d MMM yyyy, h:mm a',
                      )}
                      {booking.reschedule_request.reason
                        ? ` · ${booking.reschedule_request.reason}`
                        : ''}
                    </p>
                    {booking.reschedule_request.requested_by !== user?.id ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="default"
                          disabled={rescheduleResponseMutation.isPending}
                          onClick={() =>
                            rescheduleResponseMutation.mutate({
                              requestId: booking.reschedule_request!.id,
                              action: 'accept',
                            })
                          }
                        >
                          <Check aria-hidden="true" />
                          Accept new time
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={rescheduleResponseMutation.isPending}
                          onClick={() =>
                            rescheduleResponseMutation.mutate({
                              requestId: booking.reschedule_request!.id,
                              action: 'reject',
                            })
                          }
                        >
                          <X aria-hidden="true" />
                          Keep original time
                        </Button>
                      </div>
                    ) : (
                      <p className="mt-1 text-[11px] text-amber-900/70">
                        Waiting for the other participant to respond.
                      </p>
                    )}
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                  {role === 'tutor' && booking.status === 'pending' ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="default"
                        disabled={actionMutation.isPending}
                        onClick={() =>
                          actionMutation.mutate({ booking, action: 'accept' })
                        }
                      >
                        <Check aria-hidden="true" />
                        Accept
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setActionTarget({ booking, action: 'reject' })
                          setReason('')
                        }}
                      >
                        <X aria-hidden="true" />
                        Decline
                      </Button>
                    </>
                  ) : null}

                  {booking.status === 'accepted' || booking.status === 'rescheduled' ? (
                    <>
                      {booking.classroom_url ? (
                        <Button asChild size="sm" variant="gradient">
                          <Link to={`/classroom/${booking.id}`}>
                            <ExternalLink aria-hidden="true" />
                            {joinable ? 'Join classroom' : 'Classroom'}
                          </Link>
                        </Button>
                      ) : null}
                      <Button asChild size="sm" variant="outline">
                        <Link to={`/messages?booking=${booking.id}`}>
                          <MessageSquare aria-hidden="true" />
                          Message
                        </Link>
                      </Button>
                      {booking.reschedule_request ? null : (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setRescheduleTarget(booking)
                            setRescheduleDate(
                              formatInTimeZone(new Date(booking.starts_at), timezone, 'yyyy-MM-dd'),
                            )
                            setRescheduleTime(
                              formatInTimeZone(new Date(booking.starts_at), timezone, 'HH:mm'),
                            )
                            setRescheduleReason('')
                          }}
                        >
                          <RotateCcw aria-hidden="true" />
                          Reschedule
                        </Button>
                      )}
                      {role === 'tutor' ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={actionMutation.isPending}
                          onClick={() => actionMutation.mutate({ booking, action: 'complete' })}
                        >
                          <CheckCircle2 aria-hidden="true" />
                          Mark complete
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-red-50 hover:text-destructive"
                        onClick={() => {
                          setActionTarget({ booking, action: 'cancel' })
                          setReason('')
                        }}
                      >
                        <X aria-hidden="true" />
                        Cancel
                      </Button>
                    </>
                  ) : null}

                  {canReview ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="default"
                      onClick={() => {
                        setReviewTarget(booking)
                        setReviewRating('5')
                        setReviewText('')
                      }}
                    >
                      <Star aria-hidden="true" />
                      Leave a review
                    </Button>
                  ) : null}

                  {booking.review_id ? (
                    <Badge variant="success">
                      <Star aria-hidden="true" />
                      Review {booking.review_rating}/5
                    </Badge>
                  ) : null}

                  {booking.status === 'completed' ? (
                    <Link
                      to={`/student/progress`}
                      className="text-[11px] font-semibold text-brand-violet hover:underline"
                    >
                      View learning record
                    </Link>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <Dialog
        open={Boolean(actionTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setActionTarget(null)
            setReason('')
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionTarget?.action === 'reject' ? 'Decline this request?' : 'Cancel this booking?'}
            </DialogTitle>
            <DialogDescription>
              {actionTarget?.action === 'reject'
                ? 'The student is notified immediately. A short reason helps them choose another time.'
                : 'Cancelling frees the time for both participants and records the change in the booking history.'}
            </DialogDescription>
          </DialogHeader>
          <label className="text-xs font-semibold text-brand-ink" htmlFor="booking-action-reason">
            Reason (optional)
          </label>
          <Textarea
            id="booking-action-reason"
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="e.g. I have an unavoidable exam duty at that time."
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setActionTarget(null)}>
              Keep booking
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={actionMutation.isPending}
              onClick={() => {
                if (!actionTarget) return
                actionMutation.mutate({
                  booking: actionTarget.booking,
                  action: actionTarget.action,
                  reason: reason.trim() || undefined,
                })
              }}
            >
              {actionMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : null}
              {actionTarget?.action === 'reject' ? 'Decline request' : 'Cancel booking'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(rescheduleTarget)}
        onOpenChange={(open) => !open && setRescheduleTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Propose a new time</DialogTitle>
            <DialogDescription>
              The other participant must accept before the booking moves. The original time stays
              reserved while the request is pending.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-brand-ink" htmlFor="reschedule-date">
                Date
              </label>
              <Input
                id="reschedule-date"
                type="date"
                className="mt-1"
                value={rescheduleDate}
                onChange={(event) => setRescheduleDate(event.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-brand-ink" htmlFor="reschedule-time">
                Start time
              </label>
              <Input
                id="reschedule-time"
                type="time"
                className="mt-1"
                value={rescheduleTime}
                onChange={(event) => setRescheduleTime(event.target.value)}
              />
            </div>
          </div>
          <label className="text-xs font-semibold text-brand-ink" htmlFor="reschedule-reason">
            Reason (optional)
          </label>
          <Textarea
            id="reschedule-reason"
            rows={2}
            maxLength={500}
            value={rescheduleReason}
            onChange={(event) => setRescheduleReason(event.target.value)}
          />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Times use the booking timezone ({rescheduleTarget?.timezone ?? 'UTC'}). The server
            re-checks availability, blocks, and conflicts before changing anything.
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRescheduleTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={rescheduleMutation.isPending}
              onClick={() => rescheduleMutation.mutate()}
            >
              {rescheduleMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <RotateCcw aria-hidden="true" />
              )}
              Send request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => {
          if (!open) setReviewTarget(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review {reviewTarget?.counterpart_name}</DialogTitle>
            <DialogDescription>
              Reviews are allowed only after a completed session, once per booking. They are public
              on the tutor profile unless a moderator hides them.
            </DialogDescription>
          </DialogHeader>
          <div>
            <label className="text-xs font-semibold text-brand-ink" htmlFor="review-rating">
              Rating
            </label>
            <Select
              id="review-rating"
              className="mt-1"
              value={reviewRating}
              onChange={(event) => setReviewRating(event.target.value)}
            >
              {[5, 4, 3, 2, 1].map((rating) => (
                <option key={rating} value={rating}>
                  {rating} star{rating === 1 ? '' : 's'}
                </option>
              ))}
            </Select>
          </div>
          <label className="text-xs font-semibold text-brand-ink" htmlFor="review-text">
            Review (optional)
          </label>
          <Textarea
            id="review-text"
            rows={4}
            maxLength={2000}
            value={reviewText}
            onChange={(event) => setReviewText(event.target.value)}
            placeholder="What worked well? Be specific and fair."
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="gradient"
              disabled={reviewMutation.isPending}
              onClick={() => reviewMutation.mutate()}
            >
              {reviewMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Star aria-hidden="true" />
              )}
              Submit review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function StudentBookingsPage() {
  return <BookingsPage role="student" />
}

export function TutorBookingsPage() {
  return <BookingsPage role="tutor" />
}

export default BookingsPage
