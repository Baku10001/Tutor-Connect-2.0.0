import { AuthCard } from '@/components/auth/auth-card'
import { AuthShell } from '@/components/auth/auth-shell'
import { LoginForm } from '@/components/auth/login-form'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function LoginPage() {
  useDocumentMeta({
    title: 'Log In',
    description:
      'Sign in to your TutorConnect account with email and password. Sessions are secured by Supabase Auth.',
  })

  return (
    <AuthShell
      eyebrow="Welcome back"
      title={
        <>
          Pick up where{' '}
          <span className="block text-gradient">you left off.</span>
        </>
      }
      description="Sign in to your TutorConnect account. Profile tools, bookings, messages, and dashboards unlock as each phase ships."
      bullets={[
        'Email and password login with persistent, refreshable sessions.',
        'One account area that shows your real role and the next available step.',
        'Email verification and password recovery handled by Supabase Auth.',
      ]}
    >
      <AuthCard
        title="Log in"
        description="Use the email and password for your account."
        badge="Secure sign-in"
      >
        <LoginForm />
      </AuthCard>
    </AuthShell>
  )
}

export default LoginPage
