import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatInTimeZone } from 'date-fns-tz'
import {
  ArrowLeft,
  Check,
  Clock3,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  LogOut,
  MonitorPlay,
  ShieldCheck,
  Video,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Avatar } from '@/components/common/avatar'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, LoadingPanel } from '@/components/common/data-states'
import { FormField } from '@/components/common/form-field'
import { PageHeading } from '@/components/common/page-heading'
import { StatusNote } from '@/components/common/status-note'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatMoney, toMessage } from '@/lib/supabase/data'
import { useAuth } from '@/providers/auth-provider'
import {
  createJitsiRoom,
  endClassroom,
  fetchClassroomContext,
  setClassroomLink,
  startClassroom,
} from '@/services/classroom'
import { bookingStatusLabels } from '@/types/bookings'
import { teachingModeLabels } from '@/types/marketplace'

const startWindowMs = 30 * 60 * 1000
const endWindowMs = 2 * 60 * 60 * 1000

export function ClassroomPage() {
  const { bookingId = '' } = useParams()
  const { user, profile, role } = useAuth()
  const queryClient = useQueryClient()
  const [link, setLink] = useState('')
  const [showLinkForm, setShowLinkForm] = useState(false)

  useDocumentMeta({
    title: 'Online classroom',
    description: 'A secure TutorConnect session room available only to the booked student and tutor.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['classroom', bookingId],
    queryFn: () => fetchClassroomContext(bookingId),
    enabled: isSupabaseConfigured && Boolean(bookingId) && Boolean(user),
    refetchInterval: 30_000,
  })

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['classroom', bookingId] })
    void queryClient.invalidateQueries({ queryKey: ['bookings'] })
  }

  const startMutation = useMutation({
    mutationFn: () => startClassroom(bookingId),
    onSuccess: () => {
      toast.success('Session started. The meeting room is now open.')
      refresh()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not start the session.')),
  })

  const endMutation = useMutation({
    mutationFn: () => endClassroom(bookingId),
    onSuccess: () => {
      toast.success('Session ended.')
      refresh()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not end the session.')),
  })

  const linkMutation = useMutation({
    mutationFn: () => setClassroomLink(bookingId, link.trim()),
    onSuccess: () => {
      toast.success('Meeting link saved. The student has been notified.')
      setLink('')
      setShowLinkForm(false)
      refresh()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not save the meeting link.')),
  })

  const jitsiMutation = useMutation({
    mutationFn: () => createJitsiRoom(bookingId),
    onSuccess: () => {
      toast.success('Free Jitsi room created. The student has been notified.')
      refresh()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not create the Jitsi room.')),
  })

  if (!isSupabaseConfigured) {
    return (
      <div className="space-y-6">
        <PageHeading
          eyebrow="Session room"
          title="Online classroom"
          description="The classroom is available only to the booked student and tutor."
        />
        <EmptyState
          icon={MonitorPlay}
          title="The classroom needs the backend"
          description="Classroom access is enforced by row-level security. Link the Supabase project and open a real accepted booking."
          action={
            <Button asChild variant="outline">
              <Link to="/find-tutors">Find a tutor</Link>
            </Button>
          }
        />
      </div>
    )
  }

  if (!bookingId) {
    return <ErrorPanel message="Choose a booking before opening the classroom." />
  }

  if (query.isLoading) return <LoadingPanel label="Checking your session access…" />

  if (query.isError) {
    return (
      <ErrorPanel
        message={toMessage(query.error, 'This session could not be loaded.')}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    )
  }

  const context = query.data
  if (!context) {
    return (
      <div className="space-y-6">
        <PageHeading eyebrow="Session room" title="Session not available" />
        <EmptyState
          icon={ShieldCheck}
          title="Only participants can open this room"
          description="If you believe you should have access, open the booking from your dashboard. Rooms are never public."
          action={
            <Button asChild variant="outline">
              <Link to={role === 'tutor' ? '/tutor/bookings' : '/student/bookings'}>
                Back to bookings
              </Link>
            </Button>
          }
        />
      </div>
    )
  }

  const { booking, classroom, participants } = context
  const viewerIsTutor = user?.id === booking.tutor_id
  const counterpart = participants.find((participant) => participant.id !== user?.id)
  const timezone = profile?.timezone || booking.timezone || 'UTC'
  const now = Date.now()
  const opensAt = new Date(booking.starts_at).getTime() - startWindowMs
  const closesAt = new Date(booking.ends_at).getTime() + endWindowMs
  const withinWindow = now >= opensAt && now <= closesAt
  const isEnded = classroom?.status === 'ended' || booking.status === 'completed'
  const isLive = classroom?.status === 'live' && !isEnded

  const providerLabel =
    classroom?.provider === 'jitsi'
      ? 'Jitsi Meet (free fallback)'
      : classroom?.provider === 'external'
        ? 'External meeting link'
        : classroom?.provider === 'livekit'
          ? 'LiveKit'
          : 'No provider selected'

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Secure session room"
        title={booking.subject_name}
        description={`${teachingModeLabels[booking.teaching_mode]} · ${formatInTimeZone(
          new Date(booking.starts_at),
          timezone,
          'EEEE d MMMM, h:mm a',
        )} · ${booking.duration_minutes} minutes`}
        actions={
          <Button asChild variant="outline">
            <Link to={viewerIsTutor ? '/tutor/bookings' : '/student/bookings'}>
              <ArrowLeft aria-hidden="true" />
              All bookings
            </Link>
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
        <div className="space-y-4">
          <section className="overflow-hidden rounded-[1.75rem] border border-border/80 bg-white shadow-soft">
            <div className="relative flex min-h-64 flex-col items-center justify-center bg-brand-navy p-8 text-center text-white">
              <span className="flex size-16 items-center justify-center rounded-2xl bg-white/10">
                {classroom ? (
                  <Video className="size-7" aria-hidden="true" />
                ) : (
                  <MonitorPlay className="size-7" aria-hidden="true" />
                )}
              </span>
              <p className="mt-4 font-display text-xl font-extrabold">
                {isEnded
                  ? 'This session has ended'
                  : isLive
                    ? 'Your session is live'
                    : classroom
                      ? 'Meeting room ready'
                      : 'Waiting for a meeting link'}
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-white/70">
                {isEnded
                  ? 'The room is closed. Contact your counterpart through messages if you need to follow up.'
                  : isLive
                    ? 'Open the meeting room below. Keep the link private and do not share it publicly.'
                    : classroom
                      ? 'Start the session when you are ready. The room opens 30 minutes before the booked time.'
                      : viewerIsTutor
                        ? 'Add your own secure https:// link or create a free Jitsi room for this booking.'
                        : 'Your tutor has not added a meeting link yet. You will receive a notification when they do.'}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {classroom && !isEnded ? (
                  isLive ? (
                    <Button asChild variant="gradient" size="lg">
                      <a href={classroom.room_url ?? '#'} target="_blank" rel="noreferrer">
                        <ExternalLink aria-hidden="true" />
                        Open meeting room
                      </a>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="gradient"
                      size="lg"
                      disabled={!withinWindow || startMutation.isPending}
                      onClick={() => {
                        if (!withinWindow) {
                          toast.error('The session room opens 30 minutes before the booked time.')
                          return
                        }
                        startMutation.mutate()
                      }}
                    >
                      {startMutation.isPending ? (
                        <Loader2
                          className="animate-spin motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                      ) : (
                        <Video aria-hidden="true" />
                      )}
                      {withinWindow ? 'Start session' : 'Opens 30 minutes before'}
                    </Button>
                  )
                ) : null}

                {isLive && viewerIsTutor ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
                    disabled={endMutation.isPending}
                    onClick={() => endMutation.mutate()}
                  >
                    {endMutation.isPending ? (
                      <Loader2
                        className="animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                    ) : (
                      <LogOut aria-hidden="true" />
                    )}
                    End session
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <div>
                <p className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  Meeting provider
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-brand-ink">
                  {providerLabel}
                  {classroom?.provider === 'jitsi' ? (
                    <Badge variant="warning" className="text-[9px]">
                      Free public service
                    </Badge>
                  ) : null}
                </p>
                {classroom?.room_url ? (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <code className="max-w-full truncate rounded-lg bg-secondary px-2 py-1 text-[10px] text-brand-ink/70">
                      {classroom.room_url}
                    </code>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2"
                      onClick={() => {
                        void navigator.clipboard
                          .writeText(classroom.room_url ?? '')
                          .then(() => toast.success('Meeting link copied.'))
                          .catch(() => toast.error('Could not copy the link.'))
                      }}
                    >
                      <Copy className="size-3" aria-hidden="true" />
                      Copy
                    </Button>
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    No link yet. {viewerIsTutor ? 'Add one below.' : 'Check back soon.'}
                  </p>
                )}
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  Session status
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      booking.status === 'accepted' || booking.status === 'rescheduled'
                        ? 'success'
                        : booking.status === 'completed'
                          ? 'cyan'
                          : 'secondary'
                    }
                  >
                    {bookingStatusLabels[booking.status]}
                  </Badge>
                  <Badge variant={isEnded ? 'secondary' : isLive ? 'success' : 'outline'}>
                    {isEnded ? 'Ended' : isLive ? 'Live' : classroom ? 'Scheduled' : 'No room'}
                  </Badge>
                </div>
                <p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Clock3 className="size-3" aria-hidden="true" />
                  {formatInTimeZone(new Date(booking.starts_at), timezone, 'd MMM, h:mm a')} –{' '}
                  {formatInTimeZone(new Date(booking.ends_at), timezone, 'h:mm a')}
                </p>
              </div>
            </div>
          </section>

          {viewerIsTutor ? (
            <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-6">
              <h2 className="flex items-center gap-1.5 font-display text-lg font-extrabold text-brand-ink">
                <Link2 className="size-4 text-brand-violet" aria-hidden="true" />
                Meeting link
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Use a provider you trust, such as Google Meet, Zoom, or your own Jitsi deployment.
                The link must start with <code>https://</code>. As a free fallback, TutorConnect can
                create a room on the public Jitsi Meet service.
              </p>

              {showLinkForm ? (
                <form
                  className="mt-4 space-y-3"
                  onSubmit={(event) => {
                    event.preventDefault()
                    linkMutation.mutate()
                  }}
                  noValidate
                >
                  <FormField
                    label="Secure meeting link"
                    htmlFor="classroom-link"
                    hint="Example: https://meet.jit.si/your-private-room"
                    required
                  >
                    <Input
                      id="classroom-link"
                      type="url"
                      inputMode="url"
                      value={link}
                      onChange={(event) => setLink(event.target.value)}
                      placeholder="https://"
                    />
                  </FormField>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="submit"
                      variant="default"
                      disabled={linkMutation.isPending || !link.trim()}
                    >
                      {linkMutation.isPending ? (
                        <Loader2
                          className="animate-spin motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                      ) : (
                        <Check aria-hidden="true" />
                      )}
                      Save link
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowLinkForm(false)
                        setLink('')
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="default"
                    onClick={() => {
                      setLink(classroom?.provider === 'external' ? classroom.room_url ?? '' : '')
                      setShowLinkForm(true)
                    }}
                  >
                    <Link2 aria-hidden="true" />
                    {classroom?.provider === 'external' ? 'Replace link' : 'Add external link'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={jitsiMutation.isPending}
                    onClick={() => jitsiMutation.mutate()}
                  >
                    {jitsiMutation.isPending ? (
                      <Loader2
                        className="animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                    ) : (
                      <Video aria-hidden="true" />
                    )}
                    {classroom?.provider === 'jitsi' ? 'Create another Jitsi room' : 'Create free Jitsi room'}
                  </Button>
                </div>
              )}
            </section>
          ) : null}

          <StatusNote tone="info" title="Keep the room private">
            Only the booked student and tutor can load this page, and the database decides who may
            start or end the room. Do not post the meeting link in public. Jitsi Meet is a free public
            service, so use an external link if you need a provider with a formal service guarantee.
          </StatusNote>
        </div>

        <aside className="space-y-4">
          <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
            <h2 className="font-display text-base font-extrabold text-brand-ink">Participants</h2>
            <ul className="mt-3 space-y-3">
              {participants.map((participant) => (
                <li key={participant.id} className="flex items-center gap-2.5">
                  <Avatar src={participant.avatar_url} name={participant.full_name} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-brand-ink">
                      {participant.full_name}
                      {participant.id === user?.id ? ' (you)' : ''}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {participant.id === booking.tutor_id ? 'Tutor' : 'Student'}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            {counterpart ? (
              <Button asChild variant="outline" size="sm" className="mt-4 w-full">
                <Link to={`/messages?booking=${booking.id}`}>Message counterpart</Link>
              </Button>
            ) : null}
          </section>

          <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
            <h2 className="font-display text-base font-extrabold text-brand-ink">Booking</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Agreed total</dt>
                <dd className="font-semibold text-brand-ink">
                  {formatMoney(booking.total_price, booking.currency)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Duration</dt>
                <dd className="font-semibold text-brand-ink">{booking.duration_minutes} min</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Location</dt>
                <dd className="text-right font-semibold text-brand-ink">
                  {teachingModeLabels[booking.teaching_mode]}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
              TutorConnect records the agreed price. It never collects card details or holds funds.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}

export default ClassroomPage
