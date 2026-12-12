import { ArrowRight, GraduationCap } from 'lucide-react'
import { Link } from 'react-router-dom'

import { AuthPreviewCard } from '@/components/auth/auth-preview-card'
import { AuthPreviewShell } from '@/components/auth/auth-preview-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDocumentMeta } from '@/hooks/use-document-meta'

const educationLevels = [
  'Primary school',
  'Secondary school',
  'High school',
  'University',
  'Adult learner',
  'Professional development',
]

export function StudentRegisterPage() {
  useDocumentMeta({
    title: 'Student Registration',
    description:
      'Preview the TutorConnect student registration flow: full name, email, password, optional phone number, and education level.',
  })

  return (
    <AuthPreviewShell
      eyebrow="Student registration"
      title={
        <>
          Start learning{' '}
          <span className="block text-gradient">your way.</span>
        </>
      }
      description="A student account unlocks tutor discovery, booking requests, messages, and your learning history. The form below shows the fields planned for Phase 2."
      bullets={[
        'One account works across desktop, tablet, and mobile.',
        'Your education level helps tutors prepare for the right stage.',
        'Phone number stays optional and is never shown publicly.',
      ]}
    >
      <AuthPreviewCard
        title="Create a student account"
        description="Registration opens with Supabase Auth."
        footer={
          <div className="space-y-4">
            <Button type="button" variant="gradient" size="lg" className="w-full" disabled>
              <GraduationCap aria-hidden="true" />
              Create student account
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Want to teach instead?{' '}
              <Link to="/register/tutor" className="inline-flex items-center gap-1 font-semibold text-brand-violet hover:underline">
                Tutor registration
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </p>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="student-name" className="text-xs font-semibold text-brand-ink">
              Full name
            </label>
            <Input id="student-name" name="fullName" autoComplete="name" placeholder="Ada Lovelace" disabled />
          </div>
          <div className="space-y-2">
            <label htmlFor="student-email" className="text-xs font-semibold text-brand-ink">
              Email address
            </label>
            <Input id="student-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" disabled />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="student-phone" className="text-xs font-semibold text-brand-ink">
                Phone number <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Input id="student-phone" name="phone" type="tel" autoComplete="tel" placeholder="+1 555 010 2030" disabled />
            </div>
            <div className="space-y-2">
              <label htmlFor="student-level" className="text-xs font-semibold text-brand-ink">
                Education level
              </label>
              <select
                id="student-level"
                name="educationLevel"
                disabled
                className="h-11 w-full rounded-md border border-input bg-white px-3.5 text-sm text-muted-foreground shadow-inset disabled:cursor-not-allowed disabled:opacity-60"
              >
                {educationLevels.map((level) => (
                  <option key={level}>{level}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="student-password" className="text-xs font-semibold text-brand-ink">
              Password
            </label>
            <Input id="student-password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters with a number" disabled />
            <p className="text-[11px] text-muted-foreground">
              Password rules are enforced on the server as well as in the form.
            </p>
          </div>
        </div>
      </AuthPreviewCard>
    </AuthPreviewShell>
  )
}

export default StudentRegisterPage
