import { ArrowRight, GraduationCap, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'

const roles = [
  {
    title: 'I want to learn',
    subtitle: 'Student account',
    description:
      'Discover verified tutors, compare formats, request sessions, and keep your learning in one place.',
    icon: GraduationCap,
    href: '/register/student',
  },
  {
    title: 'I want to teach',
    subtitle: 'Tutor account',
    description:
      'Build a professional profile, set independent rates, and apply for verification before publishing.',
    icon: ShieldCheck,
    href: '/register/tutor',
  },
]

export function RegisterPage() {
  useDocumentMeta({
    title: 'Create an Account',
    description:
      'Choose a student or tutor account on TutorConnect. Registration is secured by Supabase Auth; tutor profiles require manual verification before publishing.',
  })

  return (
    <Container className="py-12 sm:py-20">
      <div className="mx-auto max-w-4xl">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-brand-ocean">Get started</p>
          <h1 className="mt-2 font-display text-3xl leading-tight font-bold tracking-[-0.04em] text-brand-ink sm:text-4xl">
            Join TutorConnect. Choose your path.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Student and tutor accounts share one login but lead to different onboarding. Tutor
            profiles are reviewed before they can appear in public search.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {roles.map(({ title, subtitle, description, icon: Icon, href }) => (
            <section
              key={subtitle}
              className="flex flex-col rounded-xl border border-border bg-white p-5 shadow-soft sm:p-6"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-brand-ocean">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-brand-ink">
                    {title}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-muted-foreground">{subtitle}</p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{description}</p>

              <div className="mt-auto pt-5">
                <Button asChild className="w-full">
                  <Link to={href}>
                    Continue as {href.includes('tutor') ? 'a tutor' : 'a student'}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </section>
          ))}
        </div>

        <p className="mt-6 text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-ocean hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </Container>
  )
}

export default RegisterPage
