import { AuthCard } from '@/components/auth/auth-card'
import { AuthShell } from '@/components/auth/auth-shell'
import { TutorRegisterForm } from '@/components/auth/tutor-register-form'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function TutorRegisterPage() {
  useDocumentMeta({
    title: 'Tutor Registration',
    description:
      'Create a TutorConnect tutor account. Professional onboarding, qualifications, certificates, and manual verification follow before publishing.',
  })

  return (
    <AuthShell
      eyebrow="Tutor registration"
      title={
        <>
          Teach with{' '}
          <span className="block text-gradient">a real profile.</span>
        </>
      }
      description="Registration creates the account and the first draft of your tutor profile. Professional onboarding, qualifications, rates, and availability follow — and publishing waits for manual verification."
      bullets={[
        'Basic account details first, professional onboarding second.',
        'Private certificates and manual review are planned before publishing.',
        'Your account is the first step toward online, in-person, or both.',
      ]}
    >
      <AuthCard
        title="Create a tutor account"
        description="Start with the details that identify you and the subjects you teach."
        badge="Tutor"
        notice="Registration creates a draft tutor profile. Complete your professional details and submit them for manual review before publishing."
      >
        <TutorRegisterForm />
      </AuthCard>
    </AuthShell>
  )
}

export default TutorRegisterPage
