/**
 * Creates or refreshes the development-only mock student and tutor accounts.
 *
 * Run locally with:
 *   npm run demo:seed
 *
 * Requires `.env.admin` (URL + secret key), same as `npm run admin:create`.
 * Writes `.env.demo` with the generated demo passwords. Both files are local
 * and git-ignored. These accounts live only in the development Supabase
 * project and are never hard-coded into the application UI or bundle.
 */
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'

const DEMO_ACCOUNTS = [
  {
    key: 'STUDENT_1',
    email: 'demo.student1@tutorconnect.test',
    fullName: 'Demo Student Anisha',
    role: 'student',
    city: 'Kathmandu',
    area: 'Baneshwor',
    educationLevelSlug: 'undergraduate',
    learningGoals: 'Strengthen mathematics and physics foundations for university coursework.',
  },
  {
    key: 'STUDENT_2',
    email: 'demo.student2@tutorconnect.test',
    fullName: 'Demo Student Bikash',
    role: 'student',
    city: 'Lalitpur',
    area: 'Patan',
    educationLevelSlug: 'high-school',
    learningGoals: 'Prepare steadily for high-school board exams with weekly practice.',
  },
  {
    key: 'STUDENT_3',
    email: 'demo.student3@tutorconnect.test',
    fullName: 'Demo Student Reema',
    role: 'student',
    city: 'Pokhara',
    area: 'Lakeside',
    educationLevelSlug: 'secondary',
    learningGoals: 'Build confidence in English, science, and everyday study habits.',
  },
  {
    key: 'TUTOR_1',
    email: 'demo.tutor1@tutorconnect.test',
    fullName: 'Demo Tutor Aarav',
    role: 'tutor',
    city: 'Kathmandu',
    area: 'Baneshwor',
    headline: 'Patient mathematics and physics tutor for school and college learners',
    bio: 'This is a development-only demo tutor profile. I explain mathematics and physics through worked examples, visual models, and short practice tasks, then review mistakes together so learners can see steady progress.',
    methodology:
      'Each session starts with a short check-in, moves into guided practice, and ends with an independent task and a brief summary for the learner.',
    experienceYears: 6,
    qualification: {
      institution: 'TutorConnect Demo Institute',
      qualification: 'MSc Mathematics (demo)',
      fieldOfStudy: 'Mathematics',
      startYear: 2018,
      endYear: 2020,
      description: 'Development-only demo qualification record.',
    },
    subjects: ['mathematics', 'physics'],
    levelSlugs: ['high-school', 'undergraduate'],
    modes: [
      {
        mode: 'online',
        rate: 1500,
        description:
          'Live one-to-one online sessions with a shared whiteboard and worked examples.',
        availability: [
          { days: [1, 3, 5], start: '16:00:00', end: '19:00:00' },
          { days: [6], start: '10:00:00', end: '13:00:00' },
        ],
      },
      {
        mode: 'in_person',
        rate: 2000,
        description: 'Face-to-face sessions in Kathmandu with printed practice sets.',
        serviceArea: { city: 'Kathmandu', area: 'Baneshwor', radiusKm: 8 },
        availability: [{ days: [6], start: '14:00:00', end: '17:00:00' }],
      },
    ],
  },
  {
    key: 'TUTOR_2',
    email: 'demo.tutor2@tutorconnect.test',
    fullName: 'Demo Tutor Maya',
    role: 'tutor',
    city: 'Lalitpur',
    area: 'Patan',
    headline: 'Friendly English and Nepali tutor for confident reading and writing',
    bio: 'This is a development-only demo tutor profile. I help learners plan their writing, read with purpose, and practise speaking in a calm, structured environment with feedback they can apply straight away.',
    methodology:
      'Sessions combine short reading or writing tasks, live feedback, and a simple practice plan the learner can finish before the next meeting.',
    experienceYears: 4,
    qualification: {
      institution: 'TutorConnect Demo Institute',
      qualification: 'MA English (demo)',
      fieldOfStudy: 'English',
      startYear: 2019,
      endYear: 2021,
      description: 'Development-only demo qualification record.',
    },
    subjects: ['english', 'nepali'],
    levelSlugs: ['secondary', 'high-school', 'undergraduate'],
    modes: [
      {
        mode: 'online',
        rate: 1200,
        description: 'Conversation, reading, and writing practice in a live online classroom.',
        availability: [{ days: [0, 2, 4], start: '17:00:00', end: '20:00:00' }],
      },
    ],
  },
  {
    key: 'TUTOR_3',
    email: 'demo.tutor3@tutorconnect.test',
    fullName: 'Demo Tutor Suman',
    role: 'tutor',
    city: 'Pokhara',
    area: 'Lakeside',
    headline: 'Practical computer science and mathematics tutor for school and college',
    bio: 'This is a development-only demo tutor profile. I teach programming and mathematics with small projects, clear examples, and step-by-step debugging so students understand the reasoning behind each solution.',
    methodology:
      'Lessons pair a short concept explanation with a hands-on exercise, followed by a review of the student’s solution and next steps.',
    experienceYears: 5,
    qualification: {
      institution: 'TutorConnect Demo Institute',
      qualification: 'BSc Computer Science (demo)',
      fieldOfStudy: 'Computer Science',
      startYear: 2017,
      endYear: 2021,
      description: 'Development-only demo qualification record.',
    },
    subjects: ['computer-science', 'mathematics', 'programming'],
    levelSlugs: ['high-school', 'undergraduate'],
    modes: [
      {
        mode: 'online',
        rate: 1800,
        description:
          'Live online sessions with coding exercises, shared notes, and project feedback.',
        availability: [
          { days: [1, 2, 3, 4], start: '18:00:00', end: '21:00:00' },
          { days: [6], start: '09:00:00', end: '12:00:00' },
        ],
      },
    ],
  },
]

