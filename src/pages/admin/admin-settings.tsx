import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Pencil, Settings2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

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
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDateTime, toMessage } from '@/lib/supabase/data'
import { fetchAdminSettings, updateSetting } from '@/services/admin'
import type { PlatformSetting } from '@/types/admin'

type SettingDraft = {
  setting: PlatformSetting
  valueText: string
  description: string
  isPublic: boolean
}

function prettyValue(value: unknown) {
  return JSON.stringify(value, null, 2)
}

export function AdminSettingsPage() {
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState<SettingDraft | null>(null)
  const [jsonError, setJsonError] = useState<string | null>(null)

  useDocumentMeta({
    title: 'Platform settings',
    description: 'Review and update the database-backed TutorConnect platform settings.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['admin-settings'],
    queryFn: fetchAdminSettings,
    enabled: isSupabaseConfigured,
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!draft) throw new Error('Choose a setting first.')
      let parsed: unknown
      try {
        parsed = JSON.parse(draft.valueText)
      } catch {
        throw new Error('The value must be valid JSON.')
      }
      await updateSetting(
        draft.setting.key,
        parsed,
        draft.isPublic,
        draft.description.trim() || null,
      )
    },
    onSuccess: () => {
      toast.success('Platform setting saved.')
      setDraft(null)
      setJsonError(null)
      void queryClient.invalidateQueries({ queryKey: ['admin-settings'] })
    },
    onError: (error) => toast.error(toMessage(error, 'Could not save the platform setting.')),
  })

  const rows = query.data ?? []

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration"
        title="Platform settings"
        description="Database-backed operating values such as booking expiry and review rules. Public settings can be read by the app; private values stay server-side."
        actions={
          <Button asChild variant="outline">
            <Link to="/admin">Back to overview</Link>
          </Button>
        }
      />

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={Settings2}
          title="Settings need the live database"
          description="Platform defaults are seeded in the administration migration. Link Supabase to review real values."
        />
      ) : query.isLoading ? (
        <SkeletonCards count={3} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'Platform settings could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Settings2}
          title="No settings yet"
          description="The administration migration seeds the default settings. If this list is empty, confirm the migrations were applied."
        />
      ) : (
        <ul className="space-y-3">
          {rows.map((setting) => (
            <li
              key={setting.key}
              className="rounded-2xl border border-border/80 bg-white p-4 shadow-soft"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-mono text-xs font-bold text-brand-ink">{setting.key}</h2>
                    <Badge variant={setting.is_public ? 'cyan' : 'secondary'}>
                      {setting.is_public ? 'Public' : 'Private'}
                    </Badge>
                  </div>
                  {setting.description ? (
                    <p className="mt-1 text-[11px] text-muted-foreground">{setting.description}</p>
                  ) : null}
                  <pre className="mt-2 max-h-28 overflow-auto rounded-lg bg-brand-paper/70 p-2 text-[10px] text-brand-ink/75">
                    {prettyValue(setting.value)}
                  </pre>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Updated {formatDateTime(setting.updated_at)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDraft({
                      setting,
                      valueText: prettyValue(setting.value),
                      description: setting.description ?? '',
                      isPublic: setting.is_public,
                    })
                    setJsonError(null)
                  }}
                >
                  <Pencil aria-hidden="true" />
                  Edit
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={Boolean(draft)}
        onOpenChange={(open) => {
          if (!open) {
            setDraft(null)
            setJsonError(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit {draft?.setting.key}</DialogTitle>
            <DialogDescription>
              The value is stored as JSON. Changing a booking or review rule affects future requests,
              not existing records.
            </DialogDescription>
          </DialogHeader>
          {draft ? (
            <div className="space-y-3">
              <FormField
                label="Value (JSON)"
                htmlFor="setting-value"
                error={jsonError ?? undefined}
                required
              >
                <Textarea
                  id="setting-value"
                  rows={5}
                  value={draft.valueText}
                  className="font-mono text-xs"
                  onChange={(event) => {
                    setDraft({ ...draft, valueText: event.target.value })
                    setJsonError(null)
                  }}
                  onBlur={() => {
                    try {
                      JSON.parse(draft.valueText)
                    } catch {
                      setJsonError('This is not valid JSON.')
                    }
                  }}
                />
              </FormField>
              <FormField label="Description" htmlFor="setting-description" optional>
                <Input
                  id="setting-description"
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                />
              </FormField>
              <label className="flex items-center gap-2 rounded-xl border border-border bg-brand-paper/60 p-3 text-xs font-medium text-brand-ink">
                <input
                  type="checkbox"
                  className="size-4 accent-brand-violet"
                  checked={draft.isPublic}
                  onChange={(event) => setDraft({ ...draft, isPublic: event.target.checked })}
                />
                Allow the client application to read this setting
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
                <Settings2 aria-hidden="true" />
              )}
              Save setting
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AdminSettingsPage
