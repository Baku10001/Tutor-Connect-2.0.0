import { useQuery } from '@tanstack/react-query'
import { CalendarDays, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { Pagination } from '@/components/common/pagination'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDateTime, formatMoney, toMessage } from '@/lib/supabase/data'
import { fetchAdminBookings } from '@/services/admin'
import { bookingStatusLabels, bookingStatusVariants } from '@/types/bookings'
import { teachingModeLabels } from '@/types/marketplace'

const pageSize = 25

const statuses = [
  ['', 'All statuses'],
  ['pending', 'Pending'],
  ['accepted', 'Accepted'],
  ['rescheduled', 'Rescheduled'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled'],
  ['rejected', 'Declined'],
] as const

export function AdminBookingsPage() {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)

  useDocumentMeta({
    title: 'Bookings',
    description: 'Read-only oversight of real TutorConnect bookings for support and dispute review.',
    noIndex: true,
  })

  const query = useQuery({
    queryKey: ['admin-bookings', search, status, page],
    queryFn: () => fetchAdminBookings({ search, status, page, pageSize }),
    enabled: isSupabaseConfigured,
  })

  const rows = query.data?.rows ?? []

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration"
        title="Bookings"
        description="Read-only booking oversight. Participants manage their own sessions; administrators use this view to support disputes without silently changing records."
        actions={
          <Button asChild variant="outline">
            <Link to="/admin">Back to overview</Link>
          </Button>
        }
      />

      <form
        className="grid gap-3 rounded-2xl border border-border/70 bg-white p-4 shadow-soft sm:grid-cols-[10rem_minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault()
          setPage(1)
          setSearch(searchInput.trim())
        }}
      >
        <Select
          aria-label="Filter by booking status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          {statuses.map(([value, label]) => (
            <option key={value || 'all'} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search student, tutor, or subject"
          aria-label="Search bookings"
        />
        <Button type="submit" variant="outline">
          <Search aria-hidden="true" />
          Search
        </Button>
      </form>

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={CalendarDays}
          title="Bookings need the live database"
          description="There are no sample bookings. Link Supabase and sign in as an administrator."
        />
      ) : query.isLoading ? (
        <SkeletonCards count={3} />
      ) : query.isError ? (
        <ErrorPanel
          message={toMessage(query.error, 'Bookings could not be loaded.')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No bookings match"
          description="Try another status or search term."
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border/80 bg-white shadow-soft">
            <table className="w-full min-w-[58rem] text-left text-xs">
              <caption className="sr-only">Platform bookings</caption>
              <thead className="border-b border-border/70 bg-brand-paper/60 text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">Session</th>
                  <th scope="col" className="px-4 py-3 font-bold">Student</th>
                  <th scope="col" className="px-4 py-3 font-bold">Tutor</th>
                  <th scope="col" className="px-4 py-3 font-bold">Mode</th>
                  <th scope="col" className="px-4 py-3 font-bold">Value</th>
                  <th scope="col" className="px-4 py-3 font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((booking) => (
                  <tr key={booking.id} className="border-b border-border/50 last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-brand-ink">{booking.subject_name}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {formatDateTime(booking.starts_at)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-brand-ink">{booking.student_name}</td>
                    <td className="px-4 py-3 text-[11px] text-brand-ink">{booking.tutor_name}</td>
                    <td className="px-4 py-3 text-[11px] text-muted-foreground">
                      {teachingModeLabels[booking.teaching_mode]}
                    </td>
                    <td className="px-4 py-3 text-[11px] font-semibold text-brand-ink">
                      {formatMoney(booking.total_price, booking.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={bookingStatusVariants[booking.status]}>
                        {bookingStatusLabels[booking.status]}
                      </Badge>
                    </td>
                  </tr>
                ))}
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
    </div>
  )
}

export default AdminBookingsPage
