import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BadgeCheck,
  CircleAlert,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Send,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { ErrorPanel, LoadingPanel } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { StatusNote } from '@/components/common/status-note'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AvailabilityManager } from '@/features/tutor-workspace/availability-manager'
import { BasicsCard } from '@/features/tutor-workspace/basics-card'
import { CertificatesCard } from '@/features/tutor-workspace/certificates-card'
import { QualificationsCard } from '@/features/tutor-workspace/qualifications-card'
import { ServicesCard } from '@/features/tutor-workspace/services-card'
import { SubjectsCard } from '@/features/tutor-workspace/subjects-card'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDate, toMessage } from '@/lib/supabase/data'
import { useAuth } from '@/providers/auth-provider'
import {
  completeTutorOnboarding,
  fetchCatalog,
  fetchContact,
  fetchTutorWorkspace,
  setTutorPublished,
  submitTutorVerification,
} from '@/services/marketplace'
import type { TutorWorkspace } from '@/types/marketplace'

const verificationCopy = {
  draft: {
    tone: 'info' as const,
    title: 'Your profile is a draft',
    body: 'Complete the sections below, then submit for administrator verification. Only verified tutors can publish and appear in the directory.',
  },
  pending: {
    tone: 'warning' as const,
    title: 'Verification is under review',
    body: 'An administrator is checking your profile and documents. You can keep editing your services and availability while you wait.',
  },
  verified: {
    tone: 'success' as const,
    title: 'You are a verified tutor',
    body: 'Your identity and documents have been approved. Publish your profile when the remaining checklist is complete.',
  },
  rejected: {
    tone: 'warning' as const,
    title: 'Verification needs changes',
    body: 'Read the reviewer note, update the requested details, and submit again. Nothing is published until a reviewer approves the profile.',
  },
}

function CompletionRing({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value))
  return (
    <div
      role="img"
      aria-label={`Profile completion: ${clamped} percent`}
      className="relative flex size-20 shrink-0 items-center justify-center rounded-full"
      style={{
        background: `conic-gradient(var(--color-brand-violet, #7c5cff) ${clamped * 3.6}deg, #ece7fb 0deg)`,
      }}
    >
      <div className="flex size-16 flex-col items-center justify-center rounded-full bg-white">
        <span className="font-display text-lg font-extrabold text-brand-ink">{clamped}%</span>
        <span className="text-[9px] font-bold tracking-wider text-muted-foreground uppercase">ready</span>
      </div>
    </div>
  )
}

