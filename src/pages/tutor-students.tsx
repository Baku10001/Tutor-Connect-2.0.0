import { useQuery } from '@tanstack/react-query'
import { MessageSquare, UsersRound } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { Avatar } from '@/components/common/avatar'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { formatDate, toMessage } from '@/lib/supabase/data'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { useAuth } from '@/providers/auth-provider'
import { fetchTutorStudents } from '@/services/bookings'
import { filterTutorStudents } from '@/lib/tutor-students'

export function TutorStudentsPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const search = searchParams.get('q') ?? ''
  const trimmedSearch = search.trim()

  useDocumentMeta({
    title: 'Your students',
    description: 'Students who have booked or completed real sessions with you on TutorConnect.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['tutor-students', user?.id],
    queryFn: () => fetchTutorStudents(user!.id),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const students = useMemo(
    () => filterTutorStudents(query.data ?? [], search),
    [query.data, search],
  )

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Tutor workspace"
        title="Your students"
        description="This list is derived from accepted and completed bookings only. No contact list is imported or invented."
        actions={
          <Button asChild variant="outline">
            <Link to="/tutor/bookings">Manage bookings</Link>
          </Button>
        }
      />

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={UsersRound}
          title="Students need the backend"
          description="Student names come from real profiles linked to your bookings. Link the Supabase project and sign in as a tutor to see them."
        />
      ) : query.isLoading ? (
        <SkeletonCards count={3} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'Your students could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : (query.data ?? []).length === 0 && !trimmedSearch ? (
        <EmptyState
          icon={UsersRound}
          title="No students yet"
          description="After a student’s request is accepted, they appear here with the real number of sessions you have had together."
          action={
            <Button asChild variant="outline">
              <Link to="/tutor/bookings">Review pending requests</Link>
            </Button>
          }
        />
      ) : students.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No students match your search"
          description={`No student name or city matches “${trimmedSearch}”. Try a different search.`}
          action={
            <Button asChild variant="outline">
              <Link to="/tutor/students">Clear search</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {students.map((student) => (
            <li
              key={student.student_id}
              className="rounded-[1.75rem] border border-border/80 bg-white p-4 shadow-soft sm:p-5"
            >
              <div className="flex items-start gap-3">
                <Avatar src={student.avatar_url} name={student.full_name} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-extrabold text-brand-ink">
                    {student.full_name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {student.city || 'City not listed'} · {student.sessions} session
                    {student.sessions === 1 ? '' : 's'}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Last session {formatDate(student.last_session_at)}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link to="/messages">
                    <MessageSquare aria-hidden="true" />
                    Messages
                  </Link>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/tutor/assignments">Assign work</Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default TutorStudentsPage
