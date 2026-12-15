import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export type StatusNoteTone = 'info' | 'warning' | 'danger' | 'success'

const toneStyles: Record<StatusNoteTone, string> = {
  info: 'border-brand-blue/20 bg-blue-50/80 text-blue-950',
  warning: 'border-amber-200 bg-amber-50 text-amber-950',
  danger: 'border-red-200 bg-red-50 text-red-950',
  success: 'border-green-200 bg-green-50 text-green-950',
}

const iconStyles: Record<StatusNoteTone, string> = {
  info: 'bg-white text-brand-blue',
  warning: 'bg-white text-amber-700',
  danger: 'bg-white text-red-700',
  success: 'bg-white text-green-700',
}

const icons = {
  info: Info,
  warning: AlertTriangle,
  danger: ShieldAlert,
  success: CheckCircle2,
} as const

type StatusNoteProps = {
  tone?: StatusNoteTone
  title?: string
  children: ReactNode
  action?: ReactNode
  className?: string
}

/**
 * Consistent inline guidance for missing configuration, errors, and success
 * confirmations. Never use this to imply a backend action succeeded when it
 * did not run.
 */
export function StatusNote({ tone = 'info', title, children, action, className }: StatusNoteProps) {
  const Icon = icons[tone]

  return (
    <div
      role={tone === 'danger' ? 'alert' : 'note'}
      className={cn('flex gap-3.5 rounded-2xl border p-4 sm:p-5', toneStyles[tone], className)}
    >
      <span
        className={cn(
          'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full shadow-sm',
          iconStyles[tone],
        )}
      >
        <Icon className="size-4.5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        {title ? <p className="font-display text-sm font-bold sm:text-base">{title}</p> : null}
        <div className={cn('text-sm leading-relaxed opacity-90', title && 'mt-1')}>{children}</div>
        {action ? <div className="mt-3 flex flex-wrap gap-2">{action}</div> : null}
      </div>
    </div>
  )
}
