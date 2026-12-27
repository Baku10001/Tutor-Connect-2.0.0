import type { ReactNode } from 'react'

import { Container } from '@/components/common/container'
import { cn } from '@/lib/utils'

type AuthShellProps = {
  eyebrow: string
  title: ReactNode
  description: string
  bullets?: string[]
  children: ReactNode
}

export function AuthShell({ eyebrow, title, description, bullets, children }: AuthShellProps) {
  return (
    <Container>
      <div className="grid items-start gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2.5 text-[11px] font-bold tracking-[0.22em] text-brand-violet uppercase">
            <span className="h-px w-7 bg-brand-violet/35" aria-hidden="true" />
            {eyebrow}
          </div>

          <h1 className="mt-4 font-display text-[clamp(2.6rem,5vw,4.4rem)] leading-[0.98] font-extrabold tracking-[-0.05em] text-brand-ink">
            {title}
          </h1>

          <p className="mt-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>

          {bullets?.length ? (
            <ul className="mt-7 space-y-3">
              {bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-2.5 text-sm text-brand-ink/75"
                >
                  <span
                    className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-violet"
                    aria-hidden="true"
                  />
                  {bullet}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className={cn('w-full max-w-lg justify-self-center lg:justify-self-end')}>{children}</div>
      </div>
    </Container>
  )
}
