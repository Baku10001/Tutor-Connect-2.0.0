import type { AuthResponse } from '@supabase/supabase-js'

import { getSupabaseClient } from '@/lib/supabase/client'

function redirectTo(path: string) {
  if (typeof window === 'undefined') return undefined
  return `${window.location.origin}${path}`
}

export type SignUpStudentInput = {
  fullName: string
  email: string
  password: string
  phone?: string
  educationLevel: string
}

export type SignUpTutorInput = {
  fullName: string
  email: string
  password: string
  phone: string
  profileSummary: string
  subjectIds: string[]
}

/**
 * Creates a student identity through Supabase Auth.
 *
 * The database trigger is the authority for profile and role creation. The
 * `requested_role` metadata value is deliberately limited to the two
 * self-service roles; admin can never be requested from the browser.
 */
export async function signUpStudent(input: SignUpStudentInput): Promise<AuthResponse> {
  const supabase = getSupabaseClient()

  return supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: redirectTo('/verify-email'),
      data: {
        full_name: input.fullName,
        requested_role: 'student',
        phone: input.phone?.trim() || null,
        education_level_slug: input.educationLevel,
      },
    },
  })
}

export async function signUpTutor(input: SignUpTutorInput): Promise<AuthResponse> {
  const supabase = getSupabaseClient()

  return supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: redirectTo('/verify-email'),
      data: {
        full_name: input.fullName,
        requested_role: 'tutor',
        phone: input.phone.trim(),
        profile_summary: input.profileSummary.trim(),
        subject_ids: input.subjectIds,
      },
    },
  })
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResponse> {
  const supabase = getSupabaseClient()
  return supabase.auth.signInWithPassword({ email, password })
}

export async function requestPasswordReset(email: string) {
  const supabase = getSupabaseClient()
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: redirectTo('/reset-password'),
  })
}

export async function updatePassword(password: string) {
  const supabase = getSupabaseClient()
  return supabase.auth.updateUser({ password })
}

export async function resendVerificationEmail(email: string) {
  const supabase = getSupabaseClient()
  return supabase.auth.resend({
    type: 'signup',
    email,
    options: {
      emailRedirectTo: redirectTo('/verify-email'),
    },
  })
}

/**
 * Polls whether the auth server has confirmed a pending sign-up. Supabase does
 * not create a session before confirmation, so the original tab cannot call
 * `getUser()`; the non-secret auth user ID from the sign-up response acts as
 * the capability for this single boolean check.
 */
export async function checkEmailVerificationStatus(userId: string): Promise<boolean> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('email_verification_status', {
    p_user_id: userId,
  })

  if (error) throw error
  return data === true
}
