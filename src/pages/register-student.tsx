import { AuthCard } from '@/components/auth/auth-card'
import { AuthShell } from '@/components/auth/auth-shell'
import { StudentRegisterForm } from '@/components/auth/student-register-form'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function StudentRegisterPage() {
  useDocumentMeta({
    title: 'Student Registration',
    description:
      'Create a TutorConnect student account with your name, email, optional phone number, and education level. Secured by Supabase Auth.',
  })

  return (
    <AuthShell
      eyebrow="Student registration"
      title={
        <>
          Start learning{' '}
          <span className="block text-gradient">your way.</span>
        </>
      }
      description="A student account is the first step. Tutor discovery, booking requests, messages, and your learning history follow in later phases."
      bullets={[
        'One account works across desktop, tablet, and mobile.',
        'Your education level helps tutors prepare for the right stage.',
        'Phone number stays optional and is never shown publicly.',
      ]}
    >
      <AuthCard
        title="Create a student account"
        description="Registration is handled by Supabase Auth."
        badge="Student"
      >
        <StudentRegisterForm />
      </AuthCard>
    </AuthShell>
  )
}

export default StudentRegisterPage
