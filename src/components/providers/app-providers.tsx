import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react'
import type { ReactNode } from 'react'
import { Toaster } from 'sonner'

import { AuthProvider } from '@/providers/auth-provider'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
})

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="user">
            {children}
            <Toaster
              position="top-center"
              theme="light"
              richColors
              closeButton
              offset={16}
              toastOptions={{
                classNames: {
                  toast:
                    'font-sans rounded-2xl border-border/80 bg-white text-foreground shadow-lift',
                  title: 'font-display font-bold',
                  description: 'text-muted-foreground',
                },
              }}
            />
          </MotionConfig>
        </LazyMotion>
      </AuthProvider>
    </QueryClientProvider>
  )
}
