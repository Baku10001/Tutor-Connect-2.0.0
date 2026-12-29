import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export type StatusNoteTone = 'info' | 'warning' | 'danger' | 'success'

const toneStyles: Record<StatusNoteTone, string> = {
  info: 'border-brand-ocean/20 bg-brand-sky text-brand-deep',
  warning: 'border-amber-200 bg-amber-50 text-amber-950',
  danger: 'border-red-200 bg-red-50 text-red-950',
  success: 'border-green-200 bg-green-50 text-green-950',
}

const iconStyles: Record<StatusNoteTone, string> = {
  info: 'text-brand-ocean',
  warning: 'text-amber-700',
  danger: 'text-red-700',
  success: 'text-green-700',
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
      className={cn('flex gap-3 rounded-xl border p-4 sm:p-5', toneStyles[tone], className)}
    >
      <Icon className={cn('mt-0.5 size-4 shrink-0', iconStyles[tone])} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-display text-sm font-bold sm:text-base">{title}</p> : null}
        <div className={cn('text-sm leading-relaxed opacity-90', title && 'mt-1')}>{children}</div>
        {action ? <div className="mt-3 flex flex-wrap gap-2">{action}</div> : null}
      </div>
    </div>
  )
}
