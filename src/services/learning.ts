import type {
  Assignment,
  AssignmentSubmission,
  LearningMaterial,
  MaterialType,
  MaterialVisibility,
  ProgressRecord,
  SubmissionStatus,
} from '@/types/learning'
import { getSupabaseClient } from '@/lib/supabase/client'
import { safeStorageName, throwIfError } from '@/lib/supabase/data'

function nestedOne<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

/* --------------------------------------------------------------------------
 * Materials
 * ----------------------------------------------------------------------- */

export async function fetchTutorMaterials(tutorId: string): Promise<LearningMaterial[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('learning_materials')
    .select('*, subjects(name)')
    .eq('tutor_id', tutorId)
    .order('created_at', { ascending: false })
  throwIfError(error, 'Could not load your materials.')
  return ((data ?? []) as unknown as LearningMaterial[]).map((material) => ({
    ...material,
    size_bytes: Number(material.size_bytes),
    subjects: nestedOne(material.subjects),
  }))
}

export async function fetchStudentMaterials(): Promise<LearningMaterial[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('learning_materials')
    .select('*, subjects(name)')
    .order('created_at', { ascending: false })
    .limit(100)
  throwIfError(error, 'Could not load shared materials.')
  return ((data ?? []) as unknown as LearningMaterial[]).map((material) => ({
    ...material,
    size_bytes: Number(material.size_bytes),
    subjects: nestedOne(material.subjects),
  }))
}

export async function createMaterial(
  tutorId: string,
  values: {
    title: string
    description: string | null
    materialType: MaterialType
    visibility: MaterialVisibility
    subjectId: string | null
    bookingId: string | null
    file: File
  },
) {
  const supabase = getSupabaseClient()
  const materialId = crypto.randomUUID()
  const path = `${tutorId}/${materialId}/${safeStorageName(values.file.name)}`
  const { error: uploadError } = await supabase.storage.from('materials').upload(path, values.file, {
    cacheControl: '3600',
    upsert: false,
    contentType: values.file.type,
  })
  throwIfError(uploadError, 'Could not upload the material.')

  const { error } = await supabase.from('learning_materials').insert({
    id: materialId,
    tutor_id: tutorId,
    booking_id: values.bookingId,
    subject_id: values.subjectId,
    title: values.title,
    description: values.description,
    material_type: values.materialType,
    storage_path: path,
    file_name: values.file.name,
    mime_type: values.file.type,
    size_bytes: values.file.size,
    visibility: values.visibility,
  })
  if (error) {
    await supabase.storage.from('materials').remove([path])
    throwIfError(error, 'Could not save the material record.')
  }
  return materialId
}

export async function deleteMaterial(material: LearningMaterial) {
  const supabase = getSupabaseClient()
  const { error: storageError } = await supabase.storage
    .from('materials')
    .remove([material.storage_path])
  if (storageError) throwIfError(storageError, 'Could not remove the material file.')
  const { error } = await supabase.from('learning_materials').delete().eq('id', material.id)
  throwIfError(error, 'Could not remove the material record.')
}

export async function createMaterialUrl(path: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.storage.from('materials').createSignedUrl(path, 60 * 60)
  throwIfError(error, 'Could not open the material.')
  if (!data) throw new Error('The material link could not be created.')
  return data.signedUrl
}

export async function shareMaterialWithStudents(
  materialId: string,
  tutorId: string,
  studentIds: string[],
) {
  if (studentIds.length === 0) return
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('student_materials').upsert(
    studentIds.map((studentId) => ({
      material_id: materialId,
      student_id: studentId,
      shared_by: tutorId,
    })),
    { onConflict: 'material_id,student_id', ignoreDuplicates: true },
  )
  throwIfError(error, 'Could not share the material with those students.')
}

/* --------------------------------------------------------------------------
 * Assignments
 * ----------------------------------------------------------------------- */

type AssignmentRow = Assignment & {
  subjects?: { name: string } | { name: string }[] | null
  tutor?: { full_name: string } | { full_name: string }[] | null
  student?: { full_name: string } | { full_name: string }[] | null
  assignment_submissions?: AssignmentSubmission[] | null
}

