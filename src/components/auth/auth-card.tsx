import { ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'

import { AuthBackendNotice } from '@/components/auth/auth-backend-notice'
import { cn } from '@/lib/utils'
import { isSupabaseConfigured } from '@/lib/supabase/client'

type AuthCardProps = {
  title: string
  description: ReactNode
  children: ReactNode
  footer?: ReactNode
  badge?: string
  notice?: ReactNode
  className?: string
}

export function AuthCard({
  title,
  description,
  children,
  footer,
  badge = 'Secure account',
  notice,
  className,
}: AuthCardProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[2rem] border border-border/80 bg-white p-6 shadow-lift sm:p-8',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-20 size-56 rounded-full bg-brand-lavender/25 blur-3xl"
      />

      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-brand-ink">
              {title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
          </div>
          <span className="shrink-0 rounded-full border border-brand-violet/20 bg-brand-lavender-soft px-2.5 py-1 text-[10px] font-bold tracking-wide text-brand-violet uppercase">
            {badge}
          </span>
        </div>

        {!isSupabaseConfigured ? (
          <div className="mt-5">
            <AuthBackendNotice />
          </div>
        ) : null}

        <div className="mt-6">{children}</div>

        {footer ? <div className="mt-6">{footer}</div> : null}

        {notice ? (
          <div className="mt-6 rounded-xl border border-border/70 bg-brand-paper p-3.5 text-[11px] leading-relaxed text-muted-foreground">
            {notice}
          </div>
        ) : null}

        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-border/70 bg-brand-paper p-3.5">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-brand-violet" aria-hidden="true" />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {isSupabaseConfigured
              ? 'Passwords are handled by Supabase Auth over TLS. TutorConnect never stores your password.'
              : 'Account access remains unavailable until the authentication backend is connected.'}
          </p>
        </div>
      </div>
    </div>
  )
}