export function TutorWorkspacePage({ onboarding = false }: { onboarding?: boolean }) {
  const { user, profile, refreshProfile } = useAuth()
  const queryClient = useQueryClient()

  useDocumentMeta({
    title: onboarding ? 'Tutor onboarding' : 'Profile and services',
    description: 'Manage your TutorConnect tutor profile, subjects, services, certificates, and availability.',
    noIndex: true,
  })

  const workspaceQuery = useQuery({
    queryKey: ['tutor-workspace', user?.id],
    queryFn: () => fetchTutorWorkspace(user!.id),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const catalogQuery = useQuery({
    queryKey: ['catalog'],
    queryFn: fetchCatalog,
    enabled: isSupabaseConfigured,
    staleTime: 10 * 60_000,
  })

  const contactQuery = useQuery({
    queryKey: ['profile-contact', user?.id],
    queryFn: () => fetchContact(user!.id),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['tutor-workspace'] })
  }

  const submitMutation = useMutation({
    mutationFn: submitTutorVerification,
    onSuccess: () => {
      toast.success('Verification request submitted.')
      refresh()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not submit the verification request.')),
  })

  const publishMutation = useMutation({
    mutationFn: setTutorPublished,
    onSuccess: (published) => {
      toast.success(published ? 'Your profile is now published.' : 'Your profile is now hidden.')
      refresh()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not update the published state.')),
  })

  const onboardingMutation = useMutation({
    mutationFn: completeTutorOnboarding,
    onSuccess: (pct) => {
      toast.success(`Tutor onboarding complete at ${pct}% profile completion.`)
      void refreshProfile()
      refresh()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not complete onboarding.')),
  })

  if (!isSupabaseConfigured) {
    return (
      <div className="py-10">
        <StatusNote tone="warning" title="Tutor tools are not connected in this build">
          The tutor workspace reads and writes real Supabase records. Link a Supabase project and
          sign in with an email-verified tutor account to manage services, availability, and
          verification.
        </StatusNote>
      </div>
    )
  }

  if (!user) return null

  if (workspaceQuery.isLoading) return <LoadingPanel label="Loading your tutor workspace…" />

  if (workspaceQuery.isError || !workspaceQuery.data) {
    return (
      <ErrorPanel
        message={toMessage(workspaceQuery.error, 'Your tutor workspace could not be loaded.')}
        onRetry={() => void workspaceQuery.refetch()}
        retrying={workspaceQuery.isFetching}
      />
    )
  }

  const workspace: TutorWorkspace = workspaceQuery.data
  const copy = verificationCopy[workspace.tutor.verification_status]
  const showOnboardingPrompt =
    onboarding || !profile?.onboarding_completed_at || workspace.tutor.profile_completion_pct < 60

  const checklist = [
    { label: 'Professional headline', done: Boolean(workspace.tutor.headline) },
    { label: 'Biography of 100+ characters', done: (workspace.tutor.bio?.length ?? 0) >= 100 },
    { label: 'Teaching experience', done: workspace.tutor.experience_years > 0 },
    { label: 'At least one qualification', done: workspace.qualificationRows.length > 0 },
    { label: 'At least one subject', done: workspace.subjects.length > 0 },
    {
      label: 'Enabled service with a rate',
      done: workspace.modes.some((mode) => mode.is_enabled && mode.hourly_rate !== null),
    },
    { label: 'Weekly availability', done: workspace.availability.length > 0 },
    { label: 'City or area', done: Boolean(workspace.base.city || workspace.base.area) },
  ]
  const checklistDone = checklist.filter((item) => item.done).length

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow={onboarding ? 'Tutor onboarding' : 'Tutor workspace'}
        title={onboarding ? 'Build a profile students can trust' : 'Profile and services'}
        description="Everything here is real account data. A profile only enters the public directory after administrator verification and an explicit publish action."
        actions={
          workspace.tutor.is_published ? (
            <Button asChild variant="outline">
              <Link to={`/tutors/${workspace.tutor.user_id}`}>
                <Eye aria-hidden="true" />
                View public profile
              </Link>
            </Button>
          ) : null
        }
      />

      {showOnboardingPrompt ? (
        <div className="rounded-[1.75rem] border border-brand-lavender/70 bg-brand-lavender-soft/60 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <CompletionRing value={workspace.tutor.profile_completion_pct} />
              <div>
                <h2 className="font-display text-lg font-extrabold text-brand-ink">
                  Onboarding checklist
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {checklistDone} of {checklist.length} steps complete. A profile needs at least 60%
                  completion to finish onboarding and 80% plus verification to publish.
                </p>
                <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                  {checklist.map((item) => (
                    <li
                      key={item.label}
                      className="flex items-center gap-1.5 text-[11px] text-brand-ink/75"
                    >
                      <span
                        aria-hidden="true"
                        className={
                          item.done
                            ? 'flex size-4 items-center justify-center rounded-full bg-green-100 text-green-700'
                            : 'flex size-4 items-center justify-center rounded-full border border-brand-ink/20'
                        }
                      >
                        {item.done ? '✓' : ''}
                      </span>
                      {item.label}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <Button
              type="button"
              variant="gradient"
              onClick={() => onboardingMutation.mutate()}
              disabled={onboardingMutation.isPending || checklistDone < 5}
              className="shrink-0"
            >
              {onboardingMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <GraduationCap aria-hidden="true" />
              )}
              Finish onboarding
            </Button>
          </div>
        </div>
      ) : null}

      <section
        aria-labelledby="verification-heading"
        className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className={
                workspace.tutor.verification_status === 'verified'
                  ? 'flex size-11 items-center justify-center rounded-2xl bg-green-50 text-green-700'
                  : 'flex size-11 items-center justify-center rounded-2xl bg-secondary text-brand-violet'
              }
            >
              {workspace.tutor.verification_status === 'verified' ? (
                <BadgeCheck className="size-5" aria-hidden="true" />
              ) : (
                <CircleAlert className="size-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2 id="verification-heading" className="font-display text-lg font-extrabold text-brand-ink">
                {copy.title}
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                {copy.body}
              </p>
              {workspace.verification.rejection_reason ? (
                <p className="mt-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                  Reviewer note: {workspace.verification.rejection_reason}
                </p>
              ) : null}
              {workspace.verification.submitted_at ? (
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Submitted {formatDate(workspace.verification.submitted_at)}
                  {workspace.verification.verified_at
                    ? ` · Approved ${formatDate(workspace.verification.verified_at)}`
                    : ''}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {workspace.tutor.verification_status === 'draft' ||
            workspace.tutor.verification_status === 'rejected' ? (
              <Button
                type="button"
                variant="gradient"
                onClick={() => submitMutation.mutate()}
                disabled={submitMutation.isPending || workspace.tutor.profile_completion_pct < 60}
              >
                {submitMutation.isPending ? (
                  <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <Send aria-hidden="true" />
                )}
                Submit for verification
              </Button>
            ) : null}
            {workspace.tutor.verification_status === 'verified' ? (
              <Button
                type="button"
                variant={workspace.tutor.is_published ? 'outline' : 'gradient'}
                onClick={() => publishMutation.mutate(!workspace.tutor.is_published)}
                disabled={publishMutation.isPending || workspace.tutor.profile_completion_pct < 80}
              >
                {publishMutation.isPending ? (
                  <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : workspace.tutor.is_published ? (
                  <EyeOff aria-hidden="true" />
                ) : (
                  <Eye aria-hidden="true" />
                )}
                {workspace.tutor.is_published ? 'Unpublish profile' : 'Publish profile'}
              </Button>
            ) : null}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge
            variant={
              workspace.tutor.verification_status === 'verified'
                ? 'success'
                : workspace.tutor.verification_status === 'pending'
                  ? 'warning'
                  : 'secondary'
            }
          >
            Verification: {workspace.tutor.verification_status}
          </Badge>
          <Badge variant={workspace.tutor.is_published ? 'cyan' : 'outline'}>
            {workspace.tutor.is_published ? 'Published in directory' : 'Not published'}
          </Badge>
          <Badge variant="secondary">Profile {workspace.tutor.profile_completion_pct}% complete</Badge>
          <Badge variant="secondary">
            {workspace.stats.completed_sessions} completed session
            {workspace.stats.completed_sessions === 1 ? '' : 's'}
          </Badge>
        </div>
        {workspace.tutor.profile_completion_pct < 80 ? (
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Publishing unlocks at 80% completion. The checklist above shows the remaining steps.
          </p>
        ) : null}
      </section>

      <nav
        aria-label="Workspace sections"
        className="flex gap-1 overflow-x-auto rounded-2xl border border-border/70 bg-white p-1.5 shadow-soft"
      >
        {[
          ['profile-basics-heading', 'Profile'],
          ['subjects-heading', 'Subjects'],
          ['services-heading', 'Services'],
          ['qualifications-heading', 'Qualifications'],
          ['certificates-heading', 'Certificates'],
          ['availability', 'Availability'],
        ].map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="shrink-0 rounded-xl px-3 py-2 text-xs font-semibold text-brand-ink/70 transition-colors hover:bg-secondary hover:text-brand-violet"
          >
            {label}
          </a>
        ))}
      </nav>

      <BasicsCard
        workspace={workspace}
        contact={contactQuery.data ?? { phone: null, alternate_email: null }}
        onSaved={refresh}
      />

      <SubjectsCard
        workspace={workspace}
        subjects={catalogQuery.data?.subjects ?? []}
        levels={catalogQuery.data?.levels ?? []}
        onSaved={refresh}
      />

      <ServicesCard workspace={workspace} onSaved={refresh} />

      <QualificationsCard workspace={workspace} onSaved={refresh} />

      <CertificatesCard workspace={workspace} onSaved={refresh} />

      <div id="availability">
        <AvailabilityManager workspace={workspace} onSaved={refresh} showHeading />
      </div>
    </div>
  )
}

export default TutorWorkspacePage
