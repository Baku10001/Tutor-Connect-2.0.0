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
        <div
          className={cn(
            'inline-flex items-center gap-2.5 text-[11px] font-bold tracking-[0.22em] uppercase',
            dark ? 'text-brand-lavender' : 'text-brand-violet',
          )}
        >
          <span
            className={cn('h-px w-7', dark ? 'bg-brand-lavender/50' : 'bg-brand-violet/35')}
            aria-hidden="true"
          />
          {eyebrow}
        </div>
      ) : null}

      <h2
        className={cn(
          'mt-4 font-display text-[clamp(2rem,3.8vw,3.35rem)] leading-[1.02] font-extrabold tracking-[-0.04em]',
          dark ? 'text-white' : 'text-brand-ink',
        )}
      >
        {title}
      </h2>

      {description ? (
        <p
          className={cn(
            'mt-5 max-w-2xl text-base leading-relaxed sm:text-lg',
            centered && 'mx-auto',
            dark ? 'text-white/65' : 'text-muted-foreground',
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  )
}
