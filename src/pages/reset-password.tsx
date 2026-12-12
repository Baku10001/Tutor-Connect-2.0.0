import { ArrowLeft, KeyRound } from 'lucide-react'
import { Link } from 'react-router-dom'

import { AuthPreviewCard } from '@/components/auth/auth-preview-card'
import { AuthPreviewShell } from '@/components/auth/auth-preview-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function ResetPasswordPage() {
  useDocumentMeta({
    title: 'Choose a New Password',
    description:
      'The TutorConnect password reset form will accept a new password through a time-limited Supabase Auth recovery session.',
  })

  return (
    <AuthPreviewShell
      eyebrow="Choose a new password"
      title={
        <>
          A fresh start,{' '}
          <span className="block text-gradient">securely.</span>
        </>
      }
      description="This page is where a recovery link lands. The form only works with a valid, time-limited recovery session — a normal login session cannot be used to change a forgotten password here."
      bullets={[
        'Recovery sessions are single-purpose and expire.',
        'Passwords must meet the published server-side rules.',
        'All existing sessions can be revoked after a reset.',
      ]}
    >
      <AuthPreviewCard
        title="Set a new password"
        description="Open a valid recovery link to use this form."
        notice="This preview does not accept passwords. The live form appears only after Supabase verifies a recovery token."
        footer={
          <div className="space-y-4">
            <Button type="button" variant="gradient" size="lg" className="w-full" disabled>
              <KeyRound aria-hidden="true" />
              Update password
            </Button>
            <p className="text-center text-xs">
              <Link to="/login" className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-brand-violet">
                <ArrowLeft className="size-3" aria-hidden="true" />
                Return to log in
              </Link>
            </p>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="new-password" className="text-xs font-semibold text-brand-ink">
              New password
            </label>
            <Input
              id="new-password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters with a number"
              disabled
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="confirm-password" className="text-xs font-semibold text-brand-ink">
              Confirm new password
            </label>
            <Input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Enter the same password again"
              disabled
            />
          </div>
        </div>
      </AuthPreviewCard>
    </AuthPreviewShell>
  )
}

export default ResetPasswordPage