function loadEnv() {
  try {
    process.loadEnvFile('.env.admin')
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
}

function required(name) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Missing ${name}. Add it to .env.admin.`)
  return value
}

function generatePassword() {
  return randomBytes(24).toString('base64url')
}

function describeError(error) {
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object') {
    const parts = [error.message, error.code, error.status]
      .filter((part) => part !== undefined && part !== null && part !== '')
      .map(String)
    if (parts.length > 0) return parts.join(' | ')
  }
  return String(error)
}

async function run(query, context) {
  const { error } = await query
  if (error) throw new Error(`${context}: ${error.message}`)
}

async function findUserByEmail(admin, email) {
  const target = email.toLowerCase()
  for (let page = 1; page <= 50; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 })
    if (error) throw error
    const match = data.users.find((user) => user.email?.toLowerCase() === target)
    if (match) return match
    if (data.users.length < 200) return null
  }
  throw new Error('More than 10,000 auth users exist; clean up the development project.')
}

async function loadLookup(admin, table, column, keys) {
  const uniqueKeys = [...new Set(keys)]
  const { data, error } = await admin
    .from(table)
    .select(`id, ${column}`)
    .in(column, uniqueKeys)
    .eq('is_active', true)
  if (error) throw error

  const map = new Map((data ?? []).map((row) => [row[column], row.id]))
  const missing = uniqueKeys.filter((key) => !map.has(key))
  if (missing.length > 0) {
    throw new Error(`Missing active ${table} rows for: ${missing.join(', ')}.`)
  }
  return map
}

async function ensureProfile(admin, user, account) {
  const { data: profile, error } = await admin
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()
  if (error) throw error
  if (!profile) {
    await run(
      admin.from('profiles').insert({ id: user.id, full_name: account.fullName }),
      'insert profile',
    )
  }
}

async function ensureRole(admin, userId, role) {
  const { data: current, error } = await admin
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  if (current?.role === 'admin') {
    throw new Error('Refusing to change an administrator account into a demo account.')
  }
  await run(
    admin
      .from('user_roles')
      .upsert({ user_id: userId, role, granted_by: null }, { onConflict: 'user_id' }),
    'ensure role',
  )
}

async function ensureBaseRows(admin, userId, role) {
  if (role === 'student') {
    await run(
      admin.from('student_profiles').upsert({ user_id: userId }, { onConflict: 'user_id' }),
      'ensure student profile row',
    )
    return
  }

  await run(
    admin.from('tutor_profiles').upsert({ user_id: userId }, { onConflict: 'user_id' }),
    'ensure tutor profile row',
  )
  await run(
    admin
      .from('tutor_stats')
      .upsert({ tutor_id: userId }, { onConflict: 'tutor_id', ignoreDuplicates: true }),
    'ensure tutor stats row',
  )
  await run(
    admin
      .from('tutor_verification')
      .upsert({ tutor_id: userId }, { onConflict: 'tutor_id', ignoreDuplicates: true }),
    'ensure tutor verification row',
  )
}

async function seedStudent(admin, userId, account, levelId) {
  await run(
    admin.from('student_profiles').upsert(
      {
        user_id: userId,
        education_level_id: levelId,
        learning_goals: account.learningGoals,
      },
      { onConflict: 'user_id' },
    ),
    'seed student profile',
  )
}

async function seedTutor(admin, userId, account, levelIds, subjectIds, verifiedBy) {
  await run(admin.from('tutor_availability').delete().eq('tutor_id', userId), 'reset availability')
  await run(
    admin.from('tutor_service_areas').delete().eq('tutor_id', userId),
    'reset service areas',
  )
  await run(admin.from('teaching_modes').delete().eq('tutor_id', userId), 'reset teaching modes')
  await run(admin.from('tutor_subjects').delete().eq('tutor_id', userId), 'reset tutor subjects')
  await run(
    admin.from('tutor_qualifications').delete().eq('tutor_id', userId),
    'reset qualifications',
  )

  await run(
    admin
      .from('tutor_profiles')
      .update({
        headline: account.headline,
        bio: account.bio,
        teaching_methodology: account.methodology,
        experience_years: account.experienceYears,
        verification_status: 'draft',
        is_published: false,
      })
      .eq('user_id', userId),
    'seed tutor profile',
  )

  await run(
    admin.from('tutor_qualifications').insert({
      tutor_id: userId,
      institution: account.qualification.institution,
      qualification: account.qualification.qualification,
      field_of_study: account.qualification.fieldOfStudy,
      start_year: account.qualification.startYear,
      end_year: account.qualification.endYear,
      description: account.qualification.description,
      sort_order: 0,
    }),
    'seed qualification',
  )

  const { data: subjectRows, error: subjectError } = await admin
    .from('tutor_subjects')
    .insert(
      account.subjects.map((slug) => ({
        tutor_id: userId,
        subject_id: subjectIds.get(slug),
      })),
    )
    .select('id')
  if (subjectError) throw new Error(`seed tutor subjects: ${subjectError.message}`)
  if (!subjectRows?.length) throw new Error('No tutor subjects were created.')

  const chosenLevelIds = account.levelSlugs.map((slug) => levelIds.get(slug))
  await run(
    admin.from('tutor_subject_levels').insert(
      subjectRows.flatMap((row) =>
        chosenLevelIds.map((education_level_id) => ({
          tutor_subject_id: row.id,
          education_level_id,
        })),
      ),
    ),
    'seed tutor subject levels',
  )

  const { data: modeRows, error: modeError } = await admin
    .from('teaching_modes')
    .insert(
      account.modes.map((mode) => ({
        tutor_id: userId,
        mode: mode.mode,
        is_enabled: true,
        hourly_rate: mode.rate,
        currency: 'NPR',
        default_duration_minutes: 60,
        min_duration_minutes: 60,
        max_duration_minutes: 120,
        duration_step_minutes: 30,
        online_description: mode.mode === 'online' ? mode.description : null,
        max_students_per_session: 1,
        travel_available: mode.mode === 'in_person',
        student_visits: false,
        external_meeting_allowed: true,
        max_travel_km: mode.mode === 'in_person' ? (mode.serviceArea?.radiusKm ?? 10) : null,
        travel_fee: 0,
        service_area_notes: mode.mode === 'in_person' ? mode.description : null,
      })),
    )
    .select('id, mode')
  if (modeError) throw new Error(`seed teaching modes: ${modeError.message}`)

  for (const mode of account.modes) {
    const modeRow = modeRows?.find((row) => row.mode === mode.mode)
    if (!modeRow) throw new Error(`Teaching mode ${mode.mode} was not created.`)

    if (mode.serviceArea) {
      await run(
        admin.from('tutor_service_areas').insert({
          tutor_id: userId,
          teaching_mode_id: modeRow.id,
          city: mode.serviceArea.city,
          area: mode.serviceArea.area ?? null,
          radius_km: mode.serviceArea.radiusKm ?? null,
          travel_fee: 0,
          is_active: true,
        }),
        'seed service area',
      )
    }

    const availability = mode.availability.flatMap((slot) =>
      slot.days.map((day) => ({
        tutor_id: userId,
        teaching_mode_id: modeRow.id,
        day_of_week: day,
        start_time: slot.start,
        end_time: slot.end,
        timezone: 'Asia/Kathmandu',
        is_active: true,
      })),
    )
    if (availability.length > 0) {
      await run(admin.from('tutor_availability').insert(availability), 'seed availability')
    }
  }

  const { data: tutorProfile, error: completionError } = await admin
    .from('tutor_profiles')
    .select('profile_completion_pct')
    .eq('user_id', userId)
    .single()
  if (completionError) throw completionError
  if (Number(tutorProfile.profile_completion_pct) < 80) {
    throw new Error(
      `Demo tutor ${account.email} is only ${tutorProfile.profile_completion_pct}% complete; expected at least 80%.`,
    )
  }

  await run(
    admin
      .from('tutor_profiles')
      .update({ verification_status: 'verified', is_published: true })
      .eq('user_id', userId),
    'verify and publish demo tutor',
  )

  const now = new Date().toISOString()
  await run(
    admin.from('tutor_verification').upsert(
      {
        tutor_id: userId,
        submitted_at: now,
        verified_at: now,
        verified_by: verifiedBy,
        rejection_reason: null,
        admin_notes: 'Development-only demo seed account. Not a real tutor.',
      },
      { onConflict: 'tutor_id' },
    ),
    'seed verification record',
  )
}

async function main() {
  loadEnv()
  const url = required('SUPABASE_URL')
  const secretKey = required('SUPABASE_SECRET_KEY')
  if (!/^https:\/\//i.test(url)) throw new Error('SUPABASE_URL must be an https URL.')
  if (secretKey.startsWith('sb_publishable_')) {
    throw new Error('SUPABASE_SECRET_KEY must be the server-only secret key.')
  }

  const admin = createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  })

  const subjectSlugs = DEMO_ACCOUNTS.filter((account) => account.role === 'tutor').flatMap(
    (account) => account.subjects,
  )
  const levelSlugs = DEMO_ACCOUNTS.flatMap((account) =>
    account.role === 'student' ? [account.educationLevelSlug] : account.levelSlugs,
  )
  const subjectIds = await loadLookup(admin, 'subjects', 'slug', subjectSlugs)
  const levelIds = await loadLookup(admin, 'education_levels', 'slug', levelSlugs)

  const { data: adminRole, error: adminError } = await admin
    .from('user_roles')
    .select('user_id')
    .eq('role', 'admin')
    .limit(1)
    .maybeSingle()
  if (adminError) throw adminError
  const verifiedBy = adminRole?.user_id ?? null

  const envLines = [
    '# Local-only development demo accounts. Generated by npm run demo:seed.',
    '# Git-ignored. These accounts are not used in production.',
  ]

  for (const account of DEMO_ACCOUNTS) {
    const password = generatePassword()
    const existing = await findUserByEmail(admin, account.email)
    let user = existing

    const metadata = {
      full_name: account.fullName,
      requested_role: account.role,
      education_level_slug: account.role === 'student' ? account.educationLevelSlug : null,
      profile_summary: account.role === 'tutor' ? account.bio : null,
    }

    if (!user) {
      const { data, error } = await admin.auth.admin.createUser({
        email: account.email,
        password,
        email_confirm: true,
        user_metadata: metadata,
      })
      if (error) throw error
      user = data.user
    } else {
      const { data: existingRole, error: existingRoleError } = await admin
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle()
      if (existingRoleError) throw existingRoleError
      if (existingRole?.role === 'admin') {
        throw new Error('Refusing to change an administrator account into a demo account.')
      }

      const { error } = await admin.auth.admin.updateUserById(user.id, {
        password,
        email_confirm: true,
        user_metadata: metadata,
      })
      if (error) throw error
    }

    if (!user) throw new Error(`Supabase did not return the ${account.role} demo user.`)

    await ensureProfile(admin, user, account)
    await ensureRole(admin, user.id, account.role)
    await ensureBaseRows(admin, user.id, account.role)

    if (account.role === 'student') {
      await run(
        admin
          .from('profiles')
          .update({
            full_name: account.fullName,
            city: account.city,
            area: account.area ?? null,
            onboarding_completed_at: new Date().toISOString(),
          })
          .eq('id', user.id),
        'seed student profile basics',
      )
      await seedStudent(admin, user.id, account, levelIds.get(account.educationLevelSlug))
    } else {
      await seedTutor(admin, user.id, account, levelIds, subjectIds, verifiedBy)
      await run(
        admin
          .from('profiles')
          .update({
            full_name: account.fullName,
            city: account.city,
            area: account.area ?? null,
            onboarding_completed_at: new Date().toISOString(),
          })
          .eq('id', user.id),
        'seed tutor profile basics',
      )

      const { data: tutorProfile, error: completionError } = await admin
        .from('tutor_profiles')
        .select('profile_completion_pct')
        .eq('user_id', user.id)
        .single()
      if (completionError) throw completionError
      if (Number(tutorProfile.profile_completion_pct) < 80) {
        throw new Error(
          `Demo tutor ${account.email} is only ${tutorProfile.profile_completion_pct}% complete after profile basics.`,
        )
      }
    }

    envLines.push(
      `DEMO_${account.key}_EMAIL=${account.email}`,
      `DEMO_${account.key}_PASSWORD=${password}`,
      `DEMO_${account.key}_ROLE=${account.role}`,
      `DEMO_${account.key}_ID=${user.id}`,
    )

    console.log(
      `${account.role} demo account ready: ${account.fullName} <${account.email}> (${user.id})`,
    )
  }

  writeFileSync('.env.demo', `${envLines.join('\n')}\n`, { mode: 0o600 })
  console.log('\nWrote .env.demo. Passwords were not printed; read .env.demo locally.\n')
}

main().catch((error) => {
  console.error(`\nDemo account seed failed: ${describeError(error)}\n`)
  process.exitCode = 1
})
