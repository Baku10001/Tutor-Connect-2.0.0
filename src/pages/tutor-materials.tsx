import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, FileText, Loader2, Plus, Share2, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { FormField } from '@/components/common/form-field'
import { PageHeading } from '@/components/common/page-heading'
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
import { formatDate, formatFileSize, toMessage } from '@/lib/supabase/data'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth-provider'
import { fetchTutorStudents } from '@/services/bookings'
import {
  createMaterial,
  createMaterialUrl,
  deleteMaterial,
  fetchTutorMaterials,
  shareMaterialWithStudents,
} from '@/services/learning'
import { fetchTutorWorkspace } from '@/services/marketplace'
import type { LearningMaterial, MaterialType, MaterialVisibility } from '@/types/learning'
import { materialTypeLabels, materialVisibilityLabels } from '@/types/learning'

const allowedTypes = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'image/jpeg',
  'image/png',
]
const maxBytes = 25 * 1024 * 1024

export function TutorMaterialsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [materialType, setMaterialType] = useState<MaterialType>('pdf')
  const [visibility, setVisibility] = useState<MaterialVisibility>('students')
  const [subjectId, setSubjectId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [shareTarget, setShareTarget] = useState<LearningMaterial | null>(null)
  const [selectedStudents, setSelectedStudents] = useState<string[]>([])

  useDocumentMeta({
    title: 'Teaching materials',
    description: 'Upload and share private PDFs, notes, presentations, and assignment briefs.',
    noIndex: true,
  })

  const materialsQuery = useQuery({
    queryKey: ['tutor-materials', user?.id],
    queryFn: () => fetchTutorMaterials(user!.id),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const workspaceQuery = useQuery({
    queryKey: ['tutor-workspace', user?.id],
    queryFn: () => fetchTutorWorkspace(user!.id),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const studentsQuery = useQuery({
    queryKey: ['tutor-students', user?.id],
    queryFn: () => fetchTutorStudents(user!.id),
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Sign in first.')
      if (!file) throw new Error('Choose a file to upload.')
      if (!title.trim()) throw new Error('Add a title for the material.')
      return createMaterial(user.id, {
        title: title.trim(),
        description: description.trim() || null,
        materialType,
        visibility,
        subjectId: subjectId || null,
        bookingId: null,
        file,
      })
    },
    onSuccess: () => {
      toast.success('Material uploaded with its real file size and type.')
      setTitle('')
      setDescription('')
      setMaterialType('pdf')
      setVisibility('students')
      setSubjectId('')
      setFile(null)
      setFileError(null)
      void queryClient.invalidateQueries({ queryKey: ['tutor-materials'] })
      void queryClient.invalidateQueries({ queryKey: ['student-materials'] })
    },
    onError: (error) => toast.error(toMessage(error, 'Could not upload the material.')),
  })

  const shareMutation = useMutation({
    mutationFn: async () => {
      if (!shareTarget || !user) throw new Error('Choose a material first.')
      await shareMaterialWithStudents(shareTarget.id, user.id, selectedStudents)
    },
    onSuccess: () => {
      toast.success('Material shared with the selected students.')
      setShareTarget(null)
      setSelectedStudents([])
      void queryClient.invalidateQueries({ queryKey: ['student-materials'] })
    },
    onError: (error) => toast.error(toMessage(error, 'Could not share the material.')),
  })

  async function openMaterial(material: LearningMaterial) {
    try {
      const url = await createMaterialUrl(material.storage_path)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (error) {
      toast.error(toMessage(error, 'Could not open the material.'))
    }
  }

  async function removeMaterial(material: LearningMaterial) {
    try {
      await deleteMaterial(material)
      toast.success('Material and its private file removed.')
      void queryClient.invalidateQueries({ queryKey: ['tutor-materials'] })
    } catch (error) {
      toast.error(toMessage(error, 'Could not remove the material.'))
    }
  }

  function chooseFile(next: File | undefined) {
    setFileError(null)
    if (!next) {
      setFile(null)
      return
    }
    if (!allowedTypes.includes(next.type)) {
      setFileError('Use a PDF, DOCX, PPTX, TXT, JPEG, or PNG file.')
      setFile(null)
      return
    }
    if (next.size > maxBytes) {
      setFileError('Materials must be 25 MB or smaller.')
      setFile(null)
      return
    }
    setFile(next)
    if (!title) setTitle(next.name.replace(/\.[^.]+$/, ''))
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Tutor workspace"
        title="Teaching materials"
        description="Files live in private storage. Students only see materials you explicitly share with them or with all your students."
      />

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={FileText}
          title="Materials need the backend"
          description="Uploads are stored privately in Supabase Storage and linked to real subjects and students. Link the project to use them."
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_23rem] xl:items-start">
          <div className="space-y-4">
            {materialsQuery.isLoading ? (
              <SkeletonCards count={3} />
            ) : materialsQuery.isError ? (
              <ErrorPanel
                message={toMessage(materialsQuery.error, 'Materials could not be loaded.')}
                onRetry={() => void materialsQuery.refetch()}
                retrying={materialsQuery.isFetching}
              />
            ) : (materialsQuery.data ?? []).length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No materials yet"
                description="Upload the first PDF, note, or presentation. Nothing is preloaded or shared automatically."
              />
            ) : (
              <ul className="space-y-3">
                {(materialsQuery.data ?? []).map((material) => (
                  <li
                    key={material.id}
                    className="rounded-2xl border border-border/80 bg-white p-4 shadow-soft"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-brand-violet">
                          <FileText className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-brand-ink">
                            {material.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {materialTypeLabels[material.material_type]} ·{' '}
                            {formatFileSize(material.size_bytes)} · {formatDate(material.created_at)}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <Badge variant="secondary" className="text-[10px]">
                              {materialVisibilityLabels[material.visibility]}
                            </Badge>
                            {material.subjects?.name ? (
                              <Badge variant="outline" className="text-[10px]">
                                {material.subjects.name}
                              </Badge>
                            ) : null}
                          </div>
                          {material.description ? (
                            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                              {material.description}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void openMaterial(material)}
                        >
                          <Download className="size-3.5" aria-hidden="true" />
                          Open
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setShareTarget(material)
                            setSelectedStudents([])
                          }}
                        >
                          <Share2 className="size-3.5" aria-hidden="true" />
                          Share
                        </Button>
                        <ConfirmDialog
                          trigger={
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-red-50 hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                              Delete
                            </Button>
                          }
                          title="Delete this material?"
                          description="The database record and private storage file are removed. Students lose access immediately."
                          confirmLabel="Delete material"
                          destructive
                          onConfirm={() => removeMaterial(material)}
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              uploadMutation.mutate()
            }}
            className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft xl:sticky xl:top-24"
            noValidate
          >
            <h2 className="flex items-center gap-1.5 font-display text-lg font-extrabold text-brand-ink">
              <Upload className="size-4 text-brand-violet" aria-hidden="true" />
              Upload material
            </h2>
            <div className="mt-4 space-y-3">
              <FormField label="Title" htmlFor="material-title" required>
                <Input
                  id="material-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Kinematics formula sheet"
                />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Type" htmlFor="material-type">
                  <Select
                    id="material-type"
                    value={materialType}
                    onChange={(event) => setMaterialType(event.target.value as MaterialType)}
                  >
                    {(Object.keys(materialTypeLabels) as MaterialType[]).map((type) => (
                      <option key={type} value={type}>
                        {materialTypeLabels[type]}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Visibility" htmlFor="material-visibility">
                  <Select
                    id="material-visibility"
                    value={visibility}
                    onChange={(event) => setVisibility(event.target.value as MaterialVisibility)}
                  >
                    {(Object.keys(materialVisibilityLabels) as MaterialVisibility[]).map((option) => (
                      <option key={option} value={option}>
                        {materialVisibilityLabels[option]}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
              <FormField label="Subject" htmlFor="material-subject" optional>
                <Select
                  id="material-subject"
                  value={subjectId}
                  onChange={(event) => setSubjectId(event.target.value)}
                >
                  <option value="">No subject</option>
                  {(workspaceQuery.data?.subjects ?? []).map((subject) => (
                    <option key={subject.subject_id} value={subject.subject_id}>
                      {subject.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Description" htmlFor="material-description" optional>
                <Textarea
                  id="material-description"
                  rows={2}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="What the file covers and how to use it."
                />
              </FormField>
              <FormField
                label="File"
                htmlFor="material-file"
                required
                error={fileError ?? undefined}
                hint="PDF, DOCX, PPTX, TXT, JPEG, or PNG · up to 25 MB"
              >
                <Input
                  id="material-file"
                  type="file"
                  accept={allowedTypes.join(',')}
                  onChange={(event) => chooseFile(event.target.files?.[0])}
                />
              </FormField>
            </div>
            <Button
              type="submit"
              variant="gradient"
              className="mt-4 w-full"
              disabled={uploadMutation.isPending}
            >
              {uploadMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Plus aria-hidden="true" />
              )}
              Upload material
            </Button>
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
              Visibility “Specific students” creates the record first; use Share to choose the
              students.
            </p>
          </form>
        </div>
      )}

      <Dialog
        open={Boolean(shareTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setShareTarget(null)
            setSelectedStudents([])
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share “{shareTarget?.title}”</DialogTitle>
            <DialogDescription>
              Choose the students who should see this material. Sharing is additive and can be
              repeated for more students.
            </DialogDescription>
          </DialogHeader>
          {(studentsQuery.data ?? []).length === 0 ? (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              You have no students with accepted bookings yet, so there is nobody to share with.
            </p>
          ) : (
            <ul className="max-h-64 space-y-2 overflow-y-auto">
              {(studentsQuery.data ?? []).map((student) => {
                const checked = selectedStudents.includes(student.student_id)
                return (
                  <li key={student.student_id}>
                    <label
                      className={cn(
                        'flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs font-medium transition-colors',
                        checked
                          ? 'border-brand-violet bg-brand-lavender-soft/60 text-brand-ink'
                          : 'border-border bg-white text-brand-ink/80',
                      )}
                    >
                      <input
                        type="checkbox"
                        className="size-4 accent-brand-violet"
                        checked={checked}
                        onChange={() =>
                          setSelectedStudents((current) =>
                            checked
                              ? current.filter((id) => id !== student.student_id)
                              : [...current, student.student_id],
                          )
                        }
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{student.full_name}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {student.sessions} session{student.sessions === 1 ? '' : 's'}
                        </span>
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShareTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={shareMutation.isPending || selectedStudents.length === 0}
              onClick={() => shareMutation.mutate()}
            >
              {shareMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Share2 aria-hidden="true" />
              )}
              Share with {selectedStudents.length || 'selected'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default TutorMaterialsPage