function normalizeAssignment(row: AssignmentRow): Assignment {
  const submission = nestedOne(
    (row.assignment_submissions ?? null) as AssignmentSubmission[] | null,
  )
  return {
    ...row,
    subjects: nestedOne(row.subjects),
    tutor: nestedOne(row.tutor),
    student: nestedOne(row.student),
    submission,
  }
}

export async function fetchTutorAssignments(tutorId: string): Promise<Assignment[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('assignments')
    .select(
      '*, subjects(name), student:profiles!assignments_student_id_fkey(full_name), assignment_submissions(*)',
    )
    .eq('tutor_id', tutorId)
    .order('created_at', { ascending: false })
  throwIfError(error, 'Could not load assignments.')
  return ((data ?? []) as AssignmentRow[]).map(normalizeAssignment)
}

export async function fetchStudentAssignments(): Promise<Assignment[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('assignments')
    .select(
      '*, subjects(name), tutor:profiles!assignments_tutor_id_fkey(full_name), assignment_submissions(*)',
    )
    .order('created_at', { ascending: false })
  throwIfError(error, 'Could not load assignments.')
  return ((data ?? []) as AssignmentRow[]).map(normalizeAssignment)
}

export async function createAssignment(values: {
  tutorId: string
  studentId: string
  bookingId: string | null
  subjectId: string | null
  title: string
  description: string | null
  instructions: string | null
  dueAt: string | null
  status: 'draft' | 'published'
}) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('assignments').insert({
    tutor_id: values.tutorId,
    student_id: values.studentId,
    booking_id: values.bookingId,
    subject_id: values.subjectId,
    title: values.title,
    description: values.description,
    instructions: values.instructions,
    due_at: values.dueAt,
    status: values.status,
  })
  throwIfError(error, 'Could not create the assignment.')
}

export async function updateAssignment(
  assignmentId: string,
  values: { status?: 'draft' | 'published' | 'closed'; title?: string; description?: string | null },
) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('assignments').update(values).eq('id', assignmentId)
  throwIfError(error, 'Could not update the assignment.')
}

export async function deleteAssignment(assignmentId: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('assignments').delete().eq('id', assignmentId)
  throwIfError(error, 'Could not delete the assignment.')
}

export async function submitAssignment(
  assignmentId: string,
  studentId: string,
  content: string,
  attachmentPath: string | null = null,
) {
  const supabase = getSupabaseClient()
  const trimmed = content.trim()
  const { error } = await supabase.from('assignment_submissions').upsert(
    {
      assignment_id: assignmentId,
      student_id: studentId,
      content: trimmed || null,
      attachment_path: attachmentPath,
      status: 'submitted',
      submitted_at: new Date().toISOString(),
      score: null,
      feedback: null,
      graded_by: null,
      graded_at: null,
    },
    { onConflict: 'assignment_id,student_id' },
  )
  throwIfError(error, 'Could not submit the assignment.')
}

export async function uploadSubmissionFile(
  studentId: string,
  assignmentId: string,
  file: File,
) {
  const supabase = getSupabaseClient()
  const path = `${studentId}/${assignmentId}/${crypto.randomUUID()}-${safeStorageName(file.name)}`
  const { error } = await supabase.storage.from('assignment-submissions').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })
  throwIfError(error, 'Could not upload the submission file.')
  return path
}

export async function createSubmissionUrl(path: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.storage
    .from('assignment-submissions')
    .createSignedUrl(path, 60 * 10)
  throwIfError(error, 'Could not open the submission file.')
  if (!data?.signedUrl) throw new Error('The submission file link could not be created.')
  return data.signedUrl
}

export async function gradeSubmission(
  submissionId: string,
  values: { score: number | null; feedback: string | null; status: SubmissionStatus },
) {
  const supabase = getSupabaseClient()
  const { error } = await supabase
    .from('assignment_submissions')
    .update({
      score: values.score,
      feedback: values.feedback,
      status: values.status,
      graded_at: new Date().toISOString(),
    })
    .eq('id', submissionId)
  throwIfError(error, 'Could not save the grade.')
}

/* --------------------------------------------------------------------------
 * Progress
 * ----------------------------------------------------------------------- */

