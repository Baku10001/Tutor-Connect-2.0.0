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
      'Complete your tutor profile and verification review',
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
    <Container>
      <div className="mx-auto max-w-3xl text-center">
        <div className="inline-flex items-center gap-2.5 text-[11px] font-bold tracking-[0.22em] text-brand-violet uppercase">
          <span className="h-px w-7 bg-brand-violet/35" aria-hidden="true" />
          Get started
          <span className="h-px w-7 bg-brand-violet/35" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-[clamp(2.6rem,5.4vw,4.8rem)] leading-[0.96] font-extrabold tracking-[-0.05em] text-brand-ink">
          Join TutorConnect.{' '}
          <span className="block text-gradient">Choose your path.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Student and tutor accounts share one login but lead to different onboarding. Tutor
          profiles are reviewed before they can appear in public search.
        </p>
      </div>

      <div className="mx-auto mt-10 grid max-w-5xl gap-5 md:grid-cols-2">
        {roles.map(({ title, subtitle, description, icon: Icon, href, points }) => (
          <div
            key={subtitle}
            className="relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-border/80 bg-white p-7 shadow-soft transition-transform duration-300 hover:-translate-y-1 sm:p-8"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-brand-violet">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <span className="rounded-full border border-border bg-brand-paper px-3 py-1 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
                {subtitle}
              </span>
            </div>

            <h2 className="mt-6 font-display text-2xl font-extrabold tracking-[-0.03em] text-brand-ink">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>

            <ul className="mt-6 space-y-2.5">
              {points.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-xs text-brand-ink/75">
                  <span
                    className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-violet"
                    aria-hidden="true"
                  />
                  {point}
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-8">
              <Button asChild variant={href.includes('tutor') ? 'outline' : 'gradient'} className="w-full">
                <Link to={href}>
                  Continue as {href.includes('tutor') ? 'a tutor' : 'a student'}
                  <ArrowUpRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3 rounded-2xl border border-brand-blue/20 bg-blue-50/75 p-4 sm:p-5">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-blue" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-blue-950/75">
          {isSupabaseConfigured ? (
            <>
              <strong className="font-semibold">Registration is connected to Supabase Auth.</strong>{' '}
              Student and tutor accounts are created through Supabase Auth. Tutor profiles still
              require manual verification before they can appear in public search.
            </>
          ) : (
            <>
              <strong className="font-semibold">Registration is implemented but not connected.</strong>{' '}
              This build has no Supabase project configured, so account forms stay disabled until
              the backend values are added. No credentials are accepted or stored here.
            </>
          )}
        </p>
      </div>

      <p className="mt-8 text-center text-xs text-muted-foreground">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-violet hover:underline">
          Log in
        </Link>
      </p>
    </Container>
  )
}

export default RegisterPage
