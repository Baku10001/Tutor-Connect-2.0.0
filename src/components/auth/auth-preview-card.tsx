import { LockKeyhole } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type AuthPreviewCardProps = {
  title: string
  description: string
  children: ReactNode
  footer?: ReactNode
  notice?: string
  className?: string
}

export function AuthPreviewCard({
  title,
  description,
  children,
  footer,
  notice = 'Authentication is not connected in this foundation preview. No credentials are accepted or stored here.',
  className,
}: AuthPreviewCardProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[2rem] border border-border/80 bg-white p-6 shadow-lift sm:p-8',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-20 size-56 rounded-full bg-brand-lavender/25 blur-3xl"
      />

      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-brand-ink">
              {title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
          </div>
          <span className="shrink-0 rounded-full border border-brand-blue/20 bg-blue-50 px-2.5 py-1 text-[10px] font-bold tracking-wide text-blue-800 uppercase">
            Phase 2
          </span>
        </div>

        <div className="mt-6">{children}</div>

        {footer ? <div className="mt-6">{footer}</div> : null}

        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-border/70 bg-brand-paper p-3.5">
          <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-brand-violet" aria-hidden="true" />
          <p className="text-[11px] leading-relaxed text-muted-foreground">{notice}</p>
        </div>
      </div>
    </div>
  )
}
