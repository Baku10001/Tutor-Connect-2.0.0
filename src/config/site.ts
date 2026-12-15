import type { AppRole } from '@/types/auth'

export type NavItem = {
  label: string
  href: string
  end?: boolean
}

export const siteConfig = {
  name: 'TutorConnect',
  tagline: 'Learn without limits.',
  description:
    'A tutoring marketplace for online and in-person learning. Discover qualified tutors, compare their services, and book the way you learn best.',
  url: import.meta.env.VITE_APP_URL ?? 'http://localhost:5173',
  nav: [
    { label: 'Home', href: '/' },
    { label: 'Find Tutors', href: '/find-tutors' },
    { label: 'How It Works', href: '/how-it-works' },
    { label: 'Become a Tutor', href: '/become-a-tutor' },
    { label: 'About', href: '/about' },
  ] satisfies NavItem[],
} as const

export function workspaceHomePath(role: AppRole | null | undefined) {
  if (role === 'student') return '/student'
  if (role === 'tutor') return '/tutor'
  if (role === 'admin') return '/admin'
  return '/account'
}

export const workspaceNav: Record<AppRole, NavItem[]> = {
  student: [
    { label: 'Overview', href: '/student', end: true },
    { label: 'Find Tutors', href: '/find-tutors' },
    { label: 'My Bookings', href: '/student/bookings' },
    { label: 'Messages', href: '/messages' },
  ],
  tutor: [
    { label: 'Overview', href: '/tutor', end: true },
    { label: 'Profile & Services', href: '/tutor/profile' },
    { label: 'Bookings', href: '/tutor/bookings' },
    { label: 'Messages', href: '/messages' },
  ],
  admin: [
    { label: 'Overview', href: '/admin', end: true },
    { label: 'Verification', href: '/admin/verifications' },
    { label: 'Users', href: '/admin/users' },
    { label: 'Settings', href: '/admin/settings' },
  ],
}

export const footerNav: { title: string; links: NavItem[] }[] = [
  {
    title: 'Explore',
    links: [
      { label: 'Find Tutors', href: '/find-tutors' },
      { label: 'How It Works', href: '/how-it-works' },
      { label: 'Become a Tutor', href: '/become-a-tutor' },
      { label: 'About Us', href: '/about' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Log In', href: '/login' },
      { label: 'Sign Up', href: '/register' },
      { label: 'Student Registration', href: '/register/student' },
      { label: 'Tutor Registration', href: '/register/tutor' },
    ],
  },
  {
    title: 'Legal & Support',
    links: [
      { label: 'Contact', href: '/contact' },
      { label: 'Terms & Conditions', href: '/terms' },
      { label: 'Privacy Policy', href: '/privacy' },
    ],
  },
]
