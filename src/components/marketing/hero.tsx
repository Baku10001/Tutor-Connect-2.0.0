import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Code2,
  FlaskConical,
  Globe2,
  GraduationCap,
  Languages,
  MapPin,
  MessagesSquare,
  ShieldCheck,
  Sigma,
  Sparkles,
} from 'lucide-react'
import { m, useReducedMotion, type Variants } from 'motion/react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { FloatingCard } from '@/components/common/motion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number]

const heroVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.09,
      delayChildren: 0.04,
    },
  },
}

const heroItem: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.68, ease: EASE },
  },
}

const proofPoints = [
  {
    icon: ShieldCheck,
    title: 'Verified profiles',
    description: 'Qualifications reviewed before publishing',
  },
  {
    icon: Globe2,
    title: 'Online + in person',
    description: 'Choose the format that fits your life',
  },
  {
    icon: CalendarClock,
    title: 'Flexible scheduling',
    description: 'Request times around your week',
  },
  {
    icon: MessagesSquare,
    title: 'Direct messaging',
    description: 'Align on goals before you book',
  },
]

const subjectTiles = [
  { label: 'Math', icon: Sigma },
  { label: 'English', icon: Languages },
  { label: 'Science', icon: FlaskConical },
  { label: 'Code', icon: Code2 },
]

function HeroVisual() {
  const reduceMotion = useReducedMotion()

  return (
    <m.div
      initial={reduceMotion ? false : { opacity: 0, y: 26, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.85, delay: 0.25, ease: EASE }}
      className="relative mx-auto w-full max-w-[34rem]"
    >
      <div
        role="img"
        aria-label="A floating learning-plan card surrounded by subject icons, showing online and in-person tutoring options."
        className="relative aspect-[1/1.08] min-h-[25rem] overflow-hidden rounded-[2.75rem] border border-white/10 bg-brand-navy shadow-[0_40px_100px_-32px_rgba(46,16,101,0.65)]"
      >
        <div aria-hidden="true" className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_24%_14%,rgba(124,58,237,0.55),transparent_42%),radial-gradient(circle_at_82%_78%,rgba(6,182,212,0.32),transparent_42%)]" />
          <div className="absolute inset-0 bg-grid-dark opacity-50" />
          <div className="absolute top-1/2 left-1/2 size-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
          <div className="absolute top-1/2 left-1/2 size-[61%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/12" />
        </div>

        <div
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 size-[42%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_32%_26%,#c4b5fd_0%,#7c3aed_38%,#3b0764_72%,#120b2e_100%)] shadow-[0_0_90px_rgba(124,58,237,0.6)]"
        />
        <GraduationCap
          aria-hidden="true"
          strokeWidth={1.1}
          className="absolute top-1/2 left-1/2 size-[18%] -translate-x-1/2 -translate-y-1/2 text-white/80"
        />

        <m.div
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 size-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full"
          animate={reduceMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 52, repeat: Number.POSITIVE_INFINITY, ease: 'linear' }}
        >
          <span className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full bg-brand-cyan shadow-[0_0_18px_#06b6d4]" />
        </m.div>

        <FloatingCard
          delay={0.2}
          duration={8.5}
          distance={9}
          className="absolute top-[16%] left-[7%] z-10 w-[70%] -rotate-[4deg]"
        >
          <div className="rounded-[1.75rem] border border-white/80 bg-white p-4 text-brand-ink shadow-2xl sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex size-9 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-glow">
                <Sparkles className="size-4" aria-hidden="true" />
              </span>
              <span className="rounded-full bg-secondary px-2.5 py-1 text-[9px] font-bold tracking-wide text-secondary-foreground uppercase">
                Built around you
              </span>
            </div>

            <p className="mt-4 font-display text-[1.3rem] leading-none font-extrabold tracking-[-0.04em] sm:text-2xl">
              Find your fit.
            </p>
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground sm:text-xs">
              Subject, level, format. One clear path to the right tutor.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-1.5">
              {subjectTiles.map(({ label, icon: Icon }) => (
                <span
                  key={label}
                  className="flex items-center gap-1.5 rounded-lg bg-brand-paper px-2 py-1.5 text-[9px] font-semibold text-brand-ink sm:text-[10px]"
                >
                  <Icon className="size-3 text-brand-violet" aria-hidden="true" />
                  {label}
                </span>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between rounded-xl border border-border/70 bg-white px-2.5 py-2 text-[9px] font-semibold sm:text-[10px]">
              <span className="flex items-center gap-1.5">
                <Globe2 className="size-3 text-brand-blue" aria-hidden="true" />
                Online
              </span>
              <span className="h-3 w-px bg-border" />
              <span className="flex items-center gap-1.5">
                <MapPin className="size-3 text-brand-violet" aria-hidden="true" />
                In person
              </span>
            </div>
          </div>
        </FloatingCard>

        <FloatingCard
          delay={0.9}
          duration={7.5}
          distance={7}
          className="absolute top-[4%] right-[2%] z-20 w-[46%]"
        >
          <div className="rounded-2xl border border-white/70 bg-white/95 p-3 shadow-lift backdrop-blur">
            <div className="flex items-start gap-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-green-50 text-success">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] leading-tight font-bold text-brand-ink">Verified tutors</p>
                <p className="mt-0.5 text-[8px] leading-snug text-muted-foreground">
                  Qualifications reviewed
                </p>
              </div>
            </div>
          </div>
        </FloatingCard>

        <FloatingCard
          delay={1.6}
          duration={8}
          distance={8}
          className="absolute bottom-[6%] left-[4%] z-20 w-[54%]"
        >
          <div className="rounded-2xl border border-white/70 bg-white/95 p-3 shadow-lift backdrop-blur">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <CalendarClock className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] leading-tight font-bold text-brand-ink">Flexible times</p>
                <p className="mt-0.5 text-[8px] leading-snug text-muted-foreground">
                  Book around your week
                </p>
              </div>
            </div>
          </div>
        </FloatingCard>

        <FloatingCard
          delay={0.5}
          duration={9}
          distance={6}
          className="absolute top-[40%] left-[1.5%] z-20"
        >
          <span className="flex size-11 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-brand-lavender shadow-lg backdrop-blur-md">
            <Sigma className="size-5" aria-hidden="true" />
          </span>
        </FloatingCard>

        <FloatingCard
          delay={1.1}
          duration={7.8}
          distance={7}
          className="absolute top-[46%] right-[1%] z-20"
        >
          <span className="flex size-12 items-center justify-center rounded-2xl border border-white/60 bg-white/95 text-brand-blue shadow-lg">
            <Languages className="size-5" aria-hidden="true" />
          </span>
        </FloatingCard>

        <FloatingCard
          delay={1.9}
          duration={8.4}
          distance={6}
          className="absolute right-[5%] bottom-[18%] z-20"
        >
          <span className="flex size-11 items-center justify-center rounded-2xl border border-white/15 bg-brand-navy-soft/90 text-brand-cyan shadow-lg backdrop-blur">
            <Code2 className="size-5" aria-hidden="true" />
          </span>
        </FloatingCard>
      </div>
    </m.div>
  )
}

