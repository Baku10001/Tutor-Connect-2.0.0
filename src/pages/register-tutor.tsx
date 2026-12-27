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
      description="Create your tutor account, complete your profile, and apply for verification before publishing."
    >
      <AuthCard
        title="Create a tutor account"
        description="Start with the details that identify you and the subjects you teach."
        badge="Tutor"
      >
        <TutorRegisterForm />
      </AuthCard>
    </AuthShell>
  )
}

export default TutorRegisterPage
