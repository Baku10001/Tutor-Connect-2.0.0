import { ShieldCheck } from 'lucide-react'
import { Suspense } from 'react'

import { AnimatedOutlet } from '@/components/common/animated-outlet'
import { Container } from '@/components/common/container'
import { PageLoader } from '@/components/common/page-loader'
import { SiteHeader } from '@/components/layout/site-header'
import { DashboardNav } from '@/components/layout/workspace-nav'
import { Badge } from '@/components/ui/badge'
import { workspaceRoleCopy } from '@/config/workspace'
import { useAuth } from '@/providers/auth-provider'

export function DashboardLayout() {
  const { role, profile } = useAuth()

  if (!role) return null

  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main-content"
        className="focus:bg-brand-navy focus:shadow-lift sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-full focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content" className="min-w-0 flex-1 py-8 sm:py-10">
        <Container className="max-w-none">
          <div className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-5">
            <aside className="hidden lg:block">
              <div className="sticky top-24 space-y-4">
                <div className="border-border/80 shadow-soft rounded-2xl border bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary">{workspaceRoleCopy[role].label}</Badge>
                    <ShieldCheck className="size-4 text-green-600" aria-hidden="true" />
                  </div>
                  <p className="font-display text-brand-ink mt-2.5 truncate text-sm font-bold">
                    {profile?.full_name ?? 'Your account'}
                  </p>
                  <p className="text-muted-foreground mt-1 text-[11px] leading-relaxed">
                    {workspaceRoleCopy[role].description}
                  </p>
                </div>
                <div className="border-border/80 shadow-soft rounded-2xl border bg-white p-3">
                  <DashboardNav role={role} />
                </div>
              </div>
            </aside>

            <div className="min-w-0">
              <Suspense fallback={<PageLoader />}>
                <AnimatedOutlet />
              </Suspense>
            </div>
          </div>
        </Container>
      </main>
    </div>
  )
}
