import type { ReactNode } from 'react'

import { Container } from '@/components/common/container'
import { PageIntro } from '@/components/common/page-intro'
import { PhaseNotice } from '@/components/common/phase-notice'
import { cn } from '@/lib/utils'

export type LegalSection = {
  id: string
  title: string
  body: ReactNode
}

type LegalDocumentProps = {
  eyebrow: string
  title: ReactNode
  description: string
  status: string
  sections: LegalSection[]
  footer?: ReactNode
}

export function LegalDocument({
  eyebrow,
  title,
  description,
  status,
  sections,
  footer,
}: LegalDocumentProps) {
  return (
    <>
      <PageIntro eyebrow={eyebrow} title={title} description={description} />

      <section className="py-14 sm:py-20">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[16rem_1fr] lg:gap-16">
            <aside className="lg:sticky lg:top-28 lg:self-start">
              <p className="text-[11px] font-bold tracking-[0.18em] text-brand-violet uppercase">
                On this page
              </p>
              <nav aria-label="Document sections" className="mt-4">
                <ol className="space-y-2 border-l border-border pl-4">
                  {sections.map((section, index) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="group flex gap-2.5 text-xs leading-relaxed text-muted-foreground transition-colors hover:text-brand-violet"
                      >
                        <span className="font-display font-bold text-brand-lavender">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        {section.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
              <p className="mt-6 rounded-xl border border-border/70 bg-brand-paper p-3 text-[11px] leading-relaxed text-muted-foreground">
                {status}
              </p>
            </aside>

            <div className="min-w-0">
              <PhaseNotice phase="Pre-launch" title="Project-stage summary, not a final legal policy">
                TutorConnect is in its foundation phase. This document describes the intended
                product rules in plain language. A reviewed policy will be published before public
                registration opens, and material changes will be announced in the product.
              </PhaseNotice>

              <div className="mt-10 space-y-10">
                {sections.map((section, index) => (
                  <section key={section.id} id={section.id} className="scroll-mt-28">
                    <div className="flex items-baseline gap-3">
                      <span className="font-display text-xs font-extrabold tracking-widest text-brand-lavender">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <h2 className="font-display text-xl font-bold tracking-tight text-brand-ink sm:text-2xl">
                        {section.title}
                      </h2>
                    </div>
                    <div
                      className={cn(
                        'mt-3 space-y-3 pl-0 text-sm leading-relaxed text-muted-foreground sm:pl-8',
                        '[&_a]:font-semibold [&_a]:text-brand-violet [&_a]:underline-offset-4 [&_a:hover]:underline',
                        '[&_li]:relative [&_li]:pl-5 [&_strong]:font-semibold [&_strong]:text-brand-ink',
                        '[&_ul]:space-y-2',
                        '[&_ul>li]:before:absolute [&_ul>li]:before:top-[0.62em] [&_ul>li]:before:left-0 [&_ul>li]:before:size-1.5 [&_ul>li]:before:rounded-full [&_ul>li]:before:bg-brand-violet/70',
                      )}
                    >
                      {section.body}
                    </div>
                  </section>
                ))}
              </div>

              {footer ? (
                <div className="mt-12 rounded-2xl border border-border/80 bg-white p-6 text-sm leading-relaxed text-muted-foreground shadow-soft">
                  {footer}
                </div>
              ) : null}
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}
