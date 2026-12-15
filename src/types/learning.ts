export type MaterialType = 'pdf' | 'note' | 'presentation' | 'assignment' | 'other'
export type MaterialVisibility = 'private' | 'students' | 'specific'
export type AssignmentStatus = 'draft' | 'published' | 'closed'
export type SubmissionStatus = 'submitted' | 'graded' | 'returned'
export type ModerationStatus = 'visible' | 'hidden' | 'flagged'

export type LearningMaterial = {
  id: string
  tutor_id: string
  booking_id: string | null
  subject_id: string | null
  title: string
  description: string | null
  material_type: MaterialType
  storage_path: string
  file_name: string
  mime_type: string
  size_bytes: number
  visibility: MaterialVisibility
  created_at: string
  updated_at: string
  subjects?: { name: string } | null
}

export type StudentMaterial = {
  id: string
  material_id: string
  student_id: string
  shared_by: string
  shared_at: string
}

export type ProgressRecord = {
  id: string
  student_id: string
  tutor_id: string
  booking_id: string | null
  subject_id: string | null
  recorded_on: string
  topics_covered: string | null
  lesson_summary: string | null
  strengths: string | null
  areas_for_improvement: string | null
  homework: string | null
  assessment_results: Record<string, unknown> | null
  tutor_comments: string | null
  created_at: string
  updated_at: string
  subjects?: { name: string } | null
  tutor?: { full_name: string } | null
  student?: { full_name: string } | null
}

export type Assignment = {
  id: string
  tutor_id: string
  student_id: string
  booking_id: string | null
  subject_id: string | null
  title: string
  description: string | null
  instructions: string | null
  due_at: string | null
  attachment_path: string | null
  status: AssignmentStatus
  created_at: string
  updated_at: string
  subjects?: { name: string } | null
  tutor?: { full_name: string } | null
  student?: { full_name: string } | null
  submission?: AssignmentSubmission | null
}

export type AssignmentSubmission = {
  id: string
  assignment_id: string
  student_id: string
  content: string | null
  attachment_path: string | null
  submitted_at: string
  score: number | null
  feedback: string | null
  status: SubmissionStatus
  graded_by: string | null
  graded_at: string | null
}

export type TutorStudent = {
  student_id: string
  full_name: string
  avatar_url: string | null
  city: string | null
  sessions: number
  last_session_at: string | null
}

export const materialTypeLabels: Record<MaterialType, string> = {
  pdf: 'PDF document',
  note: 'Written note',
  presentation: 'Presentation',
  assignment: 'Assignment brief',
  other: 'Other resource',
}

export const materialVisibilityLabels: Record<MaterialVisibility, string> = {
  private: 'Only me',
  students: 'All my students',
  specific: 'Specific students',
}

export const submissionStatusLabels: Record<SubmissionStatus, string> = {
  submitted: 'Submitted',
  graded: 'Graded',
  returned: 'Returned for revision',
}
