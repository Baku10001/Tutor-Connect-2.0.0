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
    title: 'TutorConnect page could not load',
    description:
      'Reload this page or return home and reopen the page you were trying to use.',
    noIndex: true,
  })

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <div className="flex min-h-svh flex-col bg-brand-paper">
      <header className="border-b border-border bg-white">
        <Container className="flex h-20 items-center justify-between gap-4">
          <Link
            to="/"
            aria-label="TutorConnect home"
            className="rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring/45 focus-visible:outline-none"
          >
            <Logo />
          </Link>
          <p className="text-sm font-medium text-muted-foreground">Secure account platform</p>
        </Container>
      </header>

      <main className="flex flex-1 items-center py-16 sm:py-20">
        <Container>
          <div className="mx-auto max-w-2xl rounded-xl border border-border bg-white p-8 text-center shadow-soft sm:p-12">
            <AlertTriangle className="mx-auto size-7 text-amber-700" aria-hidden="true" />

            <p className="mt-5 text-sm font-semibold text-brand-ocean">Page loading issue</p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="mt-2 font-display text-3xl font-bold tracking-[-0.04em] text-brand-ink focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:text-4xl"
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
                variant="default"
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

      <footer className="border-t border-border bg-white py-5">
        <Container className="text-center text-xs text-muted-foreground">
          <p>TutorConnect. Secure accounts.</p>
        </Container>
      </footer>
    </div>
  )
}

export default RouteErrorPage
