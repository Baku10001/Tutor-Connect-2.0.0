import {
  BadgeDollarSign,
  CalendarCheck2,
  CalendarClock,
  GraduationCap,
  Inbox,
  LineChart,
  MonitorSmartphone,
  Scale,
  Search,
  UserRoundPlus,
  type LucideIcon,
} from 'lucide-react'

export type JourneyStep = {
  title: string
  description: string
  icon: LucideIcon
}

export const studentJourney: JourneyStep[] = [
  {
    title: 'Discover tutors',
    description:
      'Search by name or subject and narrow the directory by level, mode, price, and availability.',
    icon: Search,
  },
  {
    title: 'Compare profiles',
    description:
      'Review qualifications, teaching style, service areas, independent rates, and genuine reviews.',
    icon: Scale,
  },
  {
    title: 'Choose your format',
    description:
      'Book a live online session or arrange face-to-face learning in a service area that works for you.',
    icon: MonitorSmartphone,
  },
  {
    title: 'Book a session',
    description:
      'Send a request with your preferred time. Your tutor accepts, declines, or proposes a reschedule.',
    icon: CalendarCheck2,
  },
  {
    title: 'Start learning',
    description:
      'Meet online or in person, share materials, message your tutor, and track progress over time.',
    icon: GraduationCap,
  },
]

export const tutorJourney: JourneyStep[] = [
  {
    title: 'Create your profile',
    description:
      'Add your photo, biography, qualifications, certificates, subjects, and teaching approach.',
    icon: UserRoundPlus,
  },
  {
    title: 'Set your services',
    description:
      'Choose online, in-person, or both, then set independent rates, durations, and travel options.',
    icon: BadgeDollarSign,
  },
  {
    title: 'Manage availability',
    description:
      'Publish recurring weekly slots in your timezone and block time when you are unavailable.',
    icon: CalendarClock,
  },
  {
    title: 'Accept bookings',
    description:
      'Review incoming requests, accept the ones that fit, and keep your schedule conflict-free.',
    icon: Inbox,
  },
  {
    title: 'Teach and track progress',
    description:
      'Run sessions, share materials, assign work, and record progress for each student.',
    icon: LineChart,
  },
]
