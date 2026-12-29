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
        'relative border-b border-border/80 bg-white pt-12 pb-14 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20',
        className,
      )}
    >
      <Container>
        <div className={cn('max-w-4xl', centered && 'mx-auto text-center')}>
          <p className="text-sm font-semibold text-brand-ocean">{eyebrow}</p>

          <h1 className="mt-3 font-display text-[clamp(2.35rem,4.8vw,3.9rem)] leading-[1.05] font-bold tracking-[-0.04em] text-brand-ink">
            {title}
          </h1>

          <p
            className={cn(
              'mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg',
              centered && 'mx-auto',
            )}
          >
            {description}
          </p>

          {actions ? (
            <div className={cn('mt-7 flex flex-wrap gap-3', centered && 'justify-center')}>
              {actions}
            </div>
          ) : null}
        </div>

        {children ? <div className="mt-10 sm:mt-12">{children}</div> : null}
      </Container>
    </section>
  )
}
