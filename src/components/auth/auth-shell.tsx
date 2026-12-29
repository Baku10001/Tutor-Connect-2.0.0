import { Check } from 'lucide-react'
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
        <div className="max-w-xl pt-2 lg:pt-8">
          <p className="text-sm font-semibold text-brand-ocean">{eyebrow}</p>

          <h1 className="mt-3 font-display text-[clamp(2.35rem,4.6vw,3.75rem)] leading-[1.04] font-bold tracking-[-0.04em] text-brand-ink">
            {title}
          </h1>

          <p className="mt-5 text-base leading-relaxed text-muted-foreground">{description}</p>

          {bullets?.length ? (
            <ul className="mt-7 space-y-3">
              {bullets.map((bullet) => (
                <li key={bullet} className="flex items-start gap-2.5 text-sm text-brand-ink/80">
                  <Check className="mt-0.5 size-4 shrink-0 text-brand-ocean" aria-hidden="true" />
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
