import { MailCheck, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

import { AuthPreviewCard } from '@/components/auth/auth-preview-card'
import { AuthPreviewShell } from '@/components/auth/auth-preview-shell'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function VerifyEmailPage() {
  useDocumentMeta({
    title: 'Verify Your Email',
    description:
      'TutorConnect email verification will confirm your address through a time-limited Supabase Auth link before account features unlock.',
  })

  return (
    <AuthPreviewShell
      eyebrow="Email verification"
      title={
        <>
          One click to{' '}
          <span className="block text-gradient">confirm it’s you.</span>
        </>
      }
      description="Every new account confirms its email address before booking, messaging, or tutor tools unlock. Verification links expire, and unverified accounts cannot publish a tutor profile."
      bullets={[
        'Verification is required before protected account features.',
        'Links are time-limited and tied to the account address.',
        'Tutor applications need a verified email before review.',
      ]}
    >
      <AuthPreviewCard
        title="Check your inbox"
        description="The verification screen will show the masked address here."
        notice="No verification email has been sent from this preview. Email delivery arrives with Supabase Auth in Phase 2."
        footer={
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-3.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-green-700" aria-hidden="true" />
              <p className="text-[11px] leading-relaxed text-green-900/80">
                After confirming, the account redirects to the correct onboarding step based on its
                role — student or tutor.
              </p>
            </div>
            <Button type="button" variant="outline" size="lg" className="w-full" disabled>
              Resend verification email
            </Button>
            <p className="text-center text-xs">
              <Link to="/login" className="font-semibold text-muted-foreground hover:text-brand-violet">
                Return to log in
              </Link>
            </p>
          </div>
        }
      >
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-brand-lavender/60 bg-brand-paper p-6 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-brand-violet shadow-sm">
            <MailCheck className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-sm font-bold text-brand-ink">
            Verification link sent
          </p>
          <p className="mt-1.5 max-w-xs text-[11px] leading-relaxed text-muted-foreground">
            Once authentication is live, this state appears after registration and stays visible
            until the address is confirmed.
          </p>
        </div>
      </AuthPreviewCard>
    </AuthPreviewShell>
  )
}

export default VerifyEmailPage
