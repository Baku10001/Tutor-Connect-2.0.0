import { ArrowUpRight, GraduationCap, ShieldCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'

const roles = [
  {
    title: 'I want to learn',
    subtitle: 'Student account',
    description:
      'Discover verified tutors, compare formats, request sessions, and keep your learning in one place.',
    icon: GraduationCap,
    href: '/register/student',
    points: [
      'Full name and email address',
      'Optional phone number',
      'Education level',
      'Email verification',
    ],
  },
  {
    title: 'I want to teach',
    subtitle: 'Tutor account',
    description:
      'Build a professional profile, set independent rates, and apply for verification before publishing.',
    icon: ShieldCheck,
    href: '/register/tutor',
    points: [
      'Full name, email, and phone',
      'Teaching summary and subjects',
      'Email verification',
      'Profile and verification review',
    ],
  },
]

export function RegisterPage() {
  useDocumentMeta({
    title: 'Create an Account',
    description:
      'Choose a student or tutor account on TutorConnect. Registration is secured by Supabase Auth; tutor profiles require manual verification before publishing.',
  })

  return (
    <Container className="flex w-full justify-center px-3 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-1.5 text-[9px] font-bold tracking-[0.22em] text-brand-violet uppercase sm:gap-2 sm:text-[10px]">
            <span className="h-px w-5 bg-brand-violet/35 sm:w-6" aria-hidden="true" />
            Get started
            <span className="h-px w-5 bg-brand-violet/35 sm:w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-1 font-display text-[1.3rem] leading-[1.02] font-extrabold tracking-[-0.05em] text-brand-ink sm:mt-2 sm:text-[clamp(1.6rem,3.2vw,2.75rem)]">
            Join TutorConnect.{' '}
            <span className="block text-gradient">Choose your path.</span>
          </h1>
          <p className="mx-auto mt-1 max-w-2xl text-[10px] leading-[1.35] text-muted-foreground sm:mt-2 sm:text-sm sm:leading-relaxed">
            Student and tutor accounts share one login but lead to different onboarding. Tutor
            profiles are reviewed before they can appear in public search.
          </p>
        </div>

        <div className="mx-auto mt-2 grid max-w-5xl gap-1.5 sm:mt-5 sm:gap-4 md:grid-cols-2 [@media(max-width:639px)_and_(max-height:660px)]:gap-1">
          {roles.map(({ title, subtitle, description, icon: Icon, href, points }) => (
            <div
              key={subtitle}
              className="relative flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-border/80 bg-white p-2.5 shadow-soft transition-transform duration-300 hover:-translate-y-1 sm:rounded-[1.5rem] sm:p-5 [@media(max-width:639px)_and_(max-height:660px)]:p-2"
            >
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-brand-violet sm:size-10 sm:rounded-xl">
                  <Icon className="size-4 sm:size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-extrabold tracking-[-0.03em] text-brand-ink sm:text-lg">
                    {title}
                  </h2>
                  <p className="mt-0.5 text-[8.5px] font-bold tracking-[0.12em] text-muted-foreground uppercase sm:text-[10px]">
                    {subtitle}
                  </p>
                </div>
              </div>

              <p className="mt-1 text-[10px] leading-[1.35] text-muted-foreground sm:mt-2.5 sm:text-xs sm:leading-relaxed">
                {description}
              </p>

              <ul className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 sm:mt-3 sm:gap-x-3 sm:gap-y-1.5">
                {points.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-1 text-[9.5px] leading-[1.35] text-brand-ink/75 sm:gap-1.5 sm:text-[11px]"
                  >
                    <span
                      className="mt-1 size-1.5 shrink-0 rounded-full bg-brand-violet"
                      aria-hidden="true"
                    />
                    {point}
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-1.5 sm:pt-4 [@media(max-width:639px)_and_(max-height:660px)]:pt-1">
                <Button
                  asChild
                  size="sm"
                  variant={href.includes('tutor') ? 'outline' : 'gradient'}
                  className="w-full"
                >
                  <Link to={href}>
                    Continue as {href.includes('tutor') ? 'a tutor' : 'a student'}
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-2 flex max-w-5xl items-start gap-2 rounded-xl border border-brand-blue/20 bg-blue-50/75 px-2 py-1.5 sm:mt-4 sm:gap-2.5 sm:rounded-2xl sm:p-3 [@media(max-width:639px)_and_(max-height:660px)]:py-1">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-brand-blue" aria-hidden="true" />
          <p className="text-[10px] leading-[1.35] text-blue-950/75 sm:text-[11px] sm:leading-relaxed">
            {isSupabaseConfigured ? (
              <>
                <strong className="font-semibold">Registration is connected to Supabase Auth.</strong>{' '}
                Tutor profiles still require manual verification before they appear in public
                search.
              </>
            ) : (
              <>
                <strong className="font-semibold">Registration is implemented but not connected.</strong>{' '}
                This build has no Supabase project configured, so account forms stay disabled until
                the backend values are added.
              </>
            )}
          </p>
        </div>

        <p className="mt-1 text-center text-[10.5px] text-muted-foreground sm:mt-3 sm:text-[11px]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-violet hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </Container>
  )
}

export default RegisterPage
