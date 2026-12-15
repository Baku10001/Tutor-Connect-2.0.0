import { useQuery } from '@tanstack/react-query'

import { ErrorPanel, LoadingPanel } from '@/components/common/data-states'
import { AvailabilityManager } from '@/features/tutor-workspace/availability-manager'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { toMessage } from '@/lib/supabase/data'
import { useAuth } from '@/providers/auth-provider'
import { fetchTutorWorkspace } from '@/services/marketplace'
import { Button } from '@/components/ui/button'
import { Link } from 'react-router-dom'

export function TutorAvailabilityPage() {
  const { user } = useAuth()

  useDocumentMeta({
    title: 'Availability',
    description: 'Manage your recurring TutorConnect availability and blocked periods.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['tutor-workspace', user?.id],
    queryFn: () => fetchTutorWorkspace(user!.id),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  if (!isSupabaseConfigured) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        Availability is stored in the tutoring database. Link the Supabase project to manage real
        weekly slots and blocked periods.
      </div>
    )
  }

  if (query.isLoading) return <LoadingPanel label="Loading your availability…" />

  if (query.isError || !query.data) {
    return (
      <ErrorPanel
        message={toMessage(query.error, 'Your availability could not be loaded.')}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    )
  }

  if (query.data.modes.length === 0) {
    return (
      <div className="rounded-[1.75rem] border border-border/80 bg-white p-6 text-center shadow-soft">
        <h1 className="font-display text-xl font-extrabold text-brand-ink">
          Add a teaching service first
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
          Weekly slots attach to a specific service, so create and save an online or in-person
          service before publishing availability.
        </p>
        <Button asChild variant="default" className="mt-4">
          <Link to="/tutor/profile">Open profile and services</Link>
        </Button>
      </div>
    )
  }

  return (
    <AvailabilityManager
      workspace={query.data}
      onSaved={() => void query.refetch()}
      showHeading
    />
  )
}

export default TutorAvailabilityPage
