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
      description="Create your student account to find tutors and book sessions."
    >
      <AuthCard title="Create a student account" badge={null}>
        <StudentRegisterForm />
      </AuthCard>
    </AuthShell>
  )
}

export default StudentRegisterPage
