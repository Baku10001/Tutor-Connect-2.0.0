import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'

import * as admin from '@/services/admin'
import * as bookings from '@/services/bookings'
import * as classroom from '@/services/classroom'
import * as learning from '@/services/learning'
import * as marketplace from '@/services/marketplace'
import * as messaging from '@/services/messaging'
import type { DirectoryFilters } from '@/types/marketplace'

import { liveConfig } from './setup'

// The service layer reads its client from this module. The live suite keeps one
// signed-in client per role and selects the active one per step, so the real
// services and the real backend are exercised without repeated password grants.
const qaHarness = vi.hoisted(() => ({
  client: null as SupabaseClient | null,
}))

vi.mock('@/lib/supabase/client', () => ({
  isSupabaseConfigured: true,
  getSupabaseClient: () => {
    if (!qaHarness.client) {
      throw new Error('No live QA role is selected.')
    }
    return qaHarness.client
  },
}))

type Credentials = { email: string; password: string; id: string }

const { url, publishableKey, secretKey, student, tutor } = liveConfig
const adminCreds = liveConfig.admin

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const stamp = Date.now().toString(36)
const anonClient = createClient(url, publishableKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
})
const roleSessions = new Map<string, { client: SupabaseClient; user: { id: string } }>()
qaHarness.client = anonClient

function computeBookingWindow() {
  const candidate = new Date(Date.now() + 20 * 60_000)
  candidate.setUTCSeconds(0, 0)
  const start = new Date(Math.ceil(candidate.getTime() / 300_000) * 300_000)
  const end = new Date(start.getTime() + 60 * 60_000)
  if (end.getUTCDate() !== start.getUTCDate()) {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60_000)
    tomorrow.setUTCHours(10, 0, 0, 0)
    return {
      start: tomorrow,
      end: new Date(tomorrow.getTime() + 60 * 60_000),
      classroomStartTestable: false,
    }
  }
  return { start, end, classroomStartTestable: true }
}

const bookingWindow = computeBookingWindow()
const bookingDay = bookingWindow.start.getUTCDay()
const bookingEndDay = bookingWindow.end.getUTCDay()
const tomorrow = new Date(bookingWindow.start.getTime() + 24 * 60 * 60_000)
const tomorrowDay = tomorrow.getUTCDay()

const tutorFullName = 'QA Tutor'
const tutorHeadline = 'Patient mathematics and science tutor for school and college students'
const tutorBio =
  'I am an automated live-QA tutor account. I teach mathematics and science with worked examples, weekly practice, and clear feedback so students can see their own progress between sessions.'
const tutorMethodology =
  'Each session starts with a short diagnostic, then guided practice, then an independent task. Families receive a written summary and a small practice plan after every lesson.'

const baseFilters: DirectoryFilters = {
  query: 'QA Tutor',
  subjectId: '',
  educationLevelId: '',
  mode: '',
  minPrice: '',
  maxPrice: '',
  minExperience: '',
  minRating: '',
  city: '',
  dayOfWeek: '',
  sort: 'rating',
  page: 1,
}

let subjectId = ''
let subjectName = ''
let levelId = ''
let levelName = ''
let modeId = ''
let certificateId = ''
let certificatePath = ''
let bookingId = ''
let tomorrowBookingId = ''
let conversationId = ''
let materialId = ''
let materialPath = ''
let assignmentId = ''
let submissionId = ''
let reportId = ''
let reviewId = ''

const service = createClient(url, secretKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
})

function unwrap<T>(
  result: { data: T; error: { message: string } | null },
  context: string,
): T {
  if (result.error) throw new Error(`${context}: ${result.error.message}`)
  return result.data
}

async function run(
  query: PromiseLike<{ error: { message: string } | null }>,
  context: string,
) {
  const { error } = await query
  if (error) throw new Error(`${context}: ${error.message}`)
}

async function waitForCondition(condition: () => boolean, timeoutMs: number) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (condition()) return true
    await new Promise((resolve) => setTimeout(resolve, 150))
  }
  return condition()
}

async function useSession(credentials: Credentials) {
  const existing = roleSessions.get(credentials.email)
  if (existing) {
    qaHarness.client = existing.client
    return existing.user
  }

  const client = createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  })
  const { data, error } = await client.auth.signInWithPassword({
    email: credentials.email,
    password: credentials.password,
  })
  if (error) throw error
  if (!data.user) throw new Error('Sign-in did not return a user.')
  roleSessions.set(credentials.email, { client, user: data.user })
  qaHarness.client = client
  return data.user
}

async function signOut() {
  // Selecting the anonymous client is a true signed-out state without
  // revoking the cached role sessions used later in the journey.
  qaHarness.client = anonClient
}

function activeClient() {
  if (!qaHarness.client) throw new Error('No live QA role is selected.')
  return qaHarness.client
}

async function expectFailure(call: () => Promise<unknown>, pattern: RegExp) {
  let failure: unknown = null
  try {
    await call()
  } catch (error) {
    failure = error
  }
  expect(failure, 'expected the live call to be rejected').toBeTruthy()
  const message =
    failure instanceof Error
      ? failure.message
      : typeof failure === 'object' && failure && 'message' in failure
        ? String((failure as { message: unknown }).message)
        : String(failure)
  expect(message).toMatch(pattern)
}

function pdfFile() {
  return new File(
    [new TextEncoder().encode('%PDF-1.4\n% TutorConnect live QA certificate\n%%EOF')],
    `qa-certificate-${stamp}.pdf`,
    { type: 'application/pdf' },
  )
}

function pngFile() {
  const base64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
  return new File([bytes], `qa-avatar-${stamp}.png`, { type: 'image/png' })
}

