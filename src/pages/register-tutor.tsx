import { ArrowRight, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

import { AuthPreviewCard } from '@/components/auth/auth-preview-card'
import { AuthPreviewShell } from '@/components/auth/auth-preview-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function TutorRegisterPage() {
  useDocumentMeta({
    title: 'Tutor Registration',
    description:
      'Preview the TutorConnect tutor registration flow. Create an account, complete a professional profile, and submit qualifications for verification.',
  })

  return (
    <AuthPreviewShell
      eyebrow="Tutor registration"
      title={
        <>
          Teach with{' '}
          <span className="block text-gradient">a real profile.</span>
        </>
      }
      description="Registration creates the account. The professional profile, qualifications, rates, and availability follow in tutor onboarding — and publishing waits for manual verification."
      bullets={[
        'Basic account details first, professional onboarding second.',
        'Certificates are uploaded privately and reviewed by an administrator.',
        'Online, in-person, or both — configured independently.',
      ]}
    >
      <AuthPreviewCard
        title="Create a tutor account"
        description="Registration opens with Supabase Auth."
        notice="No application is submitted from this preview. Tutor onboarding and document upload arrive in Phase 3, after authentication is live."
        footer={
          <div className="space-y-4">
            <Button type="button" variant="gradient" size="lg" className="w-full" disabled>
              <ShieldCheck aria-hidden="true" />
              Create tutor account
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Want to learn instead?{' '}
              <Link to="/register/student" className="inline-flex items-center gap-1 font-semibold text-brand-violet hover:underline">
                Student registration
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </p>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="tutor-name" className="text-xs font-semibold text-brand-ink">
              Full name
            </label>
            <Input id="tutor-name" name="fullName" autoComplete="name" placeholder="Your professional name" disabled />
          </div>
          <div className="space-y-2">
            <label htmlFor="tutor-email" className="text-xs font-semibold text-brand-ink">
              Email address
            </label>
            <Input id="tutor-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" disabled />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="tutor-phone" className="text-xs font-semibold text-brand-ink">
                Phone number
              </label>
              <Input id="tutor-phone" name="phone" type="tel" autoComplete="tel" placeholder="+1 555 010 2030" disabled />
            </div>
            <div className="space-y-2">
              <label htmlFor="tutor-subjects" className="text-xs font-semibold text-brand-ink">
                Primary subject
              </label>
              <Input id="tutor-subjects" name="subjects" placeholder="e.g. Mathematics" disabled />
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="tutor-password" className="text-xs font-semibold text-brand-ink">
              Password
            </label>
            <Input id="tutor-password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters with a number" disabled />
          </div>
          <div className="rounded-xl border border-border/70 bg-brand-paper p-3.5">
            <p className="text-[10px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
              After registration
            </p>
            <ol className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">
              <li>1. Complete your biography and teaching approach.</li>
              <li>2. Add qualifications and upload certificate files privately.</li>
              <li>3. Configure subjects, levels, modes, rates, and availability.</li>
              <li>4. Submit for verification and wait for approval.</li>
            </ol>
          </div>
        </div>
      </AuthPreviewCard>
    </AuthPreviewShell>
  )
}

export default TutorRegisterPage
