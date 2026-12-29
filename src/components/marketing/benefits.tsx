import {
  CalendarClock,
  Globe2,
  Layers3,
  MapPin,
  MessagesSquare,
  MonitorSmartphone,
  ShieldCheck,
} from 'lucide-react'

import { Container } from '@/components/common/container'
import { SectionHeading } from '@/components/common/section-heading'

const benefits = [
  {
    title: 'Flexible learning',
    description:
      'Online or face-to-face. Weekday evenings or weekend mornings. Build a learning rhythm that fits your life instead of forcing your life around a timetable.',
    icon: MonitorSmartphone,
  },
  {
    title: 'Qualified tutors',
    description:
      'Profiles are reviewed before publishing. Qualifications, subjects, and certificates are checked by an administrator.',
    icon: ShieldCheck,
  },
  {
    title: 'Multiple teaching methods',
    description:
      'Tutors choose online only, in-person only, or both, with independent rates and availability for each mode.',
    icon: Layers3,
  },
  {
    title: 'Convenient scheduling',
    description:
      'Browse availability, request a time, and keep your bookings in one place. The database prevents overlapping sessions.',
    icon: CalendarClock,
  },
  {
    title: 'Direct communication',
    description:
      'Message before you book, agree on goals, and keep session details together instead of scattered across apps.',
    icon: MessagesSquare,
  },
  {
    title: 'Personalized learning',
    description:
      'Tutors can share materials, set assignments, and record progress so each student gets a path built around their goals, not a generic syllabus.',
    icon: Globe2,
  },
]

export function Benefits() {
  return (
    <section className="py-16 sm:py-20 lg:py-24">
      <Container>
        <SectionHeading
          eyebrow="Why TutorConnect"
          title="Built for the way people actually learn."
          description="Every benefit below maps to a real product capability: verification, independent teaching modes, conflict-safe scheduling, messaging, and learning support."
        />

        <ul className="mt-10 grid border-t border-border sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map(({ title, description, icon: Icon }) => (
            <li key={title} className="border-b border-border py-6 sm:pr-8">
              <div className="flex items-center gap-2.5">
                <Icon className="size-4 text-brand-ocean" aria-hidden="true" />
                <h3 className="font-display text-lg font-semibold tracking-tight text-brand-ink">
                  {title}
                </h3>
              </div>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </li>
          ))}
        </ul>

        <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
          <MapPin className="mt-0.5 size-4 shrink-0 text-brand-aqua" aria-hidden="true" />
          In-person coverage depends on tutors in your area. Exact addresses are never shown
          publicly.
        </p>
      </Container>
    </section>
  )
}
