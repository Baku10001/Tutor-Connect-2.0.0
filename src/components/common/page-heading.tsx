import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type PageHeadingProps = {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
}

export function PageHeading({ eyebrow, title, description, actions, className }: PageHeadingProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 border-b border-border/80 pb-6 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow ? <p className="text-sm font-semibold text-brand-ocean">{eyebrow}</p> : null}
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] text-brand-ink sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}
