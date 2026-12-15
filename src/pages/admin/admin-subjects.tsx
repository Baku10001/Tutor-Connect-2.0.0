import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookMarked, Loader2, Pencil, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { FormField } from '@/components/common/form-field'
import { PageHeading } from '@/components/common/page-heading'
import { Pagination } from '@/components/common/pagination'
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
import { cn } from '@/lib/utils'
import { toMessage } from '@/lib/supabase/data'
import {
  fetchAdminSubjects,
  fetchSubjectCategories,
  saveSubject,
} from '@/services/admin'

const pageSize = 50

type SubjectDraft = {
  id: string | null
  name: string
  slug: string
  categoryId: string
  description: string
  isActive: boolean
}

const blankDraft: SubjectDraft = {
  id: null,
  name: '',
  slug: '',
  categoryId: '',
  description: '',
  isActive: true,
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export function AdminSubjectsPage() {
  const queryClient = useQueryClient()
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [draft, setDraft] = useState<SubjectDraft | null>(null)

  useDocumentMeta({
    title: 'Subjects',
    description: 'Manage the subject catalogue used by tutor services and the public directory.',
    noIndex: true,
  })

  const subjectsQuery = useQuery({
    queryKey: ['admin-subjects', search, page],
    queryFn: () => fetchAdminSubjects({ search, page, pageSize }),
    enabled: isSupabaseConfigured,
  })

  const categoriesQuery = useQuery({
    queryKey: ['admin-subject-categories'],
    queryFn: fetchSubjectCategories,
    enabled: isSupabaseConfigured,
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!draft) throw new Error('Choose a subject first.')
      if (!draft.name.trim() || draft.name.trim().length < 2) {
        throw new Error('Use a subject name with at least 2 characters.')
      }
      if (!draft.slug.trim()) throw new Error('Add a URL slug.')
      await saveSubject({
        id: draft.id,
        name: draft.name.trim(),
        slug: draft.slug.trim(),
        categoryId: draft.categoryId || null,
        description: draft.description.trim() || null,
        isActive: draft.isActive,
      })
    },
    onSuccess: () => {
      toast.success(draft?.id ? 'Subject updated.' : 'Subject created.')
      setDraft(null)
      void queryClient.invalidateQueries({ queryKey: ['admin-subjects'] })
    },
    onError: (error) => toast.error(toMessage(error, 'Could not save the subject.')),
  })

  const rows = subjectsQuery.data?.rows ?? []

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration"
        title="Subject catalogue"
        description="Subjects used by tutor services, the public directory, materials, and assignments. Deactivate rather than delete when history exists."
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/admin">Back to overview</Link>
            </Button>
            <Button type="button" variant="gradient" onClick={() => setDraft({ ...blankDraft })}>
              <Plus aria-hidden="true" />
              New subject
            </Button>
          </>
        }
      />

      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault()
          setPage(1)
          setSearch(searchInput.trim())
        }}
      >
        <Input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search subjects"
          aria-label="Search subjects"
          className="max-w-sm"
        />
        <Button type="submit" variant="outline">
          <Search aria-hidden="true" />
          Search
        </Button>
      </form>

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={BookMarked}
          title="Subjects need the live database"
          description="The catalogue is seeded by the database migrations. Link Supabase to review and extend it."
        />
      ) : subjectsQuery.isLoading ? (
        <SkeletonCards count={3} />
      ) : subjectsQuery.isError ? (
        <ErrorPanel
          message={toMessage(subjectsQuery.error, 'Subjects could not be loaded.')}
          onRetry={() => void subjectsQuery.refetch()}
          retrying={subjectsQuery.isFetching}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title="No subjects found"
          description="Create the first subject or change the search term."
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border/80 bg-white shadow-soft">
            <table className="w-full min-w-[44rem] text-left text-xs">
              <caption className="sr-only">Subject catalogue</caption>
              <thead className="border-b border-border/70 bg-brand-paper/60 text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">Subject</th>
                  <th scope="col" className="px-4 py-3 font-bold">Category</th>
                  <th scope="col" className="px-4 py-3 font-bold">Tutors</th>
                  <th scope="col" className="px-4 py-3 font-bold">Status</th>
                  <th scope="col" className="px-4 py-3 font-bold">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((subject) => (
                  <tr key={subject.id} className="border-b border-border/50 last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-brand-ink">{subject.name}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                        {subject.slug}
                      </p>
                      {subject.description ? (
                        <p className="mt-1 line-clamp-2 max-w-md text-[11px] text-muted-foreground">
                          {subject.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-muted-foreground">
                      {subject.category_name ?? 'Uncategorised'}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-brand-ink">
                      {subject.tutor_count}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={subject.is_active ? 'success' : 'secondary'}>
                        {subject.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-[10px]"
                        onClick={() =>
                          setDraft({
                            id: subject.id,
                            name: subject.name,
                            slug: subject.slug,
                            categoryId: subject.category_id ?? '',
                            description: subject.description ?? '',
                            isActive: subject.is_active,
                          })
                        }
                      >
                        <Pencil aria-hidden="true" />
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={subjectsQuery.data?.total ?? 0}
            onPageChange={setPage}
          />
        </>
      )}

      <Dialog open={Boolean(draft)} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft?.id ? 'Edit subject' : 'New subject'}</DialogTitle>
            <DialogDescription>
              Changing a subject name or slug affects how it appears immediately. Existing tutor
              services keep their subject link.
            </DialogDescription>
          </DialogHeader>
          {draft ? (
            <div className="space-y-3">
              <FormField label="Name" htmlFor="subject-name" required>
                <Input
                  id="subject-name"
                  value={draft.name}
                  onChange={(event) => {
                    const name = event.target.value
                    setDraft({
                      ...draft,
                      name,
                      slug:
                        draft.id === null || !draft.slug
                          ? slugify(name)
                          : draft.slug,
                    })
                  }}
                />
              </FormField>
              <FormField
                label="URL slug"
                htmlFor="subject-slug"
                hint="Lowercase letters, numbers, and hyphens."
                required
              >
                <Input
                  id="subject-slug"
                  value={draft.slug}
                  onChange={(event) =>
                    setDraft({ ...draft, slug: slugify(event.target.value) })
                  }
                />
              </FormField>
              <FormField label="Category" htmlFor="subject-category" optional>
                <Select
                  id="subject-category"
                  value={draft.categoryId}
                  onChange={(event) => setDraft({ ...draft, categoryId: event.target.value })}
                >
                  <option value="">Uncategorised</option>
                  {(categoriesQuery.data ?? []).map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                      {category.is_active ? '' : ' (inactive)'}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Description" htmlFor="subject-description" optional>
                <Textarea
                  id="subject-description"
                  rows={3}
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                />
              </FormField>
              <label
                className={cn(
                  'flex items-center gap-2 rounded-xl border p-3 text-xs font-medium transition-colors',
                  draft.isActive
                    ? 'border-brand-violet bg-brand-lavender-soft/50 text-brand-ink'
                    : 'border-border bg-brand-paper/60 text-brand-ink/70',
                )}
              >
                <input
                  type="checkbox"
                  className="size-4 accent-brand-violet"
                  checked={draft.isActive}
                  onChange={(event) => setDraft({ ...draft, isActive: event.target.checked })}
                />
                Active and available for new tutor services
              </label>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Plus aria-hidden="true" />
              )}
              Save subject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AdminSubjectsPage
