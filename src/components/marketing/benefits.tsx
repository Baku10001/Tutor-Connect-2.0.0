import {
  CalendarClock,
  Check,
  Globe2,
  Layers3,
  MapPin,
  MessagesSquare,
  MonitorSmartphone,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'

import { Container } from '@/components/common/container'
import { Reveal } from '@/components/common/motion'
import { SectionHeading } from '@/components/common/section-heading'
import { cn } from '@/lib/utils'

type Benefit = {
  title: string
  description: string
  icon: LucideIcon
  tone: 'dark' | 'light' | 'lavender'
  className?: string
  visual?: ReactNode
}

const benefits: Benefit[] = [
  {
    title: 'Flexible learning',
    description:
      'Online or face-to-face. Weekday evenings or weekend mornings. Build a learning rhythm that fits your life instead of forcing your life around a timetable.',
    icon: MonitorSmartphone,
    tone: 'dark',
    className: 'lg:col-span-2',
    visual: (
      <div className="mt-6 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-2 text-xs font-semibold text-white/80">
          <Globe2 className="size-3.5 text-brand-cyan" aria-hidden="true" />
          Online
        </span>
        <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/15 bg-cyan-400/10 px-3 py-2 text-xs font-semibold text-cyan-100">
          <MapPin className="size-3.5" aria-hidden="true" />
          In person
        </span>
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white/55">
          Switch whenever you need
        </span>
      </div>
    ),
  },
  {
    title: 'Qualified tutors',
    description:
      'Profiles are reviewed before publishing. Qualifications, subjects, and certificates are checked by an administrator.',
    icon: ShieldCheck,
    tone: 'light',
  },
  {
    title: 'Multiple teaching methods',
    description:
      'Tutors choose online only, in-person only, or both — with independent rates and availability for each mode.',
    icon: Layers3,
    tone: 'light',
    visual: (
      <div className="mt-6 space-y-2">
        <div className="flex items-center gap-2 rounded-lg bg-brand-paper px-3 py-2 text-xs font-medium text-brand-ink/80">
          <Globe2 className="size-3.5 text-brand-blue" aria-hidden="true" />
          Live online sessions
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-brand-paper px-3 py-2 text-xs font-medium text-brand-ink/80">
          <MapPin className="size-3.5 text-brand-violet" aria-hidden="true" />
          Face-to-face sessions
        </div>
      </div>
    ),
  },
  {
    title: 'Convenient scheduling',
    description:
      'Browse availability, request a time, and keep your bookings in one place. The database prevents overlapping sessions.',
    icon: CalendarClock,
    tone: 'light',
    visual: (
      <div className="mt-6 grid grid-cols-5 gap-1.5" aria-hidden="true">
        {['M', 'T', 'W', 'T', 'F'].map((day, index) => (
          <div key={`${day}-${index}`} className="text-center">
            <p className="text-[9px] font-semibold text-muted-foreground">{day}</p>
            <div
              className={cn(
                'mt-1.5 h-8 rounded-md',
                index === 1 || index === 3 ? 'bg-brand-violet/80' : 'bg-secondary',
              )}
            />
          </div>
        ))}
      </div>
    ),
  },
  {
    title: 'Direct communication',
    description:
      'Message before you book, agree on goals, and keep session details together instead of scattered across apps.',
    icon: MessagesSquare,
    tone: 'light',
    visual: (
      <div className="mt-6 space-y-2" aria-hidden="true">
        <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand-violet px-3 py-2 text-[11px] text-white">
          What should we focus on first?
        </div>
        <div className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-brand-paper px-3 py-2 text-[11px] text-brand-ink/75">
          Let&apos;s start with exam technique.
        </div>
      </div>
    ),
  },
  {
    title: 'Personalized learning',
    description:
      'Tutors can share materials, set assignments, and record progress so each student gets a path built around their goals — not a generic syllabus.',
    icon: Sparkles,
    tone: 'lavender',
    className: 'lg:col-span-3',
    visual: (
      <div className="mt-6 flex flex-wrap gap-2">
        {['Goals', 'Pace', 'Progress', 'Materials'].map((label) => (
          <span
            key={label}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-violet/15 bg-white/75 px-3 py-1.5 text-xs font-semibold text-brand-ink/75"
          >
            <Check className="size-3 text-brand-violet" aria-hidden="true" />
            {label}
          </span>
        ))}
      </div>
    ),
  },
]

export function Benefits() {
  return (
    <section className="relative py-20 sm:py-24 lg:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-1/3 -left-40 size-[28rem] rounded-full bg-brand-lavender/15 blur-3xl" />
      </div>

      <Container className="relative">
        <Reveal>
          <SectionHeading
            eyebrow="Why TutorConnect"
            title="Built for the way people actually learn."
            description="Every benefit below maps to a real product capability: verification, independent teaching modes, conflict-safe scheduling, messaging, and learning support."
          />
        </Reveal>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3">
          {benefits.map((benefit, index) => {
            const Icon = benefit.icon
            const dark = benefit.tone === 'dark'
            const lavender = benefit.tone === 'lavender'

            return (
              <Reveal
                key={benefit.title}
                delay={index * 0.045}
                className={cn('h-full', benefit.className)}
              >
                <div
                  className={cn(
                    'relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border p-6 shadow-soft transition-transform duration-300 hover:-translate-y-1 sm:p-7',
                    dark && 'border-white/10 bg-brand-navy text-white',
                    lavender && 'border-brand-violet/15 bg-brand-lavender-soft text-brand-ink',
                    !dark && !lavender && 'border-border/80 bg-white text-brand-ink',
                  )}
                >
                  {dark || lavender ? (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-20 -right-16 size-52 rounded-full bg-brand-violet/20 blur-3xl"
                    />
                  ) : null}

                  <div className="relative flex items-start justify-between gap-4">
                    <span
                      className={cn(
                        'flex size-11 items-center justify-center rounded-xl',
                        dark && 'border border-white/10 bg-white/10 text-brand-lavender',
                        lavender && 'bg-white/75 text-brand-violet shadow-sm',
                        !dark && !lavender && 'bg-secondary text-brand-violet',
                      )}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span
                      className={cn(
                        'font-display text-2xl font-extrabold tracking-tight',
                        dark ? 'text-white/15' : 'text-brand-lavender/55',
                      )}
                      aria-hidden="true"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <h3
                    className={cn(
                      'relative mt-5 font-display text-lg font-bold tracking-tight',
                      dark ? 'text-white' : 'text-brand-ink',
                    )}
                  >
                    {benefit.title}
                  </h3>
                  <p
                    className={cn(
                      'relative mt-2 max-w-xl text-sm leading-relaxed',
                      dark ? 'text-white/60' : 'text-muted-foreground',
                    )}
                  >
                    {benefit.description}
                  </p>

                  {benefit.visual ? <div className="relative mt-auto">{benefit.visual}</div> : null}
                </div>
              </Reveal>
            )
          })}
        </div>
      </Container>
    </section>
  )
}
