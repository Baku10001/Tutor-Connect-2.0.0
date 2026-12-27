import { AuthCard } from '@/components/auth/auth-card'
import { AuthShell } from '@/components/auth/auth-shell'
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function ForgotPasswordPage() {
  useDocumentMeta({
    title: 'Reset Your Password',
    description:
      'Request a time-limited TutorConnect password recovery link through Supabase Auth. No password is ever shown or emailed back.',
  })

  return (
    <AuthShell
      eyebrow="Password recovery"
      title={
        <>
          Locked out?{' '}
          <span className="block text-gradient">Recovery starts here.</span>
        </>
      }
      description="Enter your email and we'll send you a reset link."
    >
      <AuthCard
        title="Reset your password"
        description="Enter the email address linked to your account."
        badge={null}
      >
        <ForgotPasswordForm />
      </AuthCard>
    </AuthShell>
  )
}

export default ForgotPasswordPage
