import { AuthShell } from '@/components/auth/auth-shell'
import { ResetPasswordPanel } from '@/components/auth/reset-password-panel'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function ResetPasswordPage() {
  useDocumentMeta({
    title: 'Choose a New Password',
    description:
      'Set a new TutorConnect password through a time-limited Supabase Auth recovery session.',
    noIndex: true,
  })

  return (
    <AuthShell
      eyebrow="Choose a new password"
      title={
        <>
          A fresh start,{' '}
          <span className="block text-gradient">securely.</span>
        </>
      }
      description="This page only accepts a valid, time-limited recovery session. A normal login session cannot be used here to change a forgotten password."
      bullets={[
        'Recovery sessions are single-purpose and expire.',
        'Passwords are checked in the browser and by the Supabase Auth policy.',
        'The recovery session is closed after the new password is active.',
      ]}
    >
      <ResetPasswordPanel />
    </AuthShell>
  )
}

export default ResetPasswordPage
