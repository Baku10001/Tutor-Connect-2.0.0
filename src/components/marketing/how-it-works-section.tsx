import { ArrowRight, BriefcaseBusiness, GraduationCap } from 'lucide-react'
import { m, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { Reveal } from '@/components/common/motion'
import { SectionHeading } from '@/components/common/section-heading'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { studentJourney, tutorJourney, type JourneyStep } from '@/content/journeys'

function JourneySteps({ steps }: { steps: JourneyStep[] }) {
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="absolute top-6 right-[8%] left-[8%] hidden h-px bg-gradient-to-r from-transparent via-brand-lavender to-transparent lg:block"
      />

      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-3">
        {steps.map((step, index) => {
          const Icon = step.icon
          return (
            <li key={step.title} className="relative">
              <Reveal delay={index * 0.06} amount={0.1}>
                <div className="group flex h-full flex-col rounded-2xl border border-border/80 bg-white p-5 shadow-soft transition-colors hover:border-brand-lavender/80">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-brand-violet transition-colors group-hover:bg-brand-violet group-hover:text-white">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-3xl leading-none font-extrabold tracking-tight text-brand-lavender/70">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-base font-bold tracking-tight text-brand-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[0.82rem] leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export function HowItWorksSection() {
  const reduceMotion = useReducedMotion()

  return (
    <section className="relative py-20 sm:py-24 lg:py-28">
      <Container>
        <Reveal>
          <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow="How it works"
              title="From first search to first lesson."
              description="A clear path for students and a practical one for tutors. No mystery steps, no hidden workflow."
            />
            <Button asChild variant="outline">
              <Link to="/how-it-works">
                See the full journey
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </Reveal>

        <Tabs defaultValue="student" className="mt-10 sm:mt-12">
          <TabsList className="grid w-full max-w-sm grid-cols-2">
            <TabsTrigger value="student">
              <GraduationCap aria-hidden="true" />
              For students
            </TabsTrigger>
            <TabsTrigger value="tutor">
              <BriefcaseBusiness aria-hidden="true" />
              For tutors
            </TabsTrigger>
          </TabsList>

          <TabsContent value="student">
            <m.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            >
              <JourneySteps steps={studentJourney} />
            </m.div>
          </TabsContent>

          <TabsContent value="tutor">
            <m.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            >
              <JourneySteps steps={tutorJourney} />
            </m.div>
          </TabsContent>
        </Tabs>
      </Container>
    </section>
  )
}
