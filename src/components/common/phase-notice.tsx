import { Info } from 'lucide-react'
import type { ReactNode } from 'react'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type PhaseNoticeProps = {
  phase: string
  title: string
  children: ReactNode
  className?: string
}

export function PhaseNotice({ phase, title, children, className }: PhaseNoticeProps) {
  return (
    <div
      className={cn(
        'flex gap-3 rounded-xl border border-brand-ocean/20 bg-brand-sky p-5 text-brand-deep sm:p-6',
        className,
      )}
      role="note"
    >
      <Info className="mt-0.5 size-4 shrink-0 text-brand-ocean" aria-hidden="true" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-display text-sm font-semibold sm:text-base">{title}</p>
          <Badge variant="outline" className="border-brand-mist bg-white text-brand-deep">
            {phase}
          </Badge>
        </div>
        <div className="mt-1.5 text-sm leading-relaxed text-brand-deep/85">{children}</div>
      </div>
    </div>
  )
}
