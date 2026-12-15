import { useQuery } from '@tanstack/react-query'
import { Download, FileText, FolderOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDate, formatFileSize, toMessage } from '@/lib/supabase/data'
import { createMaterialUrl, fetchStudentMaterials } from '@/services/learning'
import { materialTypeLabels } from '@/types/learning'
import type { LearningMaterial } from '@/types/learning'

export function StudentMaterialsPage() {
  useDocumentMeta({
    title: 'Learning materials',
    description: 'Materials your tutors have shared with you on TutorConnect.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['student-materials'],
    queryFn: fetchStudentMaterials,
    enabled: isSupabaseConfigured,
  })

  async function openMaterial(material: LearningMaterial) {
    try {
      const url = await createMaterialUrl(material.storage_path)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (error) {
      toast.error(toMessage(error, 'Could not open the material.'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Student workspace"
        title="Learning materials"
        description="Only files shared with you by your tutors appear here. They open through short-lived private links."
        actions={
          <Button asChild variant="outline">
            <Link to="/student/bookings">My bookings</Link>
          </Button>
        }
      />

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={FolderOpen}
          title="Materials need the backend"
          description="Shared files are stored privately and linked to your real bookings. Link the Supabase project and sign in as a student."
        />
      ) : query.isLoading ? (
        <SkeletonCards count={3} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'Learning materials could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : (query.data ?? []).length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="Nothing shared yet"
          description="When a tutor shares a file with you or all their students, it appears here. No sample files are added."
          action={
            <Button asChild variant="outline">
              <Link to="/find-tutors">Find a tutor</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {(query.data ?? []).map((material) => (
            <li
              key={material.id}
              className="rounded-[1.75rem] border border-border/80 bg-white p-4 shadow-soft sm:p-5"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-brand-violet">
                  <FileText className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-brand-ink">{material.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {materialTypeLabels[material.material_type]} ·{' '}
                    {formatFileSize(material.size_bytes)} · {formatDate(material.created_at)}
                  </p>
                  {material.subjects?.name ? (
                    <Badge variant="secondary" className="mt-1.5 text-[10px]">
                      {material.subjects.name}
                    </Badge>
                  ) : null}
                  {material.description ? (
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {material.description}
                    </p>
                  ) : null}
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => void openMaterial(material)}
              >
                <Download aria-hidden="true" />
                Open material
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default StudentMaterialsPage
