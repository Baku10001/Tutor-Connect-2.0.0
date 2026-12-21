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
  'sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-full focus:bg-brand-navy focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lift'

const currentYear = new Date().getFullYear()

export function AuthLayout() {
  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-hidden bg-brand-paper">
      <a href="#main-content" className={skipLinkClass}>
        Skip to content
      </a>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-24 size-[30rem] rounded-full bg-brand-lavender/30 blur-3xl" />
        <div className="absolute top-1/3 -right-32 size-[28rem] rounded-full bg-brand-cyan/10 blur-3xl" />
        <div className="absolute inset-0 bg-grid-fine opacity-50 mask-fade-b" />
      </div>

      <header className="border-b border-border/60 bg-white/55 backdrop-blur-md">
        <Container className="flex h-12 items-center justify-between gap-4 sm:h-20">
          <Link
            to="/"
            aria-label="TutorConnect home"
            className="rounded-full focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/45"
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

      <main id="main-content" className="flex w-full flex-1 items-center py-1 sm:py-6 lg:py-6">
        <Suspense fallback={<PageLoader />}>
          <AnimatedOutlet />
        </Suspense>
      </main>

      <footer className="border-t border-border/60 bg-white/40 py-2 sm:py-5">
        <Container className="flex flex-col gap-0.5 text-center text-[11px] leading-4 text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:gap-1 sm:text-left sm:text-xs">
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
