import { useQuery } from '@tanstack/react-query'
import { ExternalLink, MapPin, Video } from 'lucide-react'

import { Avatar } from '@/components/common/avatar'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatDate, formatFileSize, formatMoney, toMessage } from '@/lib/supabase/data'
import { fetchAdminTutorDetail } from '@/services/admin'
import type { AdminTutorVerification } from '@/types/admin'
import { dayLabels, teachingModeLabels } from '@/types/marketplace'

type AdminTutorProfileDialogProps = {
  tutor: AdminTutorVerification | null
  onOpenChange: (open: boolean) => void
}

export function AdminTutorProfileDialog({ tutor, onOpenChange }: AdminTutorProfileDialogProps) {
  const query = useQuery({
    queryKey: ['admin-tutor-detail', tutor?.tutor_id],
    queryFn: () => fetchAdminTutorDetail(tutor!.tutor_id),
    enabled: Boolean(tutor),
  })

  const detail = query.data
  const modeNames = new Map((detail?.modes ?? []).map((mode) => [mode.id, mode.mode]))
  const safeVideoUrl =
    detail?.intro_video_url && /^https:\/\//i.test(detail.intro_video_url)
      ? detail.intro_video_url
      : null

  return (
    <Dialog open={Boolean(tutor)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Profile review · {tutor?.full_name}</DialogTitle>
          <DialogDescription>
            Full profile content submitted for verification. This includes unpublished details such
            as unverified certificates and disabled services.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
          {query.isLoading ? (
            <SkeletonCards count={3} />
          ) : query.isError ? (
            <ErrorPanel
              message={toMessage(query.error, 'The tutor profile could not be loaded.')}
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          ) : detail ? (
            <>
              <section className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-brand-paper/40 p-4 sm:flex-row sm:items-start">
                <Avatar src={detail.avatar_url} name={detail.full_name} size="lg" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-extrabold text-brand-ink">
                      {detail.full_name}
                    </h3>
                    <Badge
                      variant={
                        detail.verification_status === 'verified'
                          ? 'success'
                          : detail.verification_status === 'pending'
                            ? 'warning'
                            : detail.verification_status === 'rejected'
                              ? 'destructive'
                              : 'secondary'
                      }
                    >
                      {detail.verification_status}
                    </Badge>
                    {detail.is_published ? <Badge variant="cyan">Published</Badge> : null}
                    {detail.account_status !== 'active' ? (
                      <Badge variant="destructive">{detail.account_status}</Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-brand-ink/80">{detail.headline || 'No headline'}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {detail.email || 'No email on file'}
                    {detail.city
                      ? ` · ${detail.city}${detail.area ? `, ${detail.area}` : ''}`
                      : ''}{' '}
                    · {detail.timezone}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                    <span>{detail.experience_years} years experience</span>
                    <span>{detail.profile_completion_pct}% complete</span>
                    <span>
                      {detail.average_rating.toFixed(1)} rating · {detail.review_count} review
                      {detail.review_count === 1 ? '' : 's'}
                    </span>
                    <span>{detail.completed_sessions} completed sessions</span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
                    {detail.submitted_at ? (
                      <span>Submitted {formatDate(detail.submitted_at)}</span>
                    ) : (
                      <span>Not submitted yet</span>
                    )}
                    {detail.verified_at ? (
                      <span>Verified {formatDate(detail.verified_at)}</span>
                    ) : null}
                  </div>
                  {detail.rejection_reason ? (
                    <p className="rounded-lg bg-red-50 p-2 text-[11px] text-red-800">
                      Previous rejection: {detail.rejection_reason}
                    </p>
                  ) : null}
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="font-display text-sm font-extrabold text-brand-ink">Biography</h3>
                {detail.bio ? (
                  <p className="whitespace-pre-line rounded-xl border border-border/70 bg-white p-3 text-xs leading-relaxed text-brand-ink/80">
                    {detail.bio}
                  </p>
                ) : (
                  <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                    No biography provided.
                  </p>
                )}
              </section>

              <section className="space-y-2">
                <h3 className="font-display text-sm font-extrabold text-brand-ink">
                  Teaching approach
                </h3>
                {detail.teaching_methodology ? (
                  <p className="whitespace-pre-line rounded-xl border border-border/70 bg-white p-3 text-xs leading-relaxed text-brand-ink/80">
                    {detail.teaching_methodology}
                  </p>
                ) : (
                  <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                    No teaching approach provided.
                  </p>
                )}
                {detail.intro_video_url ? (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Video className="size-3.5 text-brand-violet" aria-hidden="true" />
                    {safeVideoUrl ? (
                      <a
                        href={safeVideoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-brand-violet hover:underline"
                      >
                        Intro video
                        <ExternalLink className="ml-1 inline size-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span>Intro video URL: {detail.intro_video_url}</span>
                    )}
                  </p>
                ) : null}
              </section>

              <section className="space-y-2">
                <h3 className="font-display text-sm font-extrabold text-brand-ink">Subjects</h3>
                {detail.subjects.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                    No subjects selected.
                  </p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {detail.subjects.map((subject) => (
                      <li
                        key={subject.id}
                        className="rounded-xl border border-border/70 bg-white px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-brand-ink">{subject.name}</span>
                        {!subject.is_active ? (
                          <span className="ml-1 text-[10px] text-muted-foreground">(inactive)</span>
                        ) : null}
                        {subject.levels.length > 0 ? (
                          <p className="mt-0.5 text-[10px] text-muted-foreground">
                            {subject.levels.map((level) => level.name).join(', ')}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="space-y-2">
                <h3 className="font-display text-sm font-extrabold text-brand-ink">
                  Services and pricing
                </h3>
                {detail.modes.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                    No teaching services configured.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {detail.modes.map((mode) => (
                      <li
                        key={mode.id}
                        className="rounded-xl border border-border/70 bg-white p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="flex flex-wrap items-center gap-2 font-semibold text-brand-ink">
                            {teachingModeLabels[mode.mode]}
                            <Badge variant={mode.is_enabled ? 'success' : 'secondary'}>
                              {mode.is_enabled ? 'Enabled' : 'Disabled'}
                            </Badge>
                          </span>
                          <span className="font-semibold text-brand-ink">
                            {mode.hourly_rate === null
                              ? 'No rate'
                              : `${formatMoney(mode.hourly_rate, mode.currency)} / hour`}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {mode.min_duration_minutes}-{mode.max_duration_minutes} min · default{' '}
                          {mode.default_duration_minutes} min · {mode.duration_step_minutes} min
                          steps · up to {mode.max_students_per_session} student
                          {mode.max_students_per_session === 1 ? '' : 's'}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Travel {mode.travel_available ? 'available' : 'not offered'}
                          {mode.travel_available
                            ? ` (${formatMoney(mode.travel_fee, mode.currency)})`
                            : ''}
                          {' · '}Students visit {mode.student_visits ? 'allowed' : 'not allowed'}
                          {' · '}External meetings{' '}
                          {mode.external_meeting_allowed ? 'allowed' : 'not allowed'}
                        </p>
                        {mode.online_description ? (
                          <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-brand-ink/75">
                            {mode.online_description}
                          </p>
                        ) : null}
                        {mode.service_area_notes ? (
                          <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-brand-ink/75">
                            Service notes: {mode.service_area_notes}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="space-y-2">
                <h3 className="font-display text-sm font-extrabold text-brand-ink">
                  Service areas and availability
                </h3>
                {detail.service_areas.length > 0 ? (
                  <ul className="flex flex-wrap gap-2">
                    {detail.service_areas.map((area) => (
                      <li
                        key={area.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-white px-2.5 py-1 text-[11px] text-brand-ink/80"
                      >
                        <MapPin className="size-3 text-brand-violet" aria-hidden="true" />
                        {[area.area, area.city].filter(Boolean).join(', ')}
                        {area.travel_fee > 0 ? ` · ${formatMoney(area.travel_fee)} travel` : ''}
                        {!area.is_active ? ' · inactive' : ''}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-muted-foreground">No service areas listed.</p>
                )}
                {detail.availability.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                    No availability slots configured.
                  </p>
                ) : (
                  <ul className="grid gap-1.5 sm:grid-cols-2">
                    {detail.availability.map((slot) => (
                      <li
                        key={slot.id}
                        className="rounded-xl border border-border/70 bg-white px-3 py-2 text-[11px] text-brand-ink/80"
                      >
                        <span className="font-semibold text-brand-ink">
                          {dayLabels[slot.day_of_week] ?? `Day ${slot.day_of_week}`}
                        </span>{' '}
                        {slot.start_time}–{slot.end_time} ({slot.timezone})
                        {slot.teaching_mode_id && modeNames.get(slot.teaching_mode_id) ? (
                          <span className="text-muted-foreground">
                            {' · '}
                            {teachingModeLabels[modeNames.get(slot.teaching_mode_id)!]}
                          </span>
                        ) : null}
                        {slot.valid_from || slot.valid_to ? (
                          <span className="block text-[10px] text-muted-foreground">
                            Valid {slot.valid_from ? formatDate(slot.valid_from) : 'any time'} to{' '}
                            {slot.valid_to ? formatDate(slot.valid_to) : 'ongoing'}
                          </span>
                        ) : null}
                        {!slot.is_active ? (
                          <span className="text-[10px] text-muted-foreground"> · inactive</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="space-y-2">
                <h3 className="font-display text-sm font-extrabold text-brand-ink">
                  Qualifications
                </h3>
                {detail.qualifications.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                    No qualifications added.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {detail.qualifications.map((qualification) => (
                      <li
                        key={qualification.id}
                        className="rounded-xl border border-border/70 bg-white p-3"
                      >
                        <p className="text-xs font-bold text-brand-ink">
                          {qualification.qualification}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {qualification.institution}
                          {qualification.field_of_study
                            ? ` · ${qualification.field_of_study}`
                            : ''}
                          {qualification.start_year || qualification.end_year
                            ? ` · ${qualification.start_year ?? '?'}–${qualification.end_year ?? '?'}`
                            : ''}
                        </p>
                        {qualification.description ? (
                          <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-brand-ink/75">
                            {qualification.description}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="space-y-2">
                <h3 className="font-display text-sm font-extrabold text-brand-ink">Certificates</h3>
                {detail.certificates.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                    No certificates uploaded.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {detail.certificates.map((certificate) => (
                      <li
                        key={certificate.id}
                        className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-border/70 bg-white p-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-brand-ink">{certificate.title}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {certificate.issuer || 'Issuer not provided'}
                            {certificate.issued_at
                              ? ` · issued ${formatDate(certificate.issued_at)}`
                              : ''}
                            {' · '}
                            {certificate.file_name} ({formatFileSize(certificate.size_bytes)})
                          </p>
                        </div>
                        <Badge variant={certificate.is_verified ? 'success' : 'secondary'}>
                          {certificate.is_verified ? 'Verified' : 'Not verified'}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
