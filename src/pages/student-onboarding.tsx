import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Loader2, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { FormField } from '@/components/common/form-field'
import { PageHeading } from '@/components/common/page-heading'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { toMessage } from '@/lib/supabase/data'
import { useAuth } from '@/providers/auth-provider'
import { completeStudentOnboarding, fetchCatalog } from '@/services/marketplace'

export function StudentOnboardingPage() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [levelId, setLevelId] = useState('')
  const [goals, setGoals] = useState('')
  const [saving, setSaving] = useState(false)

  useDocumentMeta({
    title: 'Student onboarding',
    description: 'Tell TutorConnect what you are studying so tutors and search results fit your goals.',
    noIndex: true,
  })

  const catalogQuery = useQuery({
    queryKey: ['catalog'],
    queryFn: fetchCatalog,
    enabled: isSupabaseConfigured,
    staleTime: 10 * 60_000,
  })

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    setSaving(true)
    try {
      await completeStudentOnboarding(levelId || null, goals.trim() || null)
      await refreshProfile()
      toast.success('Your learning preferences are saved.')
      navigate('/student', { replace: true })
    } catch (error) {
      toast.error(toMessage(error, 'Could not save your onboarding details.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeading
        eyebrow="Welcome"
        title={
          <>
            What are you working towards,{' '}
            <span className="text-gradient">{profile?.full_name.split(/\s+/)[0] ?? 'there'}</span>?
          </>
        }
        description="These details personalise your workspace and help you filter tutors by the right education level. You can change them later in settings."
      />

      {!isSupabaseConfigured ? (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Save is disabled until a Supabase project is linked. The form still shows the real fields
          that will be stored; nothing is submitted or fabricated.
        </p>
      ) : null}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7"
        noValidate
      >
        <FormField
          label="Education level"
          htmlFor="student-level"
          hint="Choose the stage you study at. Tutors list the levels they teach."
          optional
        >
          <Select
            id="student-level"
            value={levelId}
            onChange={(event) => setLevelId(event.target.value)}
            disabled={!isSupabaseConfigured || catalogQuery.isLoading}
          >
            <option value="">
              {catalogQuery.isLoading ? 'Loading levels…' : 'Choose a level'}
            </option>
            {(catalogQuery.data?.levels ?? []).map((level) => (
              <option key={level.id} value={level.id}>
                {level.name}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          label="Learning goals"
          htmlFor="student-goals"
          hint="What would a great tutor help you achieve? Keep it specific, e.g. “Grade 11 physics numericals and exam technique”."
          optional
        >
          <Textarea
            id="student-goals"
            rows={5}
            maxLength={2000}
            value={goals}
            onChange={(event) => setGoals(event.target.value)}
            placeholder="Describe the subject, exam, or skill you are working on."
          />
        </FormField>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-5">
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Your goals are visible only to you and tutors you book. They are never shown on a public
            profile.
          </p>
          <Button type="submit" variant="gradient" disabled={saving || !isSupabaseConfigured}>
            {saving ? (
              <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Sparkles aria-hidden="true" />
            )}
            Save and continue
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      </form>

      <div className="rounded-2xl border border-border/70 bg-white/70 p-4 text-xs leading-relaxed text-muted-foreground">
        You can skip this step — the workspace still works. TutorConnect never invents learning
        levels or recommendations; the level list comes from the platform catalogue.
      </div>
      <div className="flex justify-center">
        <Button asChild variant="ghost" size="sm">
          <a href="/student">Skip for now</a>
        </Button>
      </div>
    </div>
  )
}

export default StudentOnboardingPage
