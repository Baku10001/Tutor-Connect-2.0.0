import { ArrowRight, LogIn } from 'lucide-react'
import { Link } from 'react-router-dom'

import { AuthPreviewCard } from '@/components/auth/auth-preview-card'
import { AuthPreviewShell } from '@/components/auth/auth-preview-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function LoginPage() {
  useDocumentMeta({
    title: 'Log In',
    description:
      'TutorConnect login opens with Supabase Auth in Phase 2. Email and password sessions, verification, and recovery are specified but not yet live.',
  })

  return (
    <AuthPreviewShell
      eyebrow="Welcome back"
      title={
        <>
          Pick up where{' '}
          <span className="block text-gradient">you left off.</span>
        </>
      }
      description="Sign in to manage bookings, messages, materials, and your tutoring profile. Authentication arrives with the Phase 2 backend foundation."
      bullets={[
        'Email and password login with persistent sessions.',
        'Role-aware redirects for students, tutors, and administrators.',
        'Password recovery and email verification handled by Supabase Auth.',
      ]}
    >
      <AuthPreviewCard
        title="Log in"
        description="Account access is not live yet."
        footer={
          <div className="space-y-4">
            <Button type="button" variant="gradient" size="lg" className="w-full" disabled>
              <LogIn aria-hidden="true" />
              Log in
            </Button>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <Link
                to="/forgot-password"
                className="font-semibold text-brand-violet hover:underline"
              >
                Forgot your password?
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1 font-semibold text-brand-ink hover:text-brand-violet"
              >
                Create an account
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="login-email" className="text-xs font-semibold text-brand-ink">
              Email address
            </label>
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              disabled
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="login-password" className="text-xs font-semibold text-brand-ink">
              Password
            </label>
            <Input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              disabled
            />
          </div>
        </div>
      </AuthPreviewCard>
    </AuthPreviewShell>
  )
}

export default LoginPage