function textFile(name: string, content: string) {
  return new File([content], name, { type: 'text/plain' })
}

async function resetQaArtifacts() {
  const bookingRows = unwrap(
    await service
      .from('bookings')
      .select('id')
      .or(`student_id.eq.${student.id},tutor_id.eq.${tutor.id}`),
    'load prior QA bookings',
  ) as { id: string }[]
  const bookingIds = bookingRows.map((row) => row.id)

  if (bookingIds.length > 0) {
    await run(
      service.from('classrooms').delete().in('booking_id', bookingIds),
      'delete prior QA classrooms',
    )
    await run(
      service.from('booking_events').delete().in('booking_id', bookingIds),
      'delete prior QA booking events',
    )
  }

  const assignmentRows = unwrap(
    await service
      .from('assignments')
      .select('id')
      .or(`tutor_id.eq.${tutor.id},student_id.eq.${student.id}`),
    'load prior QA assignments',
  ) as { id: string }[]
  const assignmentIds = assignmentRows.map((row) => row.id)
  if (assignmentIds.length > 0) {
    await run(
      service.from('assignment_submissions').delete().in('assignment_id', assignmentIds),
      'delete prior QA submissions',
    )
    await run(
      service.from('assignments').delete().in('id', assignmentIds),
      'delete prior QA assignments',
    )
  }

  const materialRows = unwrap(
    await service.from('learning_materials').select('id,storage_path').eq('tutor_id', tutor.id),
    'load prior QA materials',
  ) as { id: string; storage_path: string }[]
  const materialIds = materialRows.map((row) => row.id)
  if (materialRows.length > 0) {
    await run(
      service.storage.from('materials').remove(materialRows.map((row) => row.storage_path)),
      'delete prior QA material files',
    )
    await run(
      service.from('student_materials').delete().in('material_id', materialIds),
      'delete prior QA material shares',
    )
    await run(
      service.from('learning_materials').delete().in('id', materialIds),
      'delete prior QA materials',
    )
  }
  await run(
    service.from('student_materials').delete().eq('student_id', student.id),
    'delete prior QA shares',
  )

  await run(
    service.from('progress_records').delete().eq('student_id', student.id),
    'delete prior QA progress records',
  )
  await run(
    service.from('reviews').delete().eq('student_id', student.id),
    'delete prior QA reviews',
  )

  const conversationRows = unwrap(
    await service
      .from('conversations')
      .select('id')
      .or(`student_id.eq.${student.id},tutor_id.eq.${tutor.id}`),
    'load prior QA conversations',
  ) as { id: string }[]
  const conversationIds = conversationRows.map((row) => row.id)
  if (conversationIds.length > 0) {
    await run(
      service.from('messages').delete().in('conversation_id', conversationIds),
      'delete prior QA messages',
    )
    await run(
      service.from('conversation_participants').delete().in('conversation_id', conversationIds),
      'delete prior QA conversation participants',
    )
    await run(
      service.from('conversations').delete().in('id', conversationIds),
      'delete prior QA conversations',
    )
  }

  if (bookingIds.length > 0) {
    await run(
      service.from('bookings').delete().in('id', bookingIds),
      'delete prior QA bookings',
    )
  }

  await run(
    service
      .from('favourites')
      .delete()
      .or(`student_id.eq.${student.id},tutor_id.eq.${tutor.id}`),
    'delete prior QA favourites',
  )
  await run(
    service.from('content_reports').delete().eq('reporter_id', student.id),
    'delete prior QA reports',
  )
  await run(
    service.from('notifications').delete().in('user_id', [student.id, tutor.id]),
    'delete prior QA notifications',
  )

  const certificateRows = unwrap(
    await service
      .from('tutor_certificates')
      .select('id,storage_path')
      .eq('tutor_id', tutor.id),
    'load prior QA certificates',
  ) as { id: string; storage_path: string }[]
  if (certificateRows.length > 0) {
    await run(
      service.storage.from('certificates').remove(certificateRows.map((row) => row.storage_path)),
      'delete prior QA certificate files',
    )
    await run(
      service.from('tutor_certificates').delete().eq('tutor_id', tutor.id),
      'delete prior QA certificates',
    )
  }

  const avatarRows = unwrap(
    await service.storage.from('avatars').list(tutor.id),
    'list prior QA avatars',
  ) as { name: string }[]
  if (avatarRows.length > 0) {
    await run(
      service.storage.from('avatars').remove(avatarRows.map((row) => `${tutor.id}/${row.name}`)),
      'delete prior QA avatar files',
    )
  }

  await run(
    service.from('tutor_qualifications').delete().eq('tutor_id', tutor.id),
    'delete prior QA qualifications',
  )
  await run(
    service.from('tutor_unavailability').delete().eq('tutor_id', tutor.id),
    'delete prior QA unavailability',
  )
  await run(
    service.from('tutor_availability').delete().eq('tutor_id', tutor.id),
    'delete prior QA availability',
  )
  await run(
    service.from('teaching_modes').delete().eq('tutor_id', tutor.id),
    'delete prior QA teaching modes',
  )
  await run(
    service.from('tutor_subjects').delete().eq('tutor_id', tutor.id),
    'delete prior QA subjects',
  )
  await run(
    service.from('tutor_service_areas').delete().eq('tutor_id', tutor.id),
    'delete prior QA service areas',
  )
  await run(
    service.from('tutor_verification').delete().eq('tutor_id', tutor.id),
    'delete prior QA verification',
  )
  await run(
    service
      .from('tutor_profiles')
      .update({
        headline: null,
        bio: null,
        teaching_methodology: null,
        experience_years: 0,
        is_published: false,
        verification_status: 'draft',
        profile_completion_pct: 0,
      })
      .eq('user_id', tutor.id),
    'reset prior QA tutor profile',
  )
}

