export type TeachingMode = 'online' | 'in_person'

export type VerificationStatus = 'draft' | 'pending' | 'verified' | 'rejected'

export type TutorSummary = {
  tutor_id: string
  full_name: string
  avatar_url: string | null
  headline: string | null
  city: string | null
  area: string | null
  experience_years: number
  average_rating: number
  review_count: number
  completed_sessions: number
  online_rate: number | null
  in_person_rate: number | null
  currency: string
  subjects: string[]
  levels: string[]
  modes: string[]
  available_days: number[]
  profile_created_at: string
  total_count: number
}

export type TutorQualification = {
  id: string
  institution: string
  qualification: string
  field_of_study: string | null
  start_year: number | null
  end_year: number | null
  description: string | null
}

export type VerifiedCertificate = {
  id: string
  title: string
  issuer: string | null
  issued_at: string | null
}

export type TutorSubject = {
  id: string
  subject_id: string
  name: string
  slug: string
  icon: string | null
  levels: { id: string; name: string; slug: string }[]
}

export type TutorMode = {
  id: string
  mode: TeachingMode
  hourly_rate: number
  currency: string
  default_duration_minutes: number
  min_duration_minutes: number
  max_duration_minutes: number
  duration_step_minutes: number
  online_description: string | null
  max_students_per_session: number
  travel_available: boolean
  student_visits: boolean
  external_meeting_allowed: boolean
  max_travel_km: number | null
  travel_fee: number
  service_area_notes: string | null
}

export type TutorServiceArea = {
  id: string
  teaching_mode_id: string
  city: string
  area: string | null
  radius_km: number | null
  travel_fee: number
}

export type TutorAvailability = {
  id: string
  teaching_mode_id: string
  day_of_week: number
  start_time: string
  end_time: string
  timezone: string
  valid_from: string | null
  valid_to: string | null
}

export type TutorProfile = {
  tutor_id: string
  full_name: string
  avatar_url: string | null
  headline: string | null
  bio: string | null
  teaching_methodology: string | null
  experience_years: number
  intro_video_url: string | null
  city: string | null
  area: string | null
  timezone: string
  average_rating: number
  review_count: number
  completed_sessions: number
  total_students: number
  created_at: string
  is_favourite: boolean
  qualifications: TutorQualification[]
  verified_certificates: VerifiedCertificate[]
  subjects: TutorSubject[]
  modes: TutorMode[]
  service_areas: TutorServiceArea[]
  availability: TutorAvailability[]
}

export type TutorCertificateRecord = {
  id: string
  title: string
  issuer: string | null
  issued_at: string | null
  storage_path: string
  file_name: string
  mime_type: string
  size_bytes: number
  is_verified: boolean
  created_at: string
}

export type TutorWorkspaceSubject = {
  id: string
  subject_id: string
  name: string
  slug: string
  levels: { id: string; name: string; slug: string }[]
}

export type TutorWorkspace = {
  base: {
    full_name: string
    avatar_url: string | null
    city: string | null
    area: string | null
    timezone: string
  }
  tutor: {
    user_id: string
    headline: string | null
    bio: string | null
    teaching_methodology: string | null
    experience_years: number
    intro_video_url: string | null
    is_published: boolean
    verification_status: VerificationStatus
    profile_completion_pct: number
    created_at: string
  }
  qualificationRows: TutorQualification[]
  certificates: TutorCertificateRecord[]
  subjects: TutorWorkspaceSubject[]
  modes: TutorModeConfig[]
  serviceAreas: ServiceAreaRecord[]
  availability: AvailabilityRecord[]
  unavailability: UnavailabilityRecord[]
  verification: {
    submitted_at: string | null
    verified_at: string | null
    rejection_reason: string | null
  }
  stats: {
    average_rating: number
    review_count: number
    completed_sessions: number
    total_students: number
  }
}

export type TutorModeConfig = {
  id: string
  tutor_id: string
  mode: TeachingMode
  is_enabled: boolean
  hourly_rate: number | null
  currency: string
  default_duration_minutes: number
  min_duration_minutes: number
  max_duration_minutes: number
  duration_step_minutes: number
  online_description: string | null
  max_students_per_session: number
  travel_available: boolean
  student_visits: boolean
  external_meeting_allowed: boolean
  max_travel_km: number | null
  travel_fee: number
  service_area_notes: string | null
}

export type ServiceAreaRecord = {
  id: string
  teaching_mode_id: string
  city: string
  area: string | null
  radius_km: number | null
  travel_fee: number
  is_active: boolean
  created_at: string
}

export type AvailabilityRecord = {
  id: string
  tutor_id: string
  teaching_mode_id: string
  day_of_week: number
  start_time: string
  end_time: string
  timezone: string
  valid_from: string | null
  valid_to: string | null
  is_active: boolean
}

export type UnavailabilityRecord = {
  id: string
  tutor_id: string
  teaching_mode_id: string | null
  starts_at: string
  ends_at: string
  reason: string | null
}

export type SubjectOption = {
  id: string
  name: string
  slug: string
  icon: string | null
  category_id: string | null
  category_name?: string | null
}

export type EducationLevelOption = {
  id: string
  name: string
  slug: string
  sort_order: number
}

export type DirectoryFilters = {
  query: string
  subjectId: string
  educationLevelId: string
  mode: '' | TeachingMode
  minPrice: string
  maxPrice: string
  minExperience: string
  minRating: string
  city: string
  dayOfWeek: string
  sort: 'rating' | 'price_asc' | 'price_desc' | 'experience' | 'newest'
  page: number
}

export type TutorReview = {
  review_id: string
  rating: number
  review_text: string | null
  created_at: string
  student_name: string
  total_count: number
}

export const dayLabels = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const

export const teachingModeLabels: Record<TeachingMode, string> = {
  online: 'Online',
  in_person: 'In person',
}
