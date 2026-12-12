import { Suspense } from 'react'

import { AnimatedOutlet } from '@/components/common/animated-outlet'
import { PageLoader } from '@/components/common/page-loader'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteHeader } from '@/components/layout/site-header'

const skipLinkClass =
  'sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-full focus:bg-brand-navy focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lift'

export function MarketingLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <a href="#main-content" className={skipLinkClass}>
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content" className="min-w-0 flex-1">
        <Suspense fallback={<PageLoader />}>
          <AnimatedOutlet />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  )
}