// ---------------------------------------------------------------------------
// Live QA journey
// ---------------------------------------------------------------------------

describe('live Supabase marketplace journey', () => {
  beforeAll(async () => {
    await resetQaArtifacts()
  }, 180_000)

  afterAll(async () => {
    try {
      if (process.env.QA_KEEP_PUBLISHED !== '1') {
        await service
          .from('tutor_profiles')
          .update({ is_published: false })
          .eq('user_id', tutor.id)
      }
    } finally {
      await signOut()
      for (const session of roleSessions.values()) {
        await session.client.auth.signOut()
      }
      await service.auth.signOut()
    }
  })

  test('anonymous visitors see the catalogue but no private data', async () => {
    const anon = anonClient

    const subjects = await anon.from('subjects').select('id,name').eq('is_active', true).limit(3)
    expect(subjects.error).toBeNull()
    expect(subjects.data?.length ?? 0).toBeGreaterThan(0)

    const levels = await anon
      .from('education_levels')
      .select('id,name')
      .eq('is_active', true)
      .order('sort_order')
      .limit(3)
    expect(levels.error).toBeNull()
    expect(levels.data?.length ?? 0).toBeGreaterThan(0)

    const hiddenTutors = await anon.rpc('search_tutors', {
      p_query: 'QA Tutor',
      p_page: 1,
      p_page_size: 9,
      p_sort: 'rating',
    })
    expect(hiddenTutors.error).toBeNull()
    expect(hiddenTutors.data ?? []).toHaveLength(0)

    // Public profiles are readable only for verified, published, active
    // tutors. Private student, pending tutor, and admin profiles must stay hidden.
    const publishedRows = unwrap(
      await service
        .from('tutor_profiles')
        .select('user_id')
        .eq('verification_status', 'verified')
        .eq('is_published', true),
      'published tutor lookup',
    )
    const publishedIds = publishedRows.map((row) => row.user_id)
    const activePublishedIds = new Set<string>()
    if (publishedIds.length > 0) {
      const activeRows = unwrap(
        await service.from('profiles').select('id').in('id', publishedIds).eq('account_status', 'active'),
        'active published profile lookup',
      )
      for (const row of activeRows) activePublishedIds.add(row.id)
    }

    const profiles = await anon.from('profiles').select('id, full_name').limit(100)
    expect(profiles.error).toBeNull()
    const visibleProfileIds = (profiles.data ?? []).map((row) => row.id)
    expect(visibleProfileIds).not.toContain(student.id)
    expect(visibleProfileIds).not.toContain(tutor.id)
    for (const id of visibleProfileIds) {
      expect(activePublishedIds.has(id), `unexpected public profile ${id}`).toBe(true)
    }

    const deniedBookings = await anon.from('bookings').select('id').limit(1)
    expect(deniedBookings.error?.code).toBe('42501')

    const deniedMessages = await anon.from('messages').select('id').limit(1)
    expect(deniedMessages.error?.code).toBe('42501')
  })

  test('real admin, student, and tutor accounts sign in with their roles', async () => {
    const studentUser = await useSession(student)
    expect(studentUser.id).toBe(student.id)
    const studentRole = await activeClient()
      .from('user_roles')
      .select('role')
      .eq('user_id', student.id)
      .maybeSingle()
    expect(studentRole.error).toBeNull()
    expect(studentRole.data?.role).toBe('student')

    const tutorUser = await useSession(tutor)
    expect(tutorUser.id).toBe(tutor.id)
    const tutorRole = await activeClient()
      .from('user_roles')
      .select('role')
      .eq('user_id', tutor.id)
      .maybeSingle()
    expect(tutorRole.error).toBeNull()
    expect(tutorRole.data?.role).toBe('tutor')

    const adminUser = await useSession(adminCreds)
    adminCreds.id = adminUser.id
    const adminRole = await activeClient()
      .from('user_roles')
      .select('role')
      .eq('user_id', adminUser.id)
      .maybeSingle()
    expect(adminRole.error).toBeNull()
    expect(adminRole.data?.role).toBe('admin')

    await useSession(student)
    await expectFailure(() => admin.fetchAdminStats(), /administrator|permission|denied/i)
  })

  test('tutor completes the profile, availability, certificate, and verification request', async () => {
    await useSession(tutor)

    const catalogue = await marketplace.fetchCatalog()
    expect(catalogue.subjects.length).toBeGreaterThan(0)
    expect(catalogue.levels.length).toBeGreaterThan(0)
    subjectId = catalogue.subjects[0].id
    subjectName = catalogue.subjects[0].name
    levelId = catalogue.levels[0].id
    levelName = catalogue.levels[0].name

    await marketplace.updateProfileBasics(tutor.id, {
      full_name: tutorFullName,
      city: 'Kathmandu',
      area: 'Baneshwor',
      timezone: 'UTC',
    })

    await marketplace.updateTutorProfile(tutor.id, {
      headline: tutorHeadline,
      bio: tutorBio,
      teaching_methodology: tutorMethodology,
      experience_years: 5,
      intro_video_url: null,
    })

    await marketplace.saveQualification(tutor.id, {
      institution: 'Live QA University',
      qualification: 'Master of Education',
      field_of_study: 'Mathematics',
      start_year: 2018,
      end_year: 2020,
      description: 'Automated live-QA qualification record.',
    })

    const tutorSubjectId = await marketplace.addTutorSubject(tutor.id, subjectId)
    expect(tutorSubjectId).toBeTruthy()
    await marketplace.saveSubjectLevels(tutorSubjectId as string, [levelId])

    await marketplace.saveTeachingMode(tutor.id, 'online', {
      is_enabled: true,
      hourly_rate: 1200,
      default_duration_minutes: 60,
      min_duration_minutes: 30,
      max_duration_minutes: 180,
      duration_step_minutes: 30,
      online_description: 'Live online sessions with a shared whiteboard and recorded notes.',
      max_students_per_session: 1,
      travel_available: false,
      student_visits: false,
      external_meeting_allowed: true,
      max_travel_km: null,
      travel_fee: 0,
      service_area_notes: null,
    })

    let workspace = await marketplace.fetchTutorWorkspace(tutor.id)
    const onlineMode = workspace.modes.find((mode) => mode.mode === 'online')
    expect(onlineMode?.is_enabled).toBe(true)
    expect(onlineMode?.hourly_rate).toBe(1200)
    expect(onlineMode?.id).toBeTruthy()
    modeId = onlineMode?.id as string

    for (const day of new Set([bookingDay, bookingEndDay, tomorrowDay])) {
      await marketplace.addAvailabilitySlot(tutor.id, {
        teaching_mode_id: modeId,
        day_of_week: day,
        start_time: '00:00',
        end_time: '23:59',
        timezone: 'UTC',
      })
    }

    const disposableDay = (bookingDay + 2) % 7
    await marketplace.addAvailabilitySlot(tutor.id, {
      teaching_mode_id: modeId,
      day_of_week: disposableDay,
      start_time: '06:00',
      end_time: '07:00',
      timezone: 'UTC',
    })
    workspace = await marketplace.fetchTutorWorkspace(tutor.id)
    const disposable = workspace.availability.find(
      (slot) => slot.day_of_week === disposableDay && slot.start_time.startsWith('06:00'),
    )
    expect(disposable).toBeTruthy()
    await marketplace.deleteAvailabilitySlot(tutor.id, disposable?.id as string)

    const avatarUrl = await marketplace.uploadAvatar(tutor.id, pngFile())
    expect(avatarUrl).toContain('/storage/v1/object/public/avatars/')
    await marketplace.saveAvatarUrl(tutor.id, avatarUrl)
    const avatarResponse = await fetch(avatarUrl)
    expect(avatarResponse.status).toBe(200)

    certificatePath = await marketplace.uploadCertificateFile(tutor.id, pdfFile())
    await marketplace.saveCertificate(tutor.id, {
      title: 'Live QA teaching certificate',
      issuer: 'TutorConnect QA',
      issued_at: '2024-01-15',
      storage_path: certificatePath,
      file_name: 'qa-certificate.pdf',
      mime_type: 'application/pdf',
      size_bytes: pdfFile().size,
    })

    workspace = await marketplace.fetchTutorWorkspace(tutor.id)
    expect(workspace.qualificationRows.length).toBeGreaterThan(0)
    expect(workspace.subjects.some((subject) => subject.subject_id === subjectId)).toBe(true)
    expect(workspace.certificates.length).toBeGreaterThan(0)
    certificateId = workspace.certificates[0].id
    expect(workspace.tutor.profile_completion_pct).toBe(100)

    const submitted = await marketplace.submitTutorVerification()
    expect(submitted).toBe('pending')

    workspace = await marketplace.fetchTutorWorkspace(tutor.id)
    expect(workspace.tutor.verification_status).toBe('pending')
    expect(workspace.verification.submitted_at).toBeTruthy()
  })

  test('administrator verifies the certificate and approves the tutor', async () => {
    await useSession(adminCreds)

    const stats = await admin.fetchAdminStats()
    expect(Number(stats.total_users)).toBeGreaterThanOrEqual(3)

    const queue = await admin.fetchAdminVerifications({
      status: 'pending',
      search: tutorFullName,
    })
    expect(queue.rows.some((row) => row.tutor_id === tutor.id)).toBe(true)

    const credentials = await admin.fetchTutorCredentials(tutor.id)
    expect(credentials.qualifications.length).toBeGreaterThan(0)
    expect(credentials.certificates.some((certificate) => certificate.id === certificateId)).toBe(
      true,
    )

    const verified = await admin.setCertificateVerification(certificateId, true)
    expect(verified).toBe(true)

    await admin.reviewTutorVerification(tutor.id, 'approve')

    const afterApproval = await admin.fetchAdminVerifications({
      status: 'verified',
      search: tutorFullName,
    })
    expect(afterApproval.rows.some((row) => row.tutor_id === tutor.id)).toBe(true)

    const audit = await admin.fetchAdminAudit({ pageSize: 50 })
    expect(audit.rows.length).toBeGreaterThan(0)
  })

  test('published tutor appears in the public directory with verified credentials', async () => {
    await useSession(tutor)
    const published = await marketplace.setTutorPublished(true)
    expect(published).toBe(true)

    const workspace = await marketplace.fetchTutorWorkspace(tutor.id)
    expect(workspace.tutor.is_published).toBe(true)
    expect(workspace.tutor.verification_status).toBe('verified')

    await signOut()

    const directory = await marketplace.searchTutors(baseFilters)
    expect(directory.total).toBeGreaterThanOrEqual(1)
    const card = directory.tutors.find((row) => row.tutor_id === tutor.id)
    expect(card).toBeTruthy()
    expect(card?.headline).toBe(tutorHeadline)
    expect(card?.modes).toContain('online')
    expect(card?.subjects).toContain(subjectName)

    const filtered = await marketplace.searchTutors({
      ...baseFilters,
      subjectId,
      educationLevelId: levelId,
      mode: 'online',
      city: 'Kathmandu',
      dayOfWeek: String(bookingDay),
    })
    expect(filtered.tutors.some((row) => row.tutor_id === tutor.id)).toBe(true)

    const profile = await marketplace.fetchTutorProfile(tutor.id)
    expect(profile).toBeTruthy()
    expect(profile?.full_name).toBe(tutorFullName)
    expect(profile?.qualifications.length).toBeGreaterThan(0)
    expect(profile?.subjects.some((subject) => subject.name === subjectName)).toBe(true)
    expect(profile?.subjects[0]?.levels.some((level) => level.name === levelName)).toBe(true)
    expect(profile?.verified_certificates.some((certificate) => certificate.id === certificateId)).toBe(
      true,
    )
    expect(profile?.modes.some((mode) => mode.mode === 'online' && mode.hourly_rate === 1200)).toBe(
      true,
    )
    expect(profile?.availability.length).toBeGreaterThan(0)
  })

  test('student and tutor exchange realtime text and a private attachment', async () => {
    await useSession(student)
    await marketplace.addFavourite(student.id, tutor.id)
    expect(await marketplace.fetchFavouriteTutorIds(student.id)).toContain(tutor.id)
    await marketplace.removeFavourite(student.id, tutor.id)
    expect(await marketplace.fetchFavouriteTutorIds(student.id)).not.toContain(tutor.id)

    conversationId = await messaging.getOrCreateConversation(tutor.id)
    expect(conversationId).toBeTruthy()
    await messaging.sendTextMessage(
      conversationId,
      student.id,
      `Live QA hello ${stamp}: could we plan the first session?`,
    )

    const forgedTimestamp = new Date(Date.now() - 30 * 24 * 60 * 60_000).toISOString()
    const storedTimestamp = unwrap(
      await activeClient()
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: student.id,
          content: `Live QA forged timestamp ${stamp}`,
          message_type: 'text',
          created_at: forgedTimestamp,
          read_at: forgedTimestamp,
        })
        .select('created_at, read_at')
        .single(),
      'insert QA message with forged timestamps',
    ) as { created_at: string; read_at: string | null }
    expect(new Date(storedTimestamp.created_at).getTime()).toBeGreaterThan(Date.now() - 60_000)
    expect(new Date(storedTimestamp.created_at).getTime()).toBeLessThanOrEqual(Date.now() + 5_000)
    expect(storedTimestamp.read_at).toBeNull()

    await useSession(tutor)
    const messageNotification = unwrap(
      await service
        .from('notifications')
        .select('href')
        .eq('user_id', tutor.id)
        .eq('type', 'new_message')
        .eq('entity_type', 'conversation')
        .eq('entity_id', conversationId)
        .maybeSingle(),
      'load the new-message QA notification',
    ) as { href: string } | null
    expect(messageNotification?.href).toBe(`/messages?conversation=${conversationId}`)
    const tutorConversations = await messaging.fetchConversations()
    const tutorConversation = tutorConversations.find(
      (conversation) => conversation.conversation_id === conversationId,
    )
    expect(tutorConversation).toBeTruthy()
    expect(tutorConversation?.unread_count).toBeGreaterThanOrEqual(1)
    await messaging.markConversationRead(conversationId)
    await messaging.sendTextMessage(
      conversationId,
      tutor.id,
      `Live QA reply ${stamp}: yes, share your preferred time.`,
    )

    await useSession(student)
    const readConversation = await messaging.fetchConversation(conversationId)
    expect(readConversation?.student_id).toBe(student.id)
    const messages = await messaging.fetchMessages(conversationId)
    expect(messages.some((message) => message.content?.includes('Live QA reply'))).toBe(true)
    expect(await messaging.fetchUnreadMessageCount()).toBeGreaterThanOrEqual(1)
    await messaging.markConversationRead(conversationId)
    expect(await messaging.fetchUnreadMessageCount()).toBe(0)

    const attachmentPath = await messaging.uploadMessageAttachment(
      conversationId,
      pdfFile(),
    )
    expect(attachmentPath.startsWith(`${conversationId}/`)).toBe(true)
    await messaging.sendAttachmentMessage(
      conversationId,
      student.id,
      pdfFile(),
      attachmentPath,
      'Live QA attachment',
    )
    await messaging.markConversationRead(conversationId)

    await useSession(tutor)
    const tutorMessages = await messaging.fetchMessages(conversationId)
    const attachment = tutorMessages.find((message) => message.attachment_path === attachmentPath)
    expect(attachment?.attachment_name).toMatch(/qa-certificate-/)
    const signed = await messaging.createAttachmentUrl(attachmentPath)
    expect((await fetch(signed)).status).toBe(200)

    // Realtime: the signed-in student client must receive a later tutor insert.
    const realtimeClient = roleSessions.get(student.email)?.client
    if (!realtimeClient) throw new Error('The student client is not signed in.')

    let channel: ReturnType<SupabaseClient['channel']> | null = null
    try {
      let subscribedResolve: () => void = () => {}
      let subscribedReject: (error: Error) => void = () => {}
      const subscribed = new Promise<void>((resolve, reject) => {
        subscribedResolve = resolve
        subscribedReject = reject
      })

      let receivedContent: string | null = null
      channel = realtimeClient
        .channel(`qa-messages-${stamp}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
          },
          (payload) => {
            const row = payload.new as { content: string | null }
            if (row.content?.includes('Live QA realtime')) receivedContent = row.content
          },
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') subscribedResolve()
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            subscribedReject(new Error(`Realtime channel failed: ${status}`))
          }
        })

      await subscribed
      // Give Realtime a moment to finish authorizing the joined channel. If a
      // probe lands before the server-side subscription is active, send
      // another until the same 30-second delivery window expires.
      await new Promise((resolve) => setTimeout(resolve, 2_000))
      const deadline = Date.now() + 30_000
      for (let attempt = 1; attempt <= 5 && !receivedContent && Date.now() < deadline; attempt++) {
        await useSession(tutor)
        await messaging.sendTextMessage(
          conversationId,
          tutor.id,
          `Live QA realtime ${stamp}: delivery probe ${attempt}.`,
        )
        await waitForCondition(
          () => receivedContent !== null,
          Math.min(7_000, Math.max(deadline - Date.now(), 0)),
        )
      }
      expect(receivedContent, 'Realtime message was not received within 30 seconds.').toContain(
        'Live QA realtime',
      )
    } finally {
      if (channel) await realtimeClient.removeChannel(channel)
    }
  })

  test('booking, conflict guard, classroom, completion, review, and stats', async () => {
    await useSession(student)
    expect(bookingWindow.start.getTime()).toBeGreaterThan(Date.now())

    bookingId = await bookings.createBooking({
      tutorId: tutor.id,
      teachingModeId: modeId,
      subjectId,
      educationLevelId: levelId,
      startsAt: bookingWindow.start.toISOString(),
      durationMinutes: 60,
      locationType: 'online',
      locationText: null,
      studentNotes: 'Live QA booking request.',
    })
    expect(bookingId).toBeTruthy()

    await expectFailure(
      () =>
        bookings.createBooking({
          tutorId: tutor.id,
          teachingModeId: modeId,
          subjectId,
          educationLevelId: levelId,
          startsAt: bookingWindow.start.toISOString(),
          durationMinutes: 60,
          locationType: 'online',
          locationText: null,
          studentNotes: 'Duplicate live QA booking request.',
        }),
      /already has an active booking|no longer available/i,
    )

    await expectFailure(
      () => bookings.respondToBooking(bookingId, 'accept'),
      /only the booked tutor/i,
    )

    const pending = await bookings.fetchBooking(bookingId)
    expect(pending?.status).toBe('pending')
    expect(pending?.total_price).toBe(1200)
    expect(pending?.teaching_mode).toBe('online')

    await useSession(tutor)
    const tutorBookings = await bookings.fetchTutorBookings(tutor.id)
    expect(tutorBookings.some((row) => row.id === bookingId)).toBe(true)
    await bookings.respondToBooking(bookingId, 'accept')
    expect((await bookings.fetchBooking(bookingId))?.status).toBe('accepted')

    await expectFailure(
      () =>
        bookings.requestReschedule({
          bookingId,
          proposedStartsAt: new Date(Date.now() + 400 * 24 * 60 * 60_000).toISOString(),
          proposedDurationMinutes: 60,
          reason: 'Live QA booking-window check.',
        }),
      /reschedules can be requested up to \d+ days ahead/i,
    )

    await useSession(adminCreds)
    const currentSettings = await admin.fetchAdminSettings()
    const currentBookingWindow = currentSettings.find(
      (setting) => setting.key === 'booking_window_days',
    )
    if (!currentBookingWindow) throw new Error('The booking-window setting is missing.')
    const originalWindowDays = Number(currentBookingWindow.value)
    expect(Number.isInteger(originalWindowDays)).toBe(true)

    const proposalStartsAt = new Date(Date.now() + 56 * 24 * 60 * 60_000).toISOString()
    let rescheduleRequestId = ''
    try {
      await admin.updateSetting(
        'booking_window_days',
        60,
        currentBookingWindow.is_public,
        null,
      )
      await useSession(tutor)
      await bookings.requestReschedule({
        bookingId,
        proposedStartsAt: proposalStartsAt,
        proposedDurationMinutes: 60,
        reason: 'Live QA pending reschedule for the acceptance-window check.',
      })
      const pendingReschedules = unwrap(
        await service
          .from('booking_reschedule_requests')
          .select('id')
          .eq('booking_id', bookingId)
          .eq('status', 'pending'),
        'load pending QA reschedule request',
      ) as { id: string }[]
      expect(pendingReschedules).toHaveLength(1)
      rescheduleRequestId = pendingReschedules[0].id

      await useSession(adminCreds)
      await admin.updateSetting(
        'booking_window_days',
        30,
        currentBookingWindow.is_public,
        null,
      )
      await useSession(student)
      await expectFailure(
        () => bookings.respondToReschedule(rescheduleRequestId, 'accept'),
        /reschedules can be accepted up to 30 days ahead/i,
      )
    } finally {
      await useSession(adminCreds)
      await admin.updateSetting(
        'booking_window_days',
        originalWindowDays,
        currentBookingWindow.is_public,
        null,
      )
    }

    if (rescheduleRequestId) {
      await useSession(student)
      await bookings.respondToReschedule(rescheduleRequestId, 'reject')
      const answeredReschedules = unwrap(
        await service
          .from('booking_reschedule_requests')
          .select('status')
          .eq('id', rescheduleRequestId)
          .single(),
        'verify rejected QA reschedule request',
      ) as { status: string }
      expect(answeredReschedules.status).toBe('rejected')
    }

    await useSession(tutor)
    const dashboard = await bookings.fetchTutorDashboard()
    expect(Number(dashboard.pending_bookings ?? 0)).toBeGreaterThanOrEqual(0)

    await expectFailure(
      () => classroom.setClassroomLink(bookingId, 'http://insecure.example.com/room'),
      /secure https/i,
    )
    await classroom.setClassroomLink(bookingId, `https://meet.example.com/live-qa-${stamp}`)
    const classroomContext = await classroom.fetchClassroomContext(bookingId)
    expect(classroomContext?.classroom?.provider).toBe('external')
    expect(classroomContext?.classroom?.room_url).toContain('https://meet.example.com/')
    expect(classroomContext?.participants.length).toBe(2)

    if (bookingWindow.classroomStartTestable) {
      await expect(classroom.startClassroom(bookingId)).resolves.toBe('live')
      await expect(classroom.endClassroom(bookingId)).resolves.toBe('ended')
    } else {
      console.info('Skipped start/end classroom assertions: the QA slot is outside the 30-minute window.')
    }

    await expectFailure(
      () => bookings.completeBooking(bookingId),
      /before it starts/i,
    )

    // QA fixture: move the accepted session into the past so completion and
    // review can be exercised without waiting an hour. This is the only place
    // the suite writes through the service role outside cleanup.
    const past = new Date(Date.now() - 70 * 60_000)
    const pastEnd = new Date(Date.now() - 10 * 60_000)
    await run(
      service
        .from('bookings')
        .update({ starts_at: past.toISOString(), ends_at: pastEnd.toISOString() })
        .eq('id', bookingId),
      'shift QA booking into the past',
    )

    await bookings.completeBooking(bookingId)
    expect((await bookings.fetchBooking(bookingId))?.status).toBe('completed')

    await useSession(student)
    await learning.submitReview(bookingId, 5, `Live QA review ${stamp}: clear and well prepared.`)
    const reviews = await marketplace.fetchTutorReviews(tutor.id)
    expect(reviews.reviews.some((review) => review.rating === 5)).toBe(true)
    reviewId = reviews.reviews.find((review) => review.rating === 5)?.review_id ?? ''

    const profile = await marketplace.fetchTutorProfile(tutor.id)
    expect(profile?.average_rating).toBe(5)
    expect(profile?.review_count).toBeGreaterThanOrEqual(1)
    expect(profile?.completed_sessions).toBeGreaterThanOrEqual(1)

    const notifications = await bookings.fetchNotifications(50)
    expect(
      notifications.some((notification) => /meeting link|accepted|completed/i.test(notification.title)),
    ).toBe(true)

    const expiredBookingId = await bookings.createBooking({
      tutorId: tutor.id,
      teachingModeId: modeId,
      subjectId,
      educationLevelId: levelId,
      startsAt: tomorrow.toISOString(),
      durationMinutes: 60,
      locationType: 'online',
      locationText: null,
      studentNotes: 'Live QA expired booking path.',
    })
    await run(
      service
        .from('bookings')
        .update({ expires_at: new Date(Date.now() - 60_000).toISOString() })
        .eq('id', expiredBookingId),
      'expire QA booking request',
    )
    await useSession(tutor)
    await expect(bookings.respondToBooking(expiredBookingId, 'accept')).resolves.toBe('cancelled')
    expect((await bookings.fetchBooking(expiredBookingId))?.status).toBe('cancelled')

    await useSession(student)
    // A second request is rejected by the tutor, covering the decline path.
    tomorrowBookingId = await bookings.createBooking({
      tutorId: tutor.id,
      teachingModeId: modeId,
      subjectId,
      educationLevelId: levelId,
      startsAt: tomorrow.toISOString(),
      durationMinutes: 60,
      locationType: 'online',
      locationText: null,
      studentNotes: 'Live QA decline path.',
    })
    await useSession(tutor)
    await bookings.respondToBooking(
      tomorrowBookingId,
      'reject',
      'Live QA decline path.',
    )
    await useSession(student)
    expect((await bookings.fetchBooking(tomorrowBookingId))?.status).toBe('rejected')
  })

  test('materials, assignments, grading, progress, and submission storage work for the pair', async () => {
    await useSession(tutor)
    materialId = await learning.createMaterial(tutor.id, {
      title: `Live QA study notes ${stamp}`,
      description: 'Automated live-QA material.',
      materialType: 'note',
      visibility: 'specific',
      subjectId,
      bookingId,
      file: textFile('qa-notes.txt', 'Live QA material content.'),
    })
    materialPath = (await learning.fetchTutorMaterials(tutor.id)).find(
      (material) => material.id === materialId,
    )?.storage_path as string
    expect(materialPath).toContain(tutor.id)
    await learning.shareMaterialWithStudents(materialId, tutor.id, [student.id])

    await learning.createAssignment({
      tutorId: tutor.id,
      studentId: student.id,
      bookingId,
      subjectId,
      title: `Live QA assignment ${stamp}`,
      description: 'Complete the practice set.',
      instructions: 'Show every step and upload your working.',
      dueAt: new Date(Date.now() + 48 * 60 * 60_000).toISOString(),
      status: 'published',
    })

    const tutorAssignments = await learning.fetchTutorAssignments(tutor.id)
    const assignment = tutorAssignments.find((row) => row.title.includes(stamp))
    expect(assignment).toBeTruthy()
    assignmentId = assignment?.id as string

    await useSession(student)
    const studentMaterials = await learning.fetchStudentMaterials()
    const sharedMaterial = studentMaterials.find((material) => material.id === materialId)
    expect(sharedMaterial).toBeTruthy()
    const materialUrl = await learning.createMaterialUrl(sharedMaterial?.storage_path as string)
    expect((await fetch(materialUrl)).status).toBe(200)

    const studentAssignments = await learning.fetchStudentAssignments()
    expect(studentAssignments.some((row) => row.id === assignmentId)).toBe(true)

    const uploadPath = await learning.uploadSubmissionFile(
      student.id,
      assignmentId,
      textFile('qa-submission.txt', 'Live QA submitted working.'),
    )
    expect(uploadPath.startsWith(`${student.id}/${assignmentId}/`)).toBe(true)
    await learning.submitAssignment(
      assignmentId,
      student.id,
      'Live QA answer: the derivative is 2x.',
      uploadPath,
    )

    const submittedUrl = await learning.createSubmissionUrl(uploadPath)
    expect((await fetch(submittedUrl)).status).toBe(200)

    await useSession(tutor)
    const afterSubmit = await learning.fetchTutorAssignments(tutor.id)
    const gradedTarget = afterSubmit.find((row) => row.id === assignmentId)
    expect(gradedTarget?.submission?.status).toBe('submitted')
    submissionId = gradedTarget?.submission?.id as string
    await learning.gradeSubmission(submissionId, {
      score: 92,
      feedback: 'Live QA grade: accurate method and clear working.',
      status: 'graded',
    })

    await learning.createProgressRecord({
      tutorId: tutor.id,
      studentId: student.id,
      bookingId,
      subjectId,
      recordedOn: new Date().toISOString().slice(0, 10),
      topicsCovered: 'Live QA topic',
      lessonSummary: 'Reviewed the practice set and corrected one sign error.',
      strengths: 'Clear method.',
      areasForImprovement: 'Check signs before simplifying.',
      homework: 'Finish the next practice set.',
      assessmentSummary: '92 percent on the live QA task.',
      tutorComments: 'Good progress.',
    })

    await useSession(student)
    const graded = (await learning.fetchStudentAssignments()).find((row) => row.id === assignmentId)
    expect(graded?.submission?.status).toBe('graded')
    expect(graded?.submission?.score).toBe(92)
    const progress = await learning.fetchProgressRecords({ studentId: student.id })
    expect(progress.some((row) => row.booking_id === bookingId)).toBe(true)

    await expectFailure(
      async () => {
        const { error } = await activeClient().from('learning_materials').insert({
          tutor_id: student.id,
          title: 'RLS probe',
          material_type: 'note',
          storage_path: 'probe',
          file_name: 'probe.txt',
          mime_type: 'text/plain',
          size_bytes: 1,
          visibility: 'private',
        })
        if (error) throw new Error(error.message)
      },
      /row-level security|permission|violates/i,
    )
  })

  test('administrator screens, resolves a report, and moderates the review', async () => {
    await useSession(student)
    await learning.createReport({
      targetType: 'profile',
      targetId: tutor.id,
      reason: `Live QA report ${stamp}`,
      details: 'Automated report used to exercise the admin resolution flow.',
    })

    await useSession(adminCreds)
    const reports = await admin.fetchAdminReports({ status: 'open', pageSize: 50 })
    const report = reports.rows.find((row) => row.reason.includes(stamp))
    expect(report).toBeTruthy()
    reportId = report?.id as string
    await admin.resolveReport(reportId, 'resolved', 'Live QA resolution note.')
    const resolvedReports = await admin.fetchAdminReports({ status: 'resolved', pageSize: 50 })
    expect(resolvedReports.rows.some((row) => row.id === reportId)).toBe(true)

    const users = await admin.fetchAdminUsers({ search: 'QA', pageSize: 50 })
    expect(users.rows.some((row) => row.user_id === student.id)).toBe(true)
    expect(users.rows.some((row) => row.user_id === tutor.id)).toBe(true)

    const adminBookings = await admin.fetchAdminBookings({ search: 'QA Tutor', pageSize: 50 })
    expect(adminBookings.rows.some((row) => row.id === bookingId)).toBe(true)

    const subjects = await admin.fetchAdminSubjects({ pageSize: 100 })
    expect(subjects.rows.some((row) => row.id === subjectId)).toBe(true)

    const settings = await admin.fetchAdminSettings()
    expect(settings.length).toBeGreaterThan(0)

    const reviews = await admin.fetchAdminReviews({ status: 'visible', pageSize: 50 })
    const review = reviews.rows.find((row) => row.id === reviewId)
    expect(review).toBeTruthy()

    await admin.moderateReview(reviewId, 'hidden', false)
    await signOut()
    expect((await marketplace.fetchTutorReviews(tutor.id)).total).toBe(0)

    await useSession(adminCreds)
    await admin.moderateReview(reviewId, 'visible', false)
    await signOut()
    expect((await marketplace.fetchTutorReviews(tutor.id)).total).toBeGreaterThanOrEqual(1)

    const tutorRecords = await useSession(tutor).then(() =>
      learning.fetchTutorReviewRecords(tutor.id),
    )
    expect(tutorRecords.some((record) => record.id === reviewId)).toBe(true)
  })

  test('suspending the tutor hides the profile and restoring reactivates it', async () => {
    await useSession(adminCreds)
    await admin.setUserStatus(tutor.id, 'suspended', 'Live QA account-status enforcement check.')
    try {
      await signOut()
      const hidden = await marketplace.searchTutors(baseFilters)
      expect(hidden.tutors.some((row) => row.tutor_id === tutor.id)).toBe(false)
      expect(await marketplace.fetchTutorProfile(tutor.id)).toBeNull()
    } finally {
      await useSession(adminCreds)
      await admin.setUserStatus(tutor.id, 'active', 'Live QA account-status restore.')
    }

    await signOut()
    const visible = await marketplace.searchTutors(baseFilters)
    expect(visible.tutors.some((row) => row.tutor_id === tutor.id)).toBe(true)
  })
})
