import { CloudOff, Loader2, RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function LoadingPanel({ label = 'Loading…', className }: { label?: string; className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-border bg-white p-8 text-center',
        className,
      )}
    >
      <Loader2 className="size-5 animate-spin text-brand-ocean motion-reduce:animate-none" aria-hidden="true" />
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
    </div>
  )
}

export function SkeletonCards({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-3', className)} aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="rounded-xl border border-border/70 bg-white p-5 shadow-soft">
          <div className="flex items-center gap-3">
            <Skeleton className="size-12 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
          <div className="mt-5 space-y-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
          </div>
          <Skeleton className="mt-5 h-9 w-28 rounded-lg" />
        </div>
      ))}
    </div>
  )
}

type ErrorPanelProps = {
  title?: string
  message: string
  onRetry?: () => void
  retrying?: boolean
  className?: string
}

export function ErrorPanel({
  title = 'Something did not load',
  message,
  onRetry,
  retrying,
  className,
}: ErrorPanelProps) {
  return (
    <div
      role="alert"
      className={cn(
        'rounded-xl border border-red-200 bg-red-50/70 p-6 text-center sm:p-8',
        className,
      )}
    >
      <CloudOff className="mx-auto size-5 text-red-700" aria-hidden="true" />
      <h2 className="mt-3 font-display text-lg font-bold text-red-950">{title}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-red-900/80">{message}</p>
      {onRetry ? (
        <Button type="button" variant="outline" className="mt-5" onClick={onRetry} disabled={retrying}>
          <RefreshCw aria-hidden="true" />
          {retrying ? 'Trying again…' : 'Try again'}
        </Button>
      ) : null}
    </div>
  )
}
