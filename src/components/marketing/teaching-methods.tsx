import {
  ArrowUpRight,
  FolderOpen,
  Globe2,
  GraduationCap,
  MapPin,
  MessageCircle,
  PenLine,
  Video,
} from 'lucide-react'
import { m, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { Reveal } from '@/components/common/motion'
import { SectionHeading } from '@/components/common/section-heading'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const onlineFeatures = ['Live video sessions', 'Shared learning materials', 'Learn from anywhere']
const inPersonFeatures = [
  'Face-to-face sessions',
  'Tutor visits or student visits',
  'Service-area discovery',
]

function OnlineVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative h-48 overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-3"
    >
      <div className="flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-red-400/80" />
        <span className="size-2 rounded-full bg-amber-300/80" />
        <span className="size-2 rounded-full bg-green-400/80" />
        <span className="ml-1.5 text-[9px] font-medium text-white/55">
          tutorconnect / live session
        </span>
      </div>

      <div className="mt-3 grid h-[calc(100%-1.5rem)] grid-cols-[1.35fr_0.65fr] gap-2">
        <div className="relative overflow-hidden rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="absolute inset-0 bg-grid-dark opacity-40" />
          <div className="relative flex h-full flex-col justify-between">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-cyan-300/20 bg-cyan-400/15 px-2 py-1 text-[9px] font-semibold text-cyan-100">
              <Video className="size-3" />
              Live online
            </span>
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/10 text-brand-lavender">
                <GraduationCap className="size-4" />
              </span>
              <div className="space-y-1.5">
                <span className="block h-1.5 w-16 rounded-full bg-white/25" />
                <span className="block h-1.5 w-10 rounded-full bg-white/15" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {[
            { label: 'Whiteboard', icon: PenLine },
            { label: 'Chat', icon: MessageCircle },
            { label: 'Materials', icon: FolderOpen },
          ].map(({ label, icon: Icon }, index) => (
            <div
              key={label}
              className={cn(
                'flex flex-1 items-center gap-1.5 rounded-lg border p-2 text-[9px] font-medium',
                index === 2
                  ? 'border-cyan-300/20 bg-cyan-400/10 text-cyan-100'
                  : 'border-white/10 bg-white/5 text-white/60',
              )}
            >
              <Icon className="size-3" />
              {label}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function InPersonVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative h-48 overflow-hidden rounded-2xl border border-border/80 bg-brand-gradient-soft p-3"
    >
      <div className="absolute inset-0 bg-grid-fine opacity-80" />
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 400 190"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M62 65C108 36 156 44 194 86c34 38 91 48 140 24"
          stroke="#7c3aed"
          strokeOpacity=".35"
          strokeWidth="2"
          strokeDasharray="4 7"
          strokeLinecap="round"
        />
      </svg>

      <span className="absolute top-[28%] left-[13%] size-2.5 rounded-full bg-brand-violet ring-4 ring-brand-violet/15" />
      <span className="absolute right-[16%] bottom-[24%] size-2.5 rounded-full bg-brand-cyan ring-4 ring-brand-cyan/15" />

      <div className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-xl border border-white bg-white/95 p-2.5 shadow-soft">
        <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-brand-violet">
          <MapPin className="size-4" />
        </span>
        <div>
          <p className="text-[10px] leading-tight font-bold text-brand-ink">Local learning</p>
          <p className="mt-0.5 text-[8px] leading-snug text-muted-foreground">
            Service areas, not private addresses
          </p>
        </div>
      </div>

      <span className="absolute bottom-[8%] left-[6%] rounded-lg border border-white bg-white/85 px-2 py-1.5 text-[9px] font-semibold text-brand-ink shadow-sm">
        Tutor visits
      </span>
      <span className="absolute top-[8%] right-[6%] rounded-lg border border-white bg-white/85 px-2 py-1.5 text-[9px] font-semibold text-brand-ink shadow-sm">
        Student visits
      </span>
    </div>
  )
}

export function TeachingMethods() {
  const reduceMotion = useReducedMotion()

  return (
    <section className="relative border-y border-brand-purple/8 bg-brand-lavender-soft/65 py-20 sm:py-24 lg:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-10 -right-32 size-[26rem] rounded-full bg-brand-cyan/8 blur-3xl" />
        <div className="absolute -bottom-40 -left-24 size-[30rem] rounded-full bg-brand-violet/8 blur-3xl" />
      </div>

      <Container className="relative">
        <Reveal>
          <SectionHeading
            eyebrow="Two ways to learn"
            title="One platform. Every way to learn."
            description="Online and face-to-face tutoring are independent services, not an afterthought. Choose the format that fits your schedule, your subject, and the way you focus best."
          />
        </Reveal>

        <div className="mt-10 grid gap-5 lg:mt-14 lg:grid-cols-2 lg:gap-7">
          <Reveal delay={0.05}>
            <m.article
              whileHover={reduceMotion ? undefined : { y: -5 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-brand-navy p-5 text-white shadow-lift sm:p-7 lg:p-8"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-brand-violet/30 blur-3xl"
              />
              <div className="relative">
                <Badge variant="inverse">
                  <Globe2 aria-hidden="true" />
                  Online learning
                </Badge>
                <h3 className="mt-5 font-display text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">
                  Learn from anywhere.
                </h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-white/65 sm:text-base">
                  Meet your tutor through live online sessions, share materials in one place, and
                  keep learning when distance is not on your side.
                </p>
              </div>

              <div className="relative mt-6">
                <OnlineVisual />
              </div>

              <ul className="relative mt-6 space-y-2.5">
                {onlineFeatures.map((feature) => (
                  <li key={feature} className="flex items-center gap-2.5 text-sm text-white/75">
                    <span className="flex size-5 items-center justify-center rounded-full bg-cyan-400/15 text-cyan-200">
                      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>

              <div className="relative mt-auto pt-7">
                <Button
                  asChild
                  variant="outline"
                  className="border-white/15 bg-white/10 text-white backdrop-blur-sm hover:border-white/30 hover:bg-white/15 hover:text-white"
                >
                  <Link to="/find-tutors?mode=online">
                    Explore online tutors
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </m.article>
          </Reveal>

          <Reveal delay={0.12}>
            <m.article
              whileHover={reduceMotion ? undefined : { y: -5 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7 lg:p-8"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-20 size-56 rounded-full bg-brand-lavender/30 blur-3xl"
              />
              <div className="relative">
                <Badge variant="secondary">
                  <MapPin aria-hidden="true" />
                  Personal learning
                </Badge>
                <h3 className="mt-5 font-display text-2xl font-extrabold tracking-[-0.035em] text-brand-ink sm:text-3xl">
                  Learn face to face.
                </h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Find tutors who teach in your area, agree on a comfortable location, and bring
                  the focus of an in-person session to your learning.
                </p>
              </div>

              <div className="relative mt-6">
                <InPersonVisual />
              </div>

              <ul className="relative mt-6 space-y-2.5">
                {inPersonFeatures.map((feature) => (
                  <li key={feature} className="flex items-center gap-2.5 text-sm text-brand-ink/75">
                    <span className="flex size-5 items-center justify-center rounded-full bg-secondary text-brand-violet">
                      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>

              <div className="relative mt-auto pt-7">
                <Button asChild variant="default">
                  <Link to="/find-tutors?mode=in-person">
                    Explore in-person tutors
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </m.article>
          </Reveal>
        </div>
      </Container>
    </section>
  )
}