function TrustStrip() {
  return (
    <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-6 border-t border-brand-purple/10 pt-7 sm:mt-16 sm:grid-cols-4">
      {proofPoints.map(({ icon: Icon, title, description }) => (
        <div key={title} className="flex items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/80 bg-white/80 text-brand-violet shadow-sm">
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[0.82rem] leading-tight font-bold text-brand-ink">{title}</p>
            <p className="mt-1 text-[0.7rem] leading-snug text-muted-foreground">{description}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export function Hero() {
  const reduceMotion = useReducedMotion()

  return (
    <section className="relative isolate overflow-hidden pt-10 pb-16 sm:pt-14 lg:pt-18 lg:pb-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-brand-gradient-soft" />
        <div className="absolute top-[4%] left-[4%] size-[28rem] rounded-full bg-brand-violet/14 blur-3xl animate-blob" />
        <div className="absolute top-[12%] right-[2%] size-[32rem] rounded-full bg-brand-cyan/12 blur-3xl animate-blob [animation-delay:-8s]" />
        <div className="absolute inset-0 bg-grid-fine opacity-65 mask-fade-b" />
      </div>

      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-8 xl:gap-14">
          <m.div
            variants={heroVariants}
            initial={reduceMotion ? false : 'hidden'}
            animate="show"
          >
            <m.div variants={heroItem}>
              <Badge variant="outline" className="gap-2 border-white/90 bg-white/70 py-1.5 pr-4 pl-2">
                <span className="flex size-5 items-center justify-center rounded-full bg-brand-gradient text-white">
                  <Sparkles className="size-3" aria-hidden="true" />
                </span>
                A new way to learn
              </Badge>
            </m.div>

            <m.h1
              variants={heroItem}
              aria-label="Learn without limits."
              className="mt-6 font-display text-[clamp(3.15rem,7.4vw,6.9rem)] leading-[0.86] font-extrabold tracking-[-0.06em] text-brand-ink uppercase"
            >
              <span className="block">Learn</span>
              <span className="block text-transparent [-webkit-text-stroke:1.5px_#211b33] sm:[-webkit-text-stroke:2px_#211b33]">
                Without
              </span>
              <span className="block text-gradient">Limits.</span>
            </m.h1>

            <m.p
              variants={heroItem}
              className="mt-7 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Connect with experienced tutors, discover new opportunities, and learn your way.
              Whether online or face-to-face, the right tutor is closer than you think.
            </m.p>

            <m.div variants={heroItem} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="gradient" size="lg">
                <Link to="/find-tutors">
                  Find Your Tutor
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/become-a-tutor">
                  Become a Tutor
                  <ArrowUpRight aria-hidden="true" />
                </Link>
              </Button>
            </m.div>

            <m.div
              variants={heroItem}
              className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground"
            >
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                Free to explore
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-brand-violet" aria-hidden="true" />
                Verification-first
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-brand-cyan" aria-hidden="true" />
                Online or in person
              </span>
            </m.div>
          </m.div>

          <HeroVisual />
        </div>

        <TrustStrip />
      </Container>
    </section>
  )
}
