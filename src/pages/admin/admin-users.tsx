import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Search, ShieldCheck, UserCog, UserPlus, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { CreateAccountDialog } from '@/components/admin/create-account-dialog'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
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
import { formatDate, toMessage } from '@/lib/supabase/data'
import { useAuth } from '@/providers/auth-provider'
import { fetchAdminUsers, setUserRole, setUserStatus } from '@/services/admin'
import type { AdminUser } from '@/types/admin'
import { roleLabels } from '@/types/auth'

const pageSize = 25

const statusVariant = {
  active: 'success',
  suspended: 'warning',
  deleted: 'destructive',
} as const

export function AdminUsersPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const urlSearch = searchParams.get('q') ?? ''
  const [syncedUrlSearch, setSyncedUrlSearch] = useState(urlSearch)
  const [searchInput, setSearchInput] = useState(urlSearch)
  const [search, setSearch] = useState(urlSearch)
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [createOpen, setCreateOpen] = useState(false)
  const [statusTarget, setStatusTarget] = useState<{
    account: AdminUser
    status: 'active' | 'suspended' | 'deleted'
  } | null>(null)
  const [reason, setReason] = useState('')

  // The workspace header search lands here as ?q=… so the results match it.
  if (syncedUrlSearch !== urlSearch) {
    setSyncedUrlSearch(urlSearch)
    setSearchInput(urlSearch)
    setSearch(urlSearch)
    setPage(1)
  }

  useDocumentMeta({
    title: 'User management',
    description: 'Search accounts, review roles, and suspend or restore access with an audited reason.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['admin-users', search, role, status, page],
    queryFn: () => fetchAdminUsers({ search, role, status, page, pageSize }),
    enabled: isSupabaseConfigured,
  })

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    void queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
  }

  const statusMutation = useMutation({
    mutationFn: async () => {
      if (!statusTarget) throw new Error('Choose an account first.')
      if (statusTarget.status !== 'active' && !reason.trim()) {
        throw new Error('Explain why this account status is changing.')
      }
      await setUserStatus(statusTarget.account.user_id, statusTarget.status, reason.trim() || undefined)
    },
    onSuccess: () => {
      toast.success('Account status updated and the decision recorded.')
      setStatusTarget(null)
      setReason('')
      invalidate()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not update the account status.')),
  })

  const roleMutation = useMutation({
    mutationFn: (input: { account: AdminUser; role: 'student' | 'tutor' }) =>
      setUserRole(input.account.user_id, input.role),
    onSuccess: () => {
      toast.success('Account role updated.')
      invalidate()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not update the account role.')),
  })

  const rows = query.data?.rows ?? []

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration"
        title="User accounts"
        description="Create student or tutor accounts, search real accounts, and make audited access decisions. The administrator role can never be granted from this screen."
        actions={
          <>
            <Button
              type="button"
              variant="gradient"
              disabled={!isSupabaseConfigured}
              onClick={() => setCreateOpen(true)}
            >
              <UserPlus aria-hidden="true" />
              Add account
            </Button>
            <Button asChild variant="outline">
              <Link to="/admin">Back to overview</Link>
            </Button>
          </>
        }
      />

      <form
        className="grid gap-3 rounded-2xl border border-border/70 bg-white p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-[10rem_10rem_minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault()
          const next = searchInput.trim()
          setPage(1)
          setSearch(next)
          setSearchParams(next ? { q: next } : {})
        }}
      >
        <Select
          aria-label="Filter by role"
          value={role}
          onChange={(event) => {
            setRole(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All roles</option>
          <option value="student">Students</option>
          <option value="tutor">Tutors</option>
          <option value="admin">Administrators</option>
        </Select>
        <Select
          aria-label="Filter by account status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="deleted">Deleted</option>
        </Select>
        <Input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search by name or email"
          aria-label="Search accounts"
        />
        <Button type="submit" variant="default">
          <Search aria-hidden="true" />
          Search
        </Button>
      </form>

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={UsersRound}
          title="User management needs the live database"
          description="There are no sample accounts. Link Supabase and sign in as a bootstrapped administrator."
        />
      ) : query.isLoading ? (
        <SkeletonCards count={3} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'User accounts could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No accounts match"
          description="Try a different search term, role, or status."
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border/80 bg-white shadow-soft">
            <table className="w-full min-w-[52rem] text-left text-xs">
              <caption className="sr-only">User accounts</caption>
              <thead className="border-b border-border/70 bg-brand-paper/60 text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">Account</th>
                  <th scope="col" className="px-4 py-3 font-bold">Role</th>
                  <th scope="col" className="px-4 py-3 font-bold">Status</th>
                  <th scope="col" className="px-4 py-3 font-bold">Joined</th>
                  <th scope="col" className="px-4 py-3 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((account) => {
                  const self = account.user_id === user?.id
                  return (
                    <tr key={account.user_id} className="border-b border-border/50 last:border-0">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-brand-ink">{account.full_name}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {account.email ?? 'Email not exposed'}
                        </p>
                        {account.city ? (
                          <p className="text-[10px] text-muted-foreground">{account.city}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary">{roleLabels[account.role]}</Badge>
                        {account.tutor_verification_status ? (
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            Tutor: {account.tutor_verification_status}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusVariant[account.account_status]}>
                          {account.account_status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-muted-foreground">
                        {formatDate(account.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        {self ? (
                          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <ShieldCheck className="size-3.5" aria-hidden="true" />
                            Your own account
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {account.account_status !== 'active' ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-[10px]"
                                disabled={statusMutation.isPending}
                                onClick={() => {
                                  setStatusTarget({ account, status: 'active' })
                                  setReason('')
                                }}
                              >
                                Restore
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-[10px]"
                                disabled={statusMutation.isPending}
                                onClick={() => {
                                  setStatusTarget({ account, status: 'suspended' })
                                  setReason('')
                                }}
                              >
                                Suspend
                              </Button>
                            )}
                            {account.account_status !== 'deleted' ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-[10px] text-destructive hover:bg-red-50 hover:text-destructive"
                                disabled={statusMutation.isPending}
                                onClick={() => {
                                  setStatusTarget({ account, status: 'deleted' })
                                  setReason('')
                                }}
                              >
                                Delete
                              </Button>
                            ) : null}
                            {account.role === 'student' ? (
                              <ConfirmDialog
                                trigger={
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2 text-[10px]"
                                  >
                                    Make tutor
                                  </Button>
                                }
                                title={`Change ${account.full_name} to a tutor account?`}
                                description="The account gains the tutor workspace and can submit a profile for verification. Existing student history is kept."
                                confirmLabel="Change role"
                                onConfirm={() => roleMutation.mutateAsync({ account, role: 'tutor' })}
                              >
                                <p className="text-xs text-muted-foreground">
                                  Only student and tutor roles can be assigned here. Admin access is
                                  server-bootstrap only.
                                </p>
                              </ConfirmDialog>
                            ) : account.role === 'tutor' ? (
                              <ConfirmDialog
                                trigger={
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2 text-[10px]"
                                  >
                                    Make student
                                  </Button>
                                }
                                title={`Change ${account.full_name} to a student account?`}
                                description="The tutor workspace and public profile are no longer available to this account. Existing bookings remain in the record."
                                confirmLabel="Change role"
                                onConfirm={() => roleMutation.mutateAsync({ account, role: 'student' })}
                              >
                                <p className="text-xs text-muted-foreground">
                                  This does not delete bookings, reviews, or learning records.
                                </p>
                              </ConfirmDialog>
                            ) : null}
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={query.data?.total ?? 0}
            onPageChange={setPage}
          />
        </>
      )}

      <Dialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setStatusTarget(null)
            setReason('')
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {statusTarget?.status === 'active'
                ? `Restore ${statusTarget?.account.full_name}?`
                : statusTarget?.status === 'suspended'
                  ? `Suspend ${statusTarget?.account.full_name}?`
                  : `Delete ${statusTarget?.account.full_name}?`}
            </DialogTitle>
            <DialogDescription>
              {statusTarget?.status === 'active'
                ? 'The account can sign in and use the platform again. The decision is recorded in the audit trail.'
                : statusTarget?.status === 'suspended'
                  ? 'The account cannot use protected actions while suspended. Explain the reason clearly because it is audited.'
                  : 'The account is marked deleted and access is blocked. This is not a hard delete of every historical record.'}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Reason for this decision"
            aria-label="Account status reason"
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setStatusTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={
                statusTarget?.status === 'active'
                  ? 'default'
                  : statusTarget?.status === 'deleted'
                    ? 'destructive'
                    : 'outline'
              }
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate()}
            >
              {statusMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <UserCog aria-hidden="true" />
              )}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CreateAccountDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}

export default AdminUsersPage