type ProgressRow = ProgressRecord & {
  subjects?: { name: string } | { name: string }[] | null
  student?: { full_name: string } | { full_name: string }[] | null
}

export async function fetchProgressRecords(options: {
  studentId?: string
  tutorId?: string
}): Promise<ProgressRecord[]> {
  const supabase = getSupabaseClient()
  let query = supabase
    .from('progress_records')
    .select('*, subjects(name), student:profiles!progress_records_student_id_fkey(full_name)')
    .order('recorded_on', { ascending: false })
    .limit(100)
  if (options.studentId) query = query.eq('student_id', options.studentId)
  if (options.tutorId) query = query.eq('tutor_id', options.tutorId)
  const { data, error } = await query
  throwIfError(error, 'Could not load progress records.')
  return ((data ?? []) as ProgressRow[]).map((row) => ({
    ...row,
    subjects: nestedOne(row.subjects),
    student: nestedOne(row.student),
  }))
}

export async function createProgressRecord(values: {
  tutorId: string
  studentId: string
  bookingId: string | null
  subjectId: string | null
  recordedOn: string
  topicsCovered: string | null
  lessonSummary: string | null
  strengths: string | null
  areasForImprovement: string | null
  homework: string | null
  assessmentSummary: string | null
  tutorComments: string | null
}) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('progress_records').insert({
    tutor_id: values.tutorId,
    student_id: values.studentId,
    booking_id: values.bookingId,
    subject_id: values.subjectId,
    recorded_on: values.recordedOn,
    topics_covered: values.topicsCovered,
    lesson_summary: values.lessonSummary,
    strengths: values.strengths,
    areas_for_improvement: values.areasForImprovement,
    homework: values.homework,
    assessment_results: values.assessmentSummary
      ? { summary: values.assessmentSummary }
      : null,
    tutor_comments: values.tutorComments,
  })
  throwIfError(error, 'Could not save the progress record.')
}

export async function deleteProgressRecord(recordId: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('progress_records').delete().eq('id', recordId)
  throwIfError(error, 'Could not delete the progress record.')
}

/* --------------------------------------------------------------------------
 * Reviews
 * ----------------------------------------------------------------------- */

export type TutorReviewRecord = {
  id: string
  booking_id: string
  student_id: string
  tutor_id: string
  rating: number
  review_text: string | null
  moderation_status: 'visible' | 'hidden' | 'flagged'
  is_featured: boolean
  created_at: string
  student: { full_name: string; avatar_url: string | null } | null
}

export async function fetchTutorReviewRecords(tutorId: string): Promise<TutorReviewRecord[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('get_tutor_review_records', {
    p_tutor_id: tutorId,
  })
  throwIfError(error, 'Could not load reviews.')
  return ((data ?? []) as unknown as Array<{
    id: string
    booking_id: string
    student_id: string
    tutor_id: string
    rating: number | string
    review_text: string | null
    moderation_status: TutorReviewRecord['moderation_status']
    is_featured: boolean
    created_at: string
    student_name: string | null
    student_avatar_url: string | null
  }>).map((row) => ({
    id: row.id,
    booking_id: row.booking_id,
    student_id: row.student_id,
    tutor_id: row.tutor_id,
    rating: Number(row.rating),
    review_text: row.review_text,
    moderation_status: row.moderation_status,
    is_featured: row.is_featured,
    created_at: row.created_at,
    student: row.student_name
      ? { full_name: row.student_name, avatar_url: row.student_avatar_url }
      : null,
  }))
}

export async function submitReview(bookingId: string, rating: number, reviewText: string | null) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('submit_review', {
    p_booking_id: bookingId,
    p_rating: rating,
    p_review_text: reviewText?.trim() || null,
  })
  throwIfError(error, 'Could not submit the review.')
}

export async function createReport(input: {
  targetType: 'user' | 'review' | 'booking' | 'message' | 'profile'
  targetId: string
  reason: string
  details: string | null
}) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('create_report', {
    p_target_type: input.targetType,
    p_target_id: input.targetId,
    p_reason: input.reason,
    p_details: input.details,
  })
  throwIfError(error, 'Could not submit the report.')
}
