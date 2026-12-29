import { ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'

import { AuthBackendNotice } from '@/components/auth/auth-backend-notice'
import { cn } from '@/lib/utils'
import { isSupabaseConfigured } from '@/lib/supabase/client'

type AuthCardProps = {
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  badge?: string | null
  className?: string
}

export function AuthCard({
  title,
  description,
  children,
  footer,
  badge = 'Secure account',
  className,
}: AuthCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-white p-6 shadow-soft sm:p-8',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-brand-ink">{title}</h2>
          {description ? (
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {badge ? (
          <span className="shrink-0 rounded-md border border-brand-mist bg-brand-sky px-2.5 py-1 text-xs font-semibold text-brand-deep">
            {badge}
          </span>
        ) : null}
      </div>

      {!isSupabaseConfigured ? (
        <div className="mt-5">
          <AuthBackendNotice />
        </div>
      ) : null}

      <div className="mt-6">{children}</div>

      {footer ? <div className="mt-6">{footer}</div> : null}

      <div className="mt-6 flex items-start gap-2.5 border-t border-border/80 pt-4">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-ocean" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          {isSupabaseConfigured
            ? 'Passwords are handled by Supabase Auth over TLS. TutorConnect never stores your password.'
            : 'Account access remains unavailable until the authentication backend is connected.'}
        </p>
      </div>
    </div>
  )
}
