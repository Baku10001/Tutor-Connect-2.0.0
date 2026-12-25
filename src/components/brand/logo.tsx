import { cn } from '@/lib/utils'

type LogoProps = {
  className?: string
  tone?: 'default' | 'inverse'
}

export function Logo({ className, tone = 'default' }: LogoProps) {
  const inverse = tone === 'inverse'

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <img
        src="/NewLogo.png"
        alt=""
        aria-hidden="true"
        width={505}
        height={480}
        className="h-12 w-auto shrink-0"
      />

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
