import { useQuery } from '@tanstack/react-query'
import { BookOpenCheck, ClipboardList, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDate, toMessage } from '@/lib/supabase/data'
import { useAuth } from '@/providers/auth-provider'
import { fetchProgressRecords } from '@/services/learning'
import type { ProgressRecord } from '@/types/learning'

function assessmentSummary(record: ProgressRecord) {
  const value = record.assessment_results
  if (!value) return null
  if (typeof value.summary === 'string' && value.summary.trim()) return value.summary
  const entries = Object.entries(value).filter(([, item]) => typeof item === 'string')
  if (entries.length === 0) return null
  return entries.map(([key, item]) => `${key}: ${String(item)}`).join('\n')
}

export function StudentProgressPage() {
  const { user } = useAuth()

  useDocumentMeta({
    title: 'Learning progress',
    description: 'Your TutorConnect progress records: topics covered, strengths, and next steps.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['student-progress', user?.id],
    queryFn: () => fetchProgressRecords({ studentId: user!.id }),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const records = query.data ?? []

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Student workspace"
        title="Learning progress"
        description="Records written by your tutors after real lessons. Only you and the tutor who wrote each record can read it."
        actions={
          <Button asChild variant="outline">
            <Link to="/student/assignments">
              <ClipboardList aria-hidden="true" />
              Assignments
            </Link>
          </Button>
        }
      />

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={BookOpenCheck}
          title="Progress needs the backend"
          description="Progress records are written by tutors after real sessions. Link the Supabase project and sign in to see yours."
          action={
            <Button asChild variant="outline">
              <Link to="/find-tutors">Find a tutor</Link>
            </Button>
          }
        />
      ) : query.isLoading ? (
        <SkeletonCards count={3} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'Progress records could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : records.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No progress records yet"
          description="After a lesson, your tutor can record the topics covered, strengths, and areas to practise. Nothing is generated automatically."
          action={
            <Button asChild variant="outline">
              <Link to="/student/bookings">Open bookings</Link>
            </Button>
          }
        />
      ) : (
        <ol className="space-y-4">
          {records.map((record) => {
            const assessment = assessmentSummary(record)
            return (
              <li
                key={record.id}
                className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.16em] text-brand-violet uppercase">
                      {formatDate(record.recorded_on)}
                    </p>
                    <h2 className="mt-1 font-display text-lg font-extrabold text-brand-ink">
                      {record.subjects?.name ?? 'Lesson record'}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {record.tutor?.full_name ?? 'Your tutor'}
                    </p>
                  </div>
                  <Badge variant="secondary">Private to you</Badge>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {[
                    ['Topics covered', record.topics_covered],
                    ['Lesson summary', record.lesson_summary],
                    ['Strengths', record.strengths],
                    ['Areas to improve', record.areas_for_improvement],
                    ['Homework', record.homework],
                    ['Assessment results', assessment],
                    ['Tutor comments', record.tutor_comments],
                  ]
                    .filter(([, value]) => Boolean(value))
                    .map(([label, value]) => (
                      <div key={label} className="rounded-xl bg-brand-paper/60 p-3">
                        <p className="text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                          {label}
                        </p>
                        <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-brand-ink/80">
                          {value}
                        </p>
                      </div>
                    ))}
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

export default StudentProgressPage
