import { AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'

import { Logo } from '@/components/brand/logo'
import { Container } from '@/components/common/container'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function RouteErrorPage() {
  const headingRef = useRef<HTMLHeadingElement>(null)

  useDocumentMeta({
    title: 'Something Went Wrong',
    description:
      'This TutorConnect page could not load. Reload the page or return to the home page.',
    noIndex: true,
  })

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-hidden bg-brand-paper">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-24 size-[30rem] rounded-full bg-brand-lavender/30 blur-3xl" />
        <div className="absolute top-1/3 -right-32 size-[28rem] rounded-full bg-brand-cyan/10 blur-3xl" />
        <div className="absolute inset-0 bg-grid-fine opacity-50 mask-fade-b" />
      </div>

      <header className="border-b border-border/60 bg-white/55 backdrop-blur-md">
        <Container className="flex h-20 items-center justify-between gap-4">
          <Link
            to="/"
            aria-label="TutorConnect home"
            className="rounded-full focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/45"
          >
            <Logo />
          </Link>
          <p className="text-[11px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
            Secure account platform
          </p>
        </Container>
      </header>

      <main className="flex flex-1 items-center py-16 sm:py-20">
        <Container>
          <div className="mx-auto max-w-2xl rounded-[2rem] border border-border/80 bg-white/85 p-8 text-center shadow-lift backdrop-blur-sm sm:p-12">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </span>

            <p className="mt-6 text-[11px] font-bold tracking-[0.18em] text-brand-violet uppercase">
              Unexpected interruption
            </p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="mt-3 font-display text-3xl font-extrabold tracking-[-0.04em] text-brand-ink focus:outline-none sm:text-4xl"
            >
              This page hit a snag.
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              The page could not finish loading. Nothing was saved or changed. Reload to try again,
              or return home and take another path.
            </p>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                type="button"
                variant="gradient"
                size="lg"
                onClick={() => window.location.reload()}
              >
                <RefreshCw aria-hidden="true" />
                Reload page
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/">
                  <ArrowLeft aria-hidden="true" />
                  Back to home
                </Link>
              </Button>
            </div>

            <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
              If this keeps happening, the site may be updating. Try again in a moment.
            </p>
          </div>
        </Container>
      </main>

      <footer className="border-t border-border/60 bg-white/40 py-5">
        <Container className="text-center text-xs text-muted-foreground">
          <p>TutorConnect · Secure accounts</p>
        </Container>
      </footer>
    </div>
  )
}

export default RouteErrorPage
