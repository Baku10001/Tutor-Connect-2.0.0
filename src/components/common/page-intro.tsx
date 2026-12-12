import type { ReactNode } from 'react'

import { Container } from '@/components/common/container'
import { cn } from '@/lib/utils'

type PageIntroProps = {
  eyebrow: string
  title: ReactNode
  description: ReactNode
  actions?: ReactNode
  align?: 'left' | 'center'
  className?: string
  children?: ReactNode
}

export function PageIntro({
  eyebrow,
  title,
  description,
  actions,
  align = 'left',
  className,
  children,
}: PageIntroProps) {
  const centered = align === 'center'

  return (
    <section
      className={cn(
        'relative isolate overflow-hidden border-b border-border/60 pt-14 pb-16 sm:pt-20 sm:pb-20 lg:pt-24 lg:pb-24',
        className,
      )}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-32 size-[30rem] rounded-full bg-brand-lavender/35 blur-3xl" />
        <div className="absolute -top-24 right-0 size-[26rem] rounded-full bg-brand-cyan/10 blur-3xl" />
        <div className="absolute inset-0 bg-grid-fine opacity-60 mask-fade-b" />
      </div>

      <Container>
        <div className={cn('max-w-4xl', centered && 'mx-auto text-center')}>
          <div
            className={cn(
              'inline-flex items-center gap-2.5 text-[11px] font-bold tracking-[0.22em] text-brand-violet uppercase',
            )}
          >
            <span className="h-px w-7 bg-brand-violet/35" aria-hidden="true" />
            {eyebrow}
          </div>

          <h1 className="mt-5 font-display text-[clamp(2.7rem,5.8vw,5rem)] leading-[0.98] font-extrabold tracking-[-0.05em] text-brand-ink">
            {title}
          </h1>

          <p
            className={cn(
              'mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg',
              centered && 'mx-auto',
            )}
          >
            {description}
          </p>

          {actions ? (
            <div className={cn('mt-8 flex flex-wrap gap-3', centered && 'justify-center')}>
              {actions}
            </div>
          ) : null}
        </div>

        {children ? <div className="mt-12 sm:mt-16">{children}</div> : null}
      </Container>
    </section>
  )
}
