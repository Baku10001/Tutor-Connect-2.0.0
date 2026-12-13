import { AuthShell } from '@/components/auth/auth-shell'
import { VerifyEmailPanel } from '@/components/auth/verify-email-panel'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function VerifyEmailPage() {
  useDocumentMeta({
    title: 'Verify Your Email',
    description:
      'Confirm your TutorConnect email address through a time-limited Supabase Auth link before protected account features unlock.',
    noIndex: true,
  })

  return (
    <AuthShell
      eyebrow="Email verification"
      title={
        <>
          One click to{' '}
          <span className="block text-gradient">confirm it’s you.</span>
        </>
      }
      description="Every new account confirms its email address before protected account features unlock. Verification links expire, and unverified accounts cannot publish a tutor profile."
      bullets={[
        'Verification is required before protected account features.',
        'Links are time-limited and tied to the account address.',
        'Tutor applications need a verified email before review.',
      ]}
    >
      <VerifyEmailPanel />
    </AuthShell>
  )
}

export default VerifyEmailPage
