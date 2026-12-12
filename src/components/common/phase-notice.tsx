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
        'flex gap-4 rounded-2xl border border-brand-blue/20 bg-blue-50/75 p-5 text-blue-950 sm:p-6',
        className,
      )}
      role="note"
    >
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-brand-blue shadow-sm">
        <Info className="size-4.5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-display text-sm font-bold sm:text-base">{title}</p>
          <Badge variant="outline" className="border-blue-200 bg-white/80 text-blue-800">
            {phase}
          </Badge>
        </div>
        <div className="mt-1.5 text-sm leading-relaxed text-blue-950/75">{children}</div>
      </div>
    </div>
  )
}
