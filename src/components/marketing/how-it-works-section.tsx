import { ArrowRight, BriefcaseBusiness, GraduationCap } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { SectionHeading } from '@/components/common/section-heading'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { studentJourney, tutorJourney, type JourneyStep } from '@/content/journeys'

function JourneySteps({ steps }: { steps: JourneyStep[] }) {
  return (
    <ol className="grid gap-x-8 gap-y-6 border-t border-border pt-6 sm:grid-cols-2 lg:grid-cols-5">
      {steps.map((step, index) => {
        const Icon = step.icon
        return (
          <li key={step.title} className="border-b border-border pb-5 lg:border-b-0 lg:pb-0">
            <div className="flex items-center gap-2.5">
              <Icon className="size-4 text-brand-ocean" aria-hidden="true" />
              <span className="text-xs font-semibold text-muted-foreground">
                Step {index + 1}
              </span>
            </div>
            <h3 className="mt-3 font-display text-base font-semibold tracking-tight text-brand-ink">
              {step.title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {step.description}
            </p>
          </li>
        )
      })}
    </ol>
  )
}

export function HowItWorksSection() {
  return (
    <section className="border-y border-border/80 bg-white py-16 sm:py-20 lg:py-24">
      <Container>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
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

        <Tabs defaultValue="student" className="mt-9 sm:mt-10">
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
            <JourneySteps steps={studentJourney} />
          </TabsContent>
          <TabsContent value="tutor">
            <JourneySteps steps={tutorJourney} />
          </TabsContent>
        </Tabs>
      </Container>
    </section>
  )
}
