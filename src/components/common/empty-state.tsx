import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
  className?: string
  tone?: 'light' | 'dark'
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  tone = 'light',
}: EmptyStateProps) {
  const dark = tone === 'dark'

  return (
    <div
      className={cn(
        'rounded-xl border border-dashed p-8 text-center sm:p-12',
        dark ? 'border-white/15 bg-white/5' : 'border-border bg-white',
        className,
      )}
    >
      <Icon
        className={cn('mx-auto size-6', dark ? 'text-brand-mist' : 'text-brand-ocean')}
        aria-hidden="true"
      />
      <h3
        className={cn(
          'mt-3 font-display text-xl font-bold tracking-tight',
          dark ? 'text-white' : 'text-brand-ink',
        )}
      >
        {title}
      </h3>
      <p
        className={cn(
          'mx-auto mt-2 max-w-xl text-sm leading-relaxed',
          dark ? 'text-white/60' : 'text-muted-foreground',
        )}
      >
        {description}
      </p>
      {action ? <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  )
}
