import { ArrowLeft } from 'lucide-react'
import { Suspense } from 'react'
import { Link } from 'react-router-dom'

import { Logo } from '@/components/brand/logo'
import { AnimatedOutlet } from '@/components/common/animated-outlet'
import { Container } from '@/components/common/container'
import { PageLoader } from '@/components/common/page-loader'
import { Button } from '@/components/ui/button'
import { isSupabaseConfigured } from '@/lib/supabase/client'

const skipLinkClass =
  'sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-lg focus:bg-brand-navy focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lift'

const currentYear = new Date().getFullYear()

export function AuthLayout() {
  return (
    <div className="flex min-h-svh flex-col bg-brand-paper">
      <a href="#main-content" className={skipLinkClass}>
        Skip to content
      </a>

      <header className="border-b border-border/80 bg-white">
        <Container className="flex h-16 max-w-none items-center justify-between gap-4 px-3 sm:h-18 sm:px-4">
          <Link
            to="/"
            aria-label="TutorConnect home"
            className="rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            <Logo />
          </Link>
          <Button asChild variant="ghost" size="sm">
            <Link to="/">
              <ArrowLeft aria-hidden="true" />
              Back to home
            </Link>
          </Button>
        </Container>
      </header>

      <main id="main-content" className="flex w-full flex-1 items-center py-3 sm:py-8">
        <Suspense fallback={<PageLoader />}>
          <AnimatedOutlet />
        </Suspense>
      </main>

      <footer className="border-t border-border/80 bg-white py-3">
        <Container className="flex flex-col gap-1 text-center text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <p>© {currentYear} TutorConnect</p>
          <p>
            {isSupabaseConfigured
              ? 'Secure accounts powered by Supabase Auth'
              : 'Authentication backend not configured in this build'}
          </p>
        </Container>
      </footer>
    </div>
  )
}
