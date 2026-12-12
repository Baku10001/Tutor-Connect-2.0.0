import { useId } from 'react'

import { cn } from '@/lib/utils'

type LogoProps = {
  className?: string
  tone?: 'default' | 'inverse'
}

export function Logo({ className, tone = 'default' }: LogoProps) {
  const gradientId = `logo-${useId().replaceAll(':', '')}`
  const inverse = tone === 'inverse'

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg
        viewBox="0 0 64 64"
        className="size-9 shrink-0 drop-shadow-[0_6px_14px_rgba(91,33,182,0.28)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="10" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#7c3aed" />
            <stop offset=".52" stopColor="#6d28d9" />
            <stop offset="1" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="18" fill="#120b2e" />
        <rect x="4" y="4" width="56" height="56" rx="15" fill={`url(#${gradientId})`} />
        <path
          d="M17 40.5 32 48l15-7.5"
          fill="none"
          stroke="#fff"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="m32 13 3.7 9.6 9.6 3.7-9.6 3.7L32 39.6l-3.7-9.6-9.6-3.7 9.6-3.7L32 13Z"
          fill="#fff"
        />
      </svg>

      <span
        className={cn(
          'font-display text-[1.08rem] font-extrabold tracking-[-0.04em]',
          inverse ? 'text-white' : 'text-brand-navy',
        )}
      >
        Tutor
        <span className={inverse ? 'text-brand-lavender' : 'text-brand-violet'}>Connect</span>
      </span>
    </span>
  )
}
