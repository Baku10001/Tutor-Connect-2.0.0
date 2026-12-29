import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type SectionHeadingProps = {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  align?: 'left' | 'center'
  tone?: 'light' | 'dark'
  className?: string
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  tone = 'light',
  className,
}: SectionHeadingProps) {
  const centered = align === 'center'
  const dark = tone === 'dark'

  return (
    <div className={cn('max-w-3xl', centered && 'mx-auto text-center', className)}>
      {eyebrow ? (
        <p className={cn('text-sm font-semibold', dark ? 'text-brand-mist' : 'text-brand-ocean')}>
          {eyebrow}
        </p>
      ) : null}

      <h2
        className={cn(
          'mt-2 font-display text-[clamp(1.8rem,3.2vw,2.75rem)] leading-[1.08] font-bold tracking-[-0.035em]',
          dark ? 'text-white' : 'text-brand-ink',
        )}
      >
        {title}
      </h2>

      {description ? (
        <p
          className={cn(
            'mt-4 max-w-2xl text-base leading-relaxed',
            centered && 'mx-auto',
            dark ? 'text-white/70' : 'text-muted-foreground',
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  )
}
