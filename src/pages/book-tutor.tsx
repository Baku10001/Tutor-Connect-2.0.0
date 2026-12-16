import { useMutation, useQuery } from '@tanstack/react-query'
import { addDays, format, parseISO } from 'date-fns'
import { formatInTimeZone } from 'date-fns-tz'
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  MonitorSmartphone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Avatar } from '@/components/common/avatar'
import { Container } from '@/components/common/container'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, LoadingPanel } from '@/components/common/data-states'
import { FormField } from '@/components/common/form-field'
import { StatusNote } from '@/components/common/status-note'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { buildAvailableSlots, isoDateFromDate } from '@/lib/booking-slots'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatMoney, isUuid, toMessage } from '@/lib/supabase/data'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth-provider'
import { fetchTutorBusySlots, createBooking } from '@/services/bookings'
import { fetchTutorProfile } from '@/services/marketplace'
import type { LocationType } from '@/types/bookings'
import { locationLabels } from '@/types/bookings'
import { teachingModeLabels, type TeachingMode } from '@/types/marketplace'

const dateWindowDays = 14

export function BookTutorPage() {
  const { tutorId = '' } = useParams()
  const { profile } = useAuth()
  const validId = isUuid(tutorId)
  const [modeId, setModeId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [levelId, setLevelId] = useState('')
  const [duration, setDuration] = useState(60)
  const [date, setDate] = useState(isoDateFromDate(new Date()))
  const [startsAt, setStartsAt] = useState('')
  const [locationType, setLocationType] = useState<LocationType>('online')
  const [locationText, setLocationText] = useState('')
  const [notes, setNotes] = useState('')
  const [createdId, setCreatedId] = useState<string | null>(null)

  const profileQuery = useQuery({
    queryKey: ['tutor-profile', tutorId],
    queryFn: () => fetchTutorProfile(tutorId),
    enabled: isSupabaseConfigured && validId,
  })

  const tutor = profileQuery.data

  const range = useMemo(() => {
    const from = new Date()
    return {
      from: from.toISOString(),
      to: addDays(from, 45).toISOString(),
    }
  }, [])

  const busyQuery = useQuery({
    queryKey: ['tutor-busy', tutorId, range.from, range.to],
    queryFn: () => fetchTutorBusySlots(tutorId, range.from, range.to),
    enabled: isSupabaseConfigured && validId && Boolean(tutor),
    staleTime: 30_000,
  })

  const activeModes = useMemo(
    () => (tutor?.modes ?? []).filter((mode) => mode.hourly_rate !== null),
    [tutor],
  )
  const selectedMode = activeModes.find((mode) => mode.id === modeId) ?? null
  const selectedSubject = tutor?.subjects.find((subject) => subject.id === subjectId) ?? null

  useEffect(() => {
    if (!tutor) return
    if (!modeId) {
      const first = tutor.modes.find((mode) => mode.hourly_rate !== null)
      if (first) setModeId(first.id)
    }
    if (!subjectId) {
      const firstSubject = tutor.subjects[0]
      if (firstSubject) {
        setSubjectId(firstSubject.id)
        setLevelId(firstSubject.levels[0]?.id ?? '')
      }
    }
  }, [modeId, subjectId, tutor])

  useEffect(() => {
    if (!selectedMode) return
    setDuration(selectedMode.default_duration_minutes)
    setLocationType(selectedMode.mode === 'online' ? 'online' : 'student_place')
  }, [selectedMode?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const dates = useMemo(
    () => Array.from({ length: dateWindowDays }, (_, index) => addDays(new Date(), index)),
    [],
  )

  const slots = useMemo(() => {
    if (!tutor || !selectedMode) return []
    return buildAvailableSlots({
      date,
      timezone: tutor.timezone,
      modeId: selectedMode.id,
      durationMinutes: duration,
      availability: tutor.availability,
      busy: busyQuery.data ?? [],
      stepMinutes: selectedMode.duration_step_minutes,
    })
  }, [busyQuery.data, date, duration, selectedMode, tutor])

  useEffect(() => {
    if (startsAt && !slots.some((slot) => slot.startsAt === startsAt)) {
      setStartsAt('')
    }
  }, [slots, startsAt])

  useDocumentMeta({
    title: tutor ? `Book ${tutor.full_name}` : 'Request a session',
    description: 'Choose a real availability slot and send a booking request to a verified TutorConnect tutor.',
    noIndex: true,
  })

  const bookingMutation = useMutation({
    mutationFn: async () => {
      if (!selectedMode || !selectedSubject || !startsAt) {
        throw new Error('Choose a service, subject, date, and time first.')
      }
      return createBooking({
        tutorId,
        teachingModeId: selectedMode.id,
        subjectId: selectedSubject.subject_id,
        educationLevelId: levelId || null,
        startsAt: new Date(startsAt).toISOString(),
        durationMinutes: duration,
        locationType,
        locationText: locationText.trim() || null,
        studentNotes: notes.trim() || null,
      })
    },
    onSuccess: (id) => {
      setCreatedId(id)
      toast.success('Booking request sent to the tutor.')
    },
    onError: (error) => toast.error(toMessage(error, 'Could not send the booking request.')),
  })

  if (!isSupabaseConfigured) {
    return (
      <Container className="py-12">
        <EmptyState
          icon={ShieldCheck}
          title="Booking needs the backend"
          description="Real bookings are stored in PostgreSQL with server-side availability and conflict checks. Connect the Supabase project and sign in as an email-verified student to request a session."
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
      <Container className="py-12">
        <EmptyState
          icon={CalendarDays}
          title="That booking link is not valid"
          description="Choose a tutor from the directory to start a real booking request."
          action={
            <Button asChild variant="outline">
              <Link to="/find-tutors">Find a tutor</Link>
            </Button>
          }
        />
      </Container>
    )
  }

  if (profileQuery.isLoading) {
    return (
      <Container className="py-12">
        <LoadingPanel label="Loading the booking options…" />
      </Container>
    )
  }

  if (profileQuery.isError) {
    return (
      <Container className="py-12">
        <ErrorPanel
          message={toMessage(profileQuery.error, 'This tutor could not be loaded.')}
          onRetry={() => void profileQuery.refetch()}
          retrying={profileQuery.isFetching}
        />
      </Container>
    )
  }

  if (!tutor) {
    return (
      <Container className="py-12">
        <EmptyState
          icon={CalendarDays}
          title="This tutor is not accepting bookings"
          description="The profile may be unpublished or awaiting verification. Only verified, published tutors can receive booking requests."
          action={
            <Button asChild variant="outline">
              <Link to="/find-tutors">Back to the directory</Link>
            </Button>
          }
        />
      </Container>
    )
  }

  if (createdId) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto max-w-xl rounded-[2rem] border border-border/80 bg-white p-6 text-center shadow-soft sm:p-10">
          <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-green-50 text-green-700">
            <CheckCircle2 className="size-8" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-extrabold text-brand-ink sm:text-3xl">
            Request sent
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {tutor.full_name.split(/\s+/)[0]} has been notified. The request stays pending until the
            tutor accepts or declines it; you can follow every change in your bookings and
            notifications.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild variant="gradient">
              <Link to="/student/bookings">
                View my bookings
                <Sparkles aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to={`/tutors/${tutor.tutor_id}`}>Back to profile</Link>
            </Button>
          </div>
        </div>
      </Container>
    )
  }

  const currency = selectedMode?.currency ?? 'NPR'
  const hourlyRate = selectedMode?.hourly_rate ?? 0
  const travelFee =
    locationType === 'student_place' && selectedMode?.mode === 'in_person'
      ? selectedMode.travel_fee
      : 0
  const total = Math.round(((hourlyRate * duration) / 60 + travelFee) * 100) / 100
  const isInPerson = selectedMode?.mode === 'in_person'

  const userTimezone = profile?.timezone || tutor.timezone

  return (
    <Container className="py-8 sm:py-12">
      <Link
        to={`/tutors/${tutor.tutor_id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-brand-violet"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to {tutor.full_name}
      </Link>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold tracking-[0.2em] text-brand-violet uppercase">
            Booking request
          </p>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-brand-ink sm:text-3xl">
            Choose a real availability slot
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            The times below come from {tutor.full_name.split(/\s+/)[0]}&apos;s published weekly
            availability, with existing bookings and blocked periods removed. The database re-checks
            everything when you send the request.
          </p>
        </div>
        <Badge variant="success" className="w-fit">
          <ShieldCheck aria-hidden="true" />
          Verified tutor
        </Badge>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <form
          className="min-w-0 space-y-5"
          onSubmit={(event) => {
            event.preventDefault()
            bookingMutation.mutate()
          }}
          noValidate
        >
          <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-brand-ink">1. Service</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Rates are independent per mode. Choose the format that fits how you learn.
            </p>
            {activeModes.length === 0 ? (
              <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                This tutor has not enabled a priced service yet.
              </p>
            ) : (
              <div className="mt-4 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Teaching service">
                {activeModes.map((mode) => {
                  const selected = mode.id === modeId
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setModeId(mode.id)}
                      className={cn(
                        'rounded-2xl border p-4 text-left transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none',
                        selected
                          ? 'border-brand-violet bg-brand-lavender-soft/70'
                          : 'border-border bg-white hover:border-brand-lavender',
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-sm font-bold text-brand-ink">
                        {mode.mode === 'online' ? (
                          <MonitorSmartphone className="size-4 text-brand-violet" aria-hidden="true" />
                        ) : (
                          <MapPin className="size-4 text-brand-cyan" aria-hidden="true" />
                        )}
                        {teachingModeLabels[mode.mode]}
                      </span>
                      <span className="mt-1 block font-display text-lg font-extrabold text-brand-ink">
                        {formatMoney(mode.hourly_rate, mode.currency)}
                        <span className="ml-1 font-sans text-[10px] font-medium text-muted-foreground">
                          /hour
                        </span>
                      </span>
                      <span className="mt-1 block text-[11px] text-muted-foreground">
                        {mode.min_duration_minutes}–{mode.max_duration_minutes} minute sessions
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <FormField label="Subject" htmlFor="booking-subject" required>
                <Select
                  id="booking-subject"
                  value={subjectId}
                  onChange={(event) => {
                    setSubjectId(event.target.value)
                    const next = tutor.subjects.find((subject) => subject.id === event.target.value)
                    setLevelId(next?.levels[0]?.id ?? '')
                  }}
                >
                  {tutor.subjects.length === 0 ? <option value="">No subjects listed</option> : null}
                  {tutor.subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Education level" htmlFor="booking-level" optional>
                <Select
                  id="booking-level"
                  value={levelId}
                  onChange={(event) => setLevelId(event.target.value)}
                  disabled={!selectedSubject || selectedSubject.levels.length === 0}
                >
                  <option value="">Not specified</option>
                  {(selectedSubject?.levels ?? []).map((level) => (
                    <option key={level.id} value={level.id}>
                      {level.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <FormField
              label="Session length"
              htmlFor="booking-duration"
              hint="The tutor sets the allowed range and step."
              className="mt-3"
            >
              <Select
                id="booking-duration"
                value={duration}
                onChange={(event) => setDuration(Number(event.target.value))}
                disabled={!selectedMode}
              >
                {selectedMode
                  ? Array.from(
                      {
                        length:
                          Math.floor(
                            (selectedMode.max_duration_minutes -
                              selectedMode.min_duration_minutes) /
                              selectedMode.duration_step_minutes,
                          ) + 1,
                      },
                      (_, index) =>
                        selectedMode.min_duration_minutes +
                        index * selectedMode.duration_step_minutes,
                    ).map((minutes) => (
                      <option key={minutes} value={minutes}>
                        {minutes} minutes
                      </option>
                    ))
                  : null}
              </Select>
            </FormField>
          </section>

          <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-brand-ink">2. Date and time</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Tutor timezone: {tutor.timezone}. Your account timezone: {userTimezone}.
            </p>

            <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Choose a date">
              {dates.map((day) => {
                const key = isoDateFromDate(day)
                const selected = key === date
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setDate(key)
                      setStartsAt('')
                    }}
                    aria-pressed={selected}
                    className={cn(
                      'flex min-w-14 shrink-0 flex-col items-center rounded-xl border px-2.5 py-2 text-center transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none',
                      selected
                        ? 'border-brand-navy bg-brand-navy text-white'
                        : 'border-border bg-white text-brand-ink hover:border-brand-lavender',
                    )}
                  >
                    <span className="text-[9px] font-bold tracking-wider uppercase opacity-70">
                      {format(day, 'EEE')}
                    </span>
                    <span className="font-display text-base font-extrabold">{format(day, 'd')}</span>
                    <span className="text-[9px] opacity-70">{format(day, 'MMM')}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label htmlFor="booking-date" className="text-xs font-semibold text-brand-ink">
                Or pick a date
              </label>
              <Input
                id="booking-date"
                type="date"
                className="h-9 w-44 text-xs"
                value={date}
                min={isoDateFromDate(new Date())}
                max={isoDateFromDate(addDays(new Date(), 45))}
                onChange={(event) => {
                  setDate(event.target.value)
                  setStartsAt('')
                }}
              />
              <span className="text-[11px] text-muted-foreground">
                {format(parseISO(`${date}T12:00:00`), 'EEEE, d MMMM yyyy')}
              </span>
            </div>

            <div className="mt-4">
              {busyQuery.isLoading ? (
                <div className="flex items-center gap-2 rounded-xl border border-border/70 p-4 text-xs text-muted-foreground">
                  <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                  Checking the tutor&apos;s calendar…
                </div>
              ) : busyQuery.isError ? (
                <p className="rounded-xl bg-red-50 p-3 text-xs text-red-800">
                  {toMessage(busyQuery.error, 'The tutor calendar could not be loaded.')}{' '}
                  <button
                    type="button"
                    className="font-semibold underline"
                    onClick={() => void busyQuery.refetch()}
                  >
                    Try again
                  </button>
                </p>
              ) : slots.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-5 text-center">
                  <Clock3 className="mx-auto size-5 text-muted-foreground/60" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-brand-ink">No open times on this date</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Try another day in the strip above. Nothing is auto-assigned.
                  </p>
                </div>
              ) : (
                <>
                  <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    {slots.length} start time{slots.length === 1 ? '' : 's'} · shown in tutor timezone
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Choose a start time">
                    {slots.map((slot) => (
                      <button
                        key={slot.startsAt}
                        type="button"
                        role="radio"
                        aria-checked={startsAt === slot.startsAt}
                        onClick={() => setStartsAt(slot.startsAt)}
                        className={cn(
                          'rounded-xl border px-2 py-2 text-xs font-semibold transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none',
                          startsAt === slot.startsAt
                            ? 'border-brand-violet bg-brand-violet text-white'
                            : 'border-border bg-white text-brand-ink hover:border-brand-lavender',
                        )}
                      >
                        {slot.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>

          <section className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-brand-ink">3. Where and what</h2>
            <div className="mt-4 grid gap-3">
              {isInPerson ? (
                <FormField label="Arrangement" htmlFor="booking-location" required>
                  <Select
                    id="booking-location"
                    value={locationType}
                    onChange={(event) => setLocationType(event.target.value as LocationType)}
                  >
                    {selectedMode?.travel_available ? (
                      <option value="student_place">{locationLabels.student_place}</option>
                    ) : null}
                    {selectedMode?.student_visits ? (
                      <option value="tutor_place">{locationLabels.tutor_place}</option>
                    ) : null}
                    {selectedMode?.external_meeting_allowed ? (
                      <option value="external">{locationLabels.external}</option>
                    ) : null}
                  </Select>
                </FormField>
              ) : (
                <div className="rounded-xl bg-secondary/70 p-3 text-xs text-brand-ink">
                  <MonitorSmartphone className="mr-1.5 inline size-3.5 text-brand-violet" aria-hidden="true" />
                  Online session. The classroom link is shared after the tutor accepts.
                </div>
              )}

              {isInPerson ? (
                <FormField
                  label="Meeting area"
                  htmlFor="booking-location-text"
                  hint="City and neighbourhood only. Never write a private home address in a booking note."
                  required
                >
                  <Input
                    id="booking-location-text"
                    value={locationText}
                    onChange={(event) => setLocationText(event.target.value)}
                    placeholder="e.g. Lalitpur, near Patan Durbar Square"
                  />
                </FormField>
              ) : null}

              <FormField
                label="Notes for the tutor"
                htmlFor="booking-notes"
                hint="Share your goal, current level, and anything the tutor should prepare. Up to 1000 characters."
                optional
              >
                <Textarea
                  id="booking-notes"
                  rows={4}
                  maxLength={1000}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="What do you want to work on in this session?"
                />
              </FormField>
            </div>
          </section>

          <div className="lg:hidden">
            <BookingSummary
              tutorName={tutor.full_name}
              mode={selectedMode?.mode ?? null}
              subjectName={selectedSubject?.name ?? null}
              levelName={selectedSubject?.levels.find((level) => level.id === levelId)?.name ?? null}
              date={date}
              startsAt={startsAt}
              duration={duration}
              hourlyRate={hourlyRate}
              travelFee={travelFee}
              total={total}
              currency={currency}
              userTimezone={userTimezone}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-md text-[11px] leading-relaxed text-muted-foreground">
              Sending this request notifies the tutor. No payment is collected by TutorConnect; the
              lesson fee is agreed directly. The agreed rate is stored on the booking.
            </p>
            <Button
              type="submit"
              variant="gradient"
              size="lg"
              disabled={
                bookingMutation.isPending ||
                !selectedMode ||
                !selectedSubject ||
                !startsAt ||
                (isInPerson && !locationText.trim())
              }
            >
              {bookingMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <CalendarDays aria-hidden="true" />
              )}
              Send booking request
            </Button>
          </div>
        </form>

        <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block">
          <div className="flex items-center gap-3 rounded-2xl border border-border/80 bg-white p-4 shadow-soft">
            <Avatar src={tutor.avatar_url} name={tutor.full_name} size="md" />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-brand-ink">{tutor.full_name}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {tutor.headline || 'Verified TutorConnect tutor'}
              </p>
            </div>
          </div>

          <BookingSummary
            tutorName={tutor.full_name}
            mode={selectedMode?.mode ?? null}
            subjectName={selectedSubject?.name ?? null}
            levelName={selectedSubject?.levels.find((level) => level.id === levelId)?.name ?? null}
            date={date}
            startsAt={startsAt}
            duration={duration}
            hourlyRate={hourlyRate}
            travelFee={travelFee}
            total={total}
            currency={currency}
            userTimezone={userTimezone}
          />

          <StatusNote tone="info" title="What happens next">
            The tutor accepts or declines from their workspace. You receive an in-app notification
            either way. An accepted session can still be rescheduled or cancelled with a recorded
            reason.
          </StatusNote>
        </aside>
      </div>
    </Container>
  )
}

type BookingSummaryProps = {
  tutorName: string
  mode: TeachingMode | null
  subjectName: string | null
  levelName: string | null
  date: string
  startsAt: string
  duration: number
  hourlyRate: number
  travelFee: number
  total: number
  currency: string
  userTimezone: string
}

function BookingSummary({
  tutorName,
  mode,
  subjectName,
  levelName,
  date,
  startsAt,
  duration,
  hourlyRate,
  travelFee,
  total,
  currency,
  userTimezone,
}: BookingSummaryProps) {
  const localStart = startsAt
    ? formatInTimeZone(new Date(startsAt), userTimezone, 'EEE d MMM, h:mm a')
    : null

  return (
    <div className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft">
      <h2 className="font-display text-base font-extrabold text-brand-ink">Booking summary</h2>
      <p className="mt-1 text-[11px] text-muted-foreground">
        Nothing is charged or confirmed until the tutor accepts.
      </p>
      <dl className="mt-4 space-y-2.5 text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Tutor</dt>
          <dd className="text-right font-semibold text-brand-ink">{tutorName}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Service</dt>
          <dd className="text-right font-semibold text-brand-ink">
            {mode ? teachingModeLabels[mode] : 'Choose a service'}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Subject</dt>
          <dd className="text-right font-semibold text-brand-ink">
            {subjectName ?? 'Choose a subject'}
            {levelName ? ` · ${levelName}` : ''}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Date</dt>
          <dd className="text-right font-semibold text-brand-ink">
            {startsAt ? format(parseISO(date), 'd MMM yyyy') : format(parseISO(`${date}T12:00:00`), 'd MMM yyyy')}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Time</dt>
          <dd className="text-right font-semibold text-brand-ink">
            {localStart ?? 'Choose a start time'}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Length</dt>
          <dd className="text-right font-semibold text-brand-ink">{duration} minutes</dd>
        </div>
        <div className="flex justify-between gap-3 border-t border-border/70 pt-2.5">
          <dt className="text-muted-foreground">Rate</dt>
          <dd className="text-right font-semibold text-brand-ink">
            {formatMoney(hourlyRate, currency)}/hr
          </dd>
        </div>
        {travelFee > 0 ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Travel fee</dt>
            <dd className="text-right font-semibold text-brand-ink">{formatMoney(travelFee, currency)}</dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between gap-3 border-t border-border/70 pt-2.5">
          <dt className="font-semibold text-brand-ink">Estimated total</dt>
          <dd className="text-right font-display text-lg font-extrabold text-brand-ink">
            {formatMoney(total, currency)}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
        Times are converted to your timezone ({userTimezone}) above. The tutor sees the same instant
        in theirs.
      </p>
    </div>
  )
}

export default BookTutorPage
