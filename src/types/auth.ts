/**
 * Application-level types for the Phase 2 identity model.
 *
 * The Supabase CLI will eventually generate a full `database.types.ts` once the
 * project is linked. These smaller types keep the auth boundary readable in the
 * meantime and mirror the columns created by the Phase 2 migration.
 */

export type AppRole = 'student' | 'tutor' | 'admin'

export type AccountStatus = 'active' | 'suspended' | 'deleted'

export type Profile = {
  id: string
  full_name: string
  avatar_url: string | null
  preferred_language: string
  timezone: string
  city: string | null
  area: string | null
  account_status: AccountStatus
  onboarding_completed_at: string | null
  created_at: string
  updated_at: string
}

export type SubjectOption = {
  id: string
  name: string
  slug: string
}

export const roleLabels: Record<AppRole, string> = {
  student: 'Student',
  tutor: 'Tutor',
  admin: 'Administrator',
}
