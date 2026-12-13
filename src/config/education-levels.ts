/**
 * Education levels used by student registration.
 *
 * Values are the slugs seeded in `supabase/migrations/*_phase2_auth.sql`.
 * Keeping the stable slug in the form means the UI labels can improve without
 * changing what the database trigger resolves.
 */
export const educationLevels = [
  { value: 'primary', label: 'Primary school' },
  { value: 'secondary', label: 'Secondary school' },
  { value: 'high-school', label: 'High school' },
  { value: 'undergraduate', label: 'Undergraduate' },
  { value: 'graduate', label: 'Graduate' },
  { value: 'professional', label: 'Professional development' },
] as const

export type EducationLevelSlug = (typeof educationLevels)[number]['value']

export function educationLevelLabel(value: string | null | undefined) {
  return educationLevels.find((level) => level.value === value)?.label ?? null
}
