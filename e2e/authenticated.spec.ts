import { existsSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test'

// Authenticated browser coverage uses the same local-only QA accounts as the
// live service suite. In a fresh checkout without .env.test these checks skip,
// while the signed-out suite still runs.
if (existsSync('.env.test')) process.loadEnvFile('.env.test')
if (existsSync('.env.admin')) process.loadEnvFile('.env.admin')

type Account = { email: string; password: string; label: string }

const accounts: Record<'student' | 'tutor' | 'admin', Account> = {
  student: {
    label: 'student',
    email: process.env.QA_STUDENT_EMAIL ?? '',
    password: process.env.QA_STUDENT_PASSWORD ?? '',
  },
  tutor: {
    label: 'tutor',
    email: process.env.QA_TUTOR_EMAIL ?? '',
    password: process.env.QA_TUTOR_PASSWORD ?? '',
  },
  admin: {
    label: 'admin',
    email: process.env.ADMIN_EMAIL ?? '',
    password: process.env.ADMIN_PASSWORD ?? '',
  },
}

const hasLiveAccounts = Object.values(accounts).every(
  (account) => account.email.length > 0 && account.password.length > 0,
)

const routes = {
  student: [
    { path: '/student', heading: /student overview/i, dataMarker: 'Upcoming sessions' },
    { path: '/student/bookings', heading: /my bookings/i },
    { path: '/student/materials', heading: /learning materials/i },
    { path: '/student/assignments', heading: /^assignments$/i },
    { path: '/student/progress', heading: /learning progress/i },
    { path: '/messages', heading: /conversations/i },
    { path: '/notifications', heading: /^notifications$/i },
    { path: '/settings', heading: /your details, your control/i },
  ],
  tutor: [
    { path: '/tutor', heading: /tutor overview/i, dataMarker: 'Pending requests' },
    { path: '/tutor/profile', heading: /profile and services/i },
    { path: '/tutor/bookings', heading: /booking requests/i },
    { path: '/tutor/materials', heading: /teaching materials/i },
    { path: '/tutor/assignments', heading: /^assignments$/i },
    { path: '/tutor/progress', heading: /progress records/i },
    { path: '/messages', heading: /conversations/i },
    { path: '/notifications', heading: /^notifications$/i },
    { path: '/settings', heading: /your details, your control/i },
  ],
  admin: [
    { path: '/admin', heading: /platform health/i, dataMarker: 'Active accounts' },
    { path: '/admin/verifications', heading: /tutor verification/i },
    { path: '/admin/users', heading: /user accounts/i },
    { path: '/admin/subjects', heading: /subject catalogue/i },
    { path: '/admin/bookings', heading: /^bookings$/i },
    { path: '/admin/reviews', heading: /review moderation/i },
    { path: '/admin/reports', heading: /content reports/i },
    { path: '/admin/stats', heading: /platform statistics/i },
    { path: '/admin/settings', heading: /platform settings/i },
    { path: '/admin/audit', heading: /audit trail/i },
    { path: '/admin/security', heading: /security checklist/i },
    { path: '/settings', heading: /your details, your control/i },
  ],
} as const

const overflowRoutes = {
  student: ['/student', '/student/assignments'],
  tutor: ['/tutor', '/tutor/assignments'],
  admin: ['/admin', '/admin/users'],
} as const

const workspaceHeader = {
  student: {
    dashboard: '/student',
    heading: /student overview/i,
    search: /search tutors by name or subject/i,
  },
  tutor: {
    dashboard: '/tutor',
    heading: /tutor overview/i,
    search: /search your students by name/i,
  },
  admin: {
    dashboard: '/admin',
    heading: /platform health/i,
    search: /search users by name or email/i,
  },
} as const

const workspaceSearch = {
  student: {
    url: /\/student\/find-tutors\?q=zzznomatch$/,
    async expectResult(page: Page) {
      await expect(page.getByText('No tutors match these filters', { exact: true })).toBeVisible({
        timeout: 45_000,
      })
      await expect(page.getByLabel('Tutor or keyword')).toHaveValue('zzznomatch')
    },
  },
  tutor: {
    url: /\/tutor\/students\?q=zzznomatch$/,
    async expectResult(page: Page) {
      await expect(page.getByRole('heading', { level: 1, name: 'Your students' })).toBeVisible({
        timeout: 45_000,
      })
      await expect(page.getByText('No students match your search')).toBeVisible()
    },
  },
  admin: {
    url: /\/admin\/users\?q=zzznomatch$/,
    async expectResult(page: Page) {
      await expect(page.getByRole('heading', { level: 1, name: 'User accounts' })).toBeVisible({
        timeout: 45_000,
      })
      await expect(page.getByText('No accounts match', { exact: true })).toBeVisible({
        timeout: 45_000,
      })
      await expect(page.getByLabel('Search accounts')).toHaveValue('zzznomatch')
    },
  },
} as const

const workspaceMenu = {
  student: {
    dashboard: '/student',
    title: 'Student workspace',
    description: 'Bookings, progress, and saved tutors.',
    desktopNav: 'Student dashboard',
    links: [
      'Overview',
      'My bookings',
      'Saved tutors',
      'Find tutors',
      'Messages',
      'Materials',
      'Assignments',
      'Progress',
      'Notifications',
      'Settings',
    ],
    target: { link: 'Notifications', heading: /^notifications$/i },
  },
  tutor: {
    dashboard: '/tutor',
    title: 'Tutor workspace',
    description: 'Services, schedule, and student learning.',
    desktopNav: 'Tutor dashboard',
    links: [
      'Overview',
      'Profile & services',
      'Availability',
      'Bookings',
      'Students',
      'Messages',
      'Materials',
      'Assignments',
      'Progress',
      'Reviews',
      'Payout guidance',
      'Notifications',
      'Settings',
    ],
    target: { link: 'Students', heading: /your students/i },
  },
  admin: {
    dashboard: '/admin',
    title: 'Administration',
    description: 'Verification, moderation, and platform health.',
    desktopNav: 'Administration',
    links: [
      'Overview',
      'Tutor verification',
      'Users',
      'Subjects',
      'Bookings',
      'Reviews',
      'Reports',
      'Platform statistics',
      'Settings',
      'Audit trail',
      'Security checklist',
    ],
    target: { link: 'Audit trail', heading: /audit trail/i },
  },
} as const

async function signIn(page: Page, account: Account) {
  await page.goto('/login')
  await page.getByLabel(/email address/i).fill(account.email)
  await page.getByLabel(/^password$/i).fill(account.password)
  await page.getByRole('button', { name: /^log in$/i }).click()
  await expect(page).toHaveURL(/\/account$/, { timeout: 30_000 })
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/hello,/i)
}

async function openWorkspace(browser: Browser, account: Account) {
  const context = await browser.newContext()
  const page = await context.newPage()
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))

  await signIn(page, account)
  return { context, page, pageErrors }
}

test('authenticated student, tutor, and admin workspaces render live data', async ({
  browser,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium',
    'Authenticated browser smoke runs once, not per device profile',
  )
  test.skip(!hasLiveAccounts, 'Run npm run test:users:create and npm run admin:create first')

  test.setTimeout(240_000)

  for (const role of ['student', 'tutor', 'admin'] as const) {
    const { context, page, pageErrors } = await openWorkspace(browser, accounts[role])

    try {
      for (const route of routes[role]) {
        await page.goto(route.path)

        const heading = page.getByRole('heading', { level: 1 }).first()
        await expect(heading, `${role} ${route.path} heading`).toBeVisible({ timeout: 45_000 })
        await expect(heading, `${role} ${route.path} heading text`).toContainText(route.heading, {
          timeout: 45_000,
        })

        if ('dataMarker' in route && route.dataMarker) {
          await expect(
            page.getByText(route.dataMarker, { exact: true }).first(),
            `${role} ${route.path} live data`,
          ).toBeVisible({ timeout: 45_000 })
        }

        // A live data page must not fall back to its honest error panel.
        await expect(
          page.getByRole('alert'),
          `${role} ${route.path} should not show a data error`,
        ).toHaveCount(0, { timeout: 45_000 })
      }

      // Role guard: a signed-in user cannot open another role's workspace.
      await page.goto('/student')
      await expect(page).toHaveURL(
        new RegExp(role === 'student' ? '/student$' : role === 'tutor' ? '/tutor$' : '/admin$'),
      )

      // Responsive smoke at every required breakpoint. Every workspace route is
      // checked at the two narrow widths; the densest routes are also checked at
      // tablet, laptop, and desktop widths.
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 844 })

        for (const route of routes[role]) {
          await page.goto(route.path)
          await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({
            timeout: 45_000,
          })
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          )
          expect(
            overflow,
            `${role} ${route.path} should not overflow at ${width}px`,
          ).toBeLessThanOrEqual(0)
        }
      }

      for (const width of [768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 1000 })

        for (const path of overflowRoutes[role]) {
          await page.goto(path)
          await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({
            timeout: 45_000,
          })
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          )
          expect(overflow, `${role} ${path} should not overflow at ${width}px`).toBeLessThanOrEqual(
            0,
          )
        }
      }
    } finally {
      await context.close()
    }

    expect(pageErrors, `${role} browser console`).toEqual([])
  }
})

test('signed-in header and footer replace marketing account links with the role workspace', async ({
  browser,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium',
    'Authenticated browser smoke runs once, not per device profile',
  )
  test.skip(!hasLiveAccounts, 'Run npm run test:users:create and npm run admin:create first')

  test.setTimeout(180_000)

  for (const role of ['student', 'tutor', 'admin'] as const) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
    const page = await context.newPage()
    const pageErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    const expected = workspaceHeader[role]
    const expectedSearch = workspaceSearch[role]

    try {
      await signIn(page, accounts[role])

      const desktopSearch = page.getByRole('search')
      await expect(desktopSearch, `${role} desktop workspace search`).toBeVisible()
      await expect(
        page.getByRole('navigation', { name: 'Primary navigation' }),
        `${role} should not keep the public desktop navigation`,
      ).toHaveCount(0)
      await expect(
        page.getByRole('navigation', { name: 'Workspace navigation' }),
        `${role} should replace the workspace links with the search bar`,
      ).toHaveCount(0)
      await expect(
        desktopSearch.getByRole('searchbox'),
        `${role} workspace search input`,
      ).toHaveAttribute('placeholder', expected.search)
      await expect(
        page.getByRole('banner').getByRole('link', { name: 'How It Works', exact: true }),
        `${role} desktop header marketing link`,
      ).toHaveCount(0)
      await expect(
        page.getByRole('link', { name: 'TutorConnect dashboard' }),
        `${role} header logo target`,
      ).toHaveAttribute('href', expected.dashboard)

      // Signed-in visitors on marketing pages also get workspace footer links
      // instead of guest-only Log in / Sign up links.
      await expect(page.getByRole('contentinfo')).toContainText('Workspace')
      await expect(
        page.getByRole('contentinfo').getByRole('link', { name: 'Sign Up', exact: true }),
      ).toHaveCount(0)

      // Submitting the workspace search lands on that role's real filtered page.
      await desktopSearch.getByRole('searchbox').fill('zzznomatch')
      await desktopSearch.getByRole('searchbox').press('Enter')
      await expect(page).toHaveURL(expectedSearch.url)
      await expectedSearch.expectResult(page)

      await page.setViewportSize({ width: 390, height: 844 })
      const mobileWorkspace = workspaceMenu[role]
      await page.getByRole('button', { name: 'Open navigation menu' }).click()
      const sheet = page.getByRole('dialog')
      await expect(sheet, `${role} mobile workspace menu`).toBeVisible()
      await expect(
        sheet.getByRole('heading', { name: mobileWorkspace.title }),
        `${role} mobile workspace heading`,
      ).toBeVisible()

      const mobileNav = sheet.getByRole('navigation', { name: mobileWorkspace.desktopNav })
      await expect(mobileNav, `${role} mobile workspace navigation`).toBeVisible()

      for (const label of mobileWorkspace.links) {
        await expect(
          mobileNav.getByRole('link', { name: label, exact: true }),
          `${role} mobile ${label} link`,
        ).toBeVisible()
      }
      await expect(
        mobileNav.getByRole('link', { name: 'How It Works', exact: true }),
        `${role} mobile marketing link`,
      ).toHaveCount(0)

      await mobileNav.getByRole('link', { name: mobileWorkspace.links[0], exact: true }).click()
      await expect(page).toHaveURL(new RegExp(`${expected.dashboard}$`))
      await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(
        expected.heading,
        {
          timeout: 45_000,
        },
      )
    } finally {
      await context.close()
    }

    expect(pageErrors, `${role} browser console`).toEqual([])
  }
})

test('below desktop, the workspace menu opens from the main header', async ({
  browser,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium',
    'Authenticated browser smoke runs once, not per device profile',
  )
  test.skip(!hasLiveAccounts, 'Run npm run test:users:create and npm run admin:create first')

  test.setTimeout(240_000)

  for (const role of ['student', 'tutor', 'admin'] as const) {
    const expected = workspaceMenu[role]
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
    const page = await context.newPage()
    const pageErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))

    try {
      await signIn(page, accounts[role])
      await page.goto(expected.dashboard)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({
        timeout: 45_000,
      })

      // Desktop keeps the sticky sidebar navigation and hides the main-header menu.
      await expect(page.getByRole('navigation', { name: expected.desktopNav })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Open navigation menu' })).toBeHidden()
      await expect(page.getByRole('button', { name: 'Open workspace menu' })).toHaveCount(0)

      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(expected.dashboard)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({
        timeout: 45_000,
      })
      const menuTrigger = page.getByRole('button', { name: 'Open navigation menu' })
      await expect(menuTrigger).toBeVisible()
      await expect(page.getByRole('button', { name: 'Open workspace menu' })).toHaveCount(0)
      await menuTrigger.click()

      const sheet = page.getByRole('dialog')
      await expect(sheet).toBeVisible()
      await expect(sheet.getByRole('heading', { name: expected.title })).toBeVisible()
      await expect(sheet.getByText(expected.description)).toBeVisible()
      const sheetNav = sheet.getByRole('navigation', { name: expected.desktopNav })
      await expect(sheetNav).toBeVisible()
      await expect(sheetNav.getByRole('link', { name: expected.links[0], exact: true })).toBeFocused()

      for (const label of expected.links) {
        await expect(
          sheetNav.getByRole('link', { name: label, exact: true }),
          `${role} workspace menu ${label} link`,
        ).toBeVisible()
      }

      await sheetNav.getByRole('link', { name: expected.target.link, exact: true }).click()
      await expect(page).toHaveURL(
        new RegExp(
          role === 'student'
            ? '/notifications$'
            : role === 'tutor'
              ? '/tutor/students$'
              : '/admin/audit$',
        ),
      )
      await expect(sheet).toHaveCount(0)
      await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(
        expected.target.heading,
        { timeout: 45_000 },
      )

      // Tablet uses the main-header menu; desktop returns to the sidebar.
      await page.setViewportSize({ width: 768, height: 1024 })
      await page.goto(expected.dashboard)
      await expect(page.getByRole('button', { name: 'Open navigation menu' })).toBeVisible()

      await page.setViewportSize({ width: 1024, height: 768 })
      await page.goto(expected.dashboard)
      await expect(page.getByRole('button', { name: 'Open navigation menu' })).toBeHidden()
      await expect(page.getByRole('navigation', { name: expected.desktopNav })).toBeVisible()
    } finally {
      await context.close()
    }

    expect(pageErrors, `${role} browser console`).toEqual([])
  }
})

test('administrator can open the add-account dialog and generate a temporary password', async ({
  browser,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium',
    'Authenticated browser smoke runs once, not per device profile',
  )
  test.skip(!hasLiveAccounts, 'Run npm run test:users:create and npm run admin:create first')

  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } })
  const page = await context.newPage()

  try {
    await signIn(page, accounts.admin)
    await page.goto('/admin/users')

    await expect(page.getByRole('heading', { level: 1, name: /user accounts/i })).toBeVisible({
      timeout: 45_000,
    })

    await page.getByRole('button', { name: 'Add account' }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(
      dialog.getByRole('heading', { name: 'Add a student or tutor account' }),
    ).toBeVisible()

    const roleSelect = dialog.getByLabel('Role')
    await expect(roleSelect.locator('option')).toHaveText(['Student', 'Tutor'])

    await dialog.getByRole('button', { name: 'Generate' }).click()
    const generated = await dialog.getByLabel('Temporary password').inputValue()
    expect(generated).toMatch(/^[A-Za-z0-9]{8,}$/)
    expect(generated).toMatch(/[A-Za-z]/)
    expect(generated).toMatch(/[0-9]/)

    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toHaveCount(0)
  } finally {
    await context.close()
  }
})

test('student books a session, tutor accepts and completes it, then student reviews', async ({
  browser,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium',
    'The end-to-end booking journey runs once in Chromium',
  )
  test.skip(
    !process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY,
    'The isolated browser journey needs the local development service key in .env.admin',
  )
  test.setTimeout(300_000)

  const service = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } },
  )
  const suffix = randomUUID()
  const studentEmail = `e2e-student-${suffix}@tutorconnect.test`
  const tutorEmail = `e2e-tutor-${suffix}@tutorconnect.test`
  const studentPassword = `E2e-${randomUUID()}Aa1!`
  const tutorPassword = `E2e-${randomUUID()}Aa1!`
  let studentId: string | null = null
  let tutorId: string | null = null
  let bookingId: string | null = null
  let studentContext: BrowserContext | null = null

  const createAccount = async (email: string, password: string, role: 'student' | 'tutor') => {
    const { data, error } = await service.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: role === 'student' ? `E2E Student ${suffix.slice(0, 8)}` : `E2E Tutor ${suffix.slice(0, 8)}`,
        requested_role: role,
      },
    })
    if (error || !data.user) throw error ?? new Error(`Could not create the ${role} fixture.`)
    return data.user.id
  }

  const cleanup = async () => {
    if (studentId && tutorId) {
      const { data: bookings } = await service
        .from('bookings')
        .select('id')
        .or(`student_id.eq.${studentId},tutor_id.eq.${tutorId}`)
      const bookingIds = (bookings ?? []).map((booking) => booking.id)
      if (bookingIds.length > 0) {
        await service.from('bookings').delete().in('id', bookingIds)
      }
    } else if (bookingId) {
      await service.from('bookings').delete().eq('id', bookingId)
    }
    if (tutorId) await service.auth.admin.deleteUser(tutorId)
    if (studentId) await service.auth.admin.deleteUser(studentId)
    await service.auth.signOut()
  }

  try {
    studentId = await createAccount(studentEmail, studentPassword, 'student')
    tutorId = await createAccount(tutorEmail, tutorPassword, 'tutor')

    const [{ data: subject, error: subjectError }, { data: level, error: levelError }] =
      await Promise.all([
        service.from('subjects').select('id').eq('is_active', true).order('name').limit(1).single(),
        service
          .from('education_levels')
          .select('id')
          .eq('is_active', true)
          .order('sort_order')
          .limit(1)
          .single(),
      ])
    if (subjectError || !subject) throw subjectError ?? new Error('No active subject is available.')
    if (levelError || !level) throw levelError ?? new Error('No active education level is available.')

    const tutorBasics = await service
      .from('profiles')
      .update({ city: 'Kathmandu', area: 'E2E test area', timezone: 'UTC' })
      .eq('id', tutorId)
    if (tutorBasics.error) throw tutorBasics.error

    const qualification = await service.from('tutor_qualifications').insert({
      tutor_id: tutorId,
      institution: 'TutorConnect browser tests',
      qualification: 'E2E tutor qualification',
      field_of_study: 'Mathematics',
      description: 'Disposable qualification fixture for the authenticated browser journey.',
    })
    if (qualification.error) throw qualification.error

    const tutorSubject = await service
      .from('tutor_subjects')
      .upsert({ tutor_id: tutorId, subject_id: subject.id }, { onConflict: 'tutor_id,subject_id' })
      .select('id')
      .single()
    if (tutorSubject.error || !tutorSubject.data) {
      throw tutorSubject.error ?? new Error('Could not add the tutor subject fixture.')
    }
    const subjectLevel = await service.from('tutor_subject_levels').upsert({
      tutor_subject_id: tutorSubject.data.id,
      education_level_id: level.id,
    })
    if (subjectLevel.error) throw subjectLevel.error

    const mode = await service.from('teaching_modes').upsert(
      {
        tutor_id: tutorId,
        mode: 'online',
        is_enabled: true,
        hourly_rate: 1200,
        currency: 'NPR',
        default_duration_minutes: 60,
        min_duration_minutes: 60,
        max_duration_minutes: 60,
        duration_step_minutes: 30,
        external_meeting_allowed: true,
      },
      { onConflict: 'tutor_id,mode' },
    )
    if (mode.error) throw mode.error

    const modeRow = await service
      .from('teaching_modes')
      .select('id')
      .eq('tutor_id', tutorId)
      .eq('mode', 'online')
      .single()
    if (modeRow.error || !modeRow.data) throw modeRow.error ?? new Error('Tutor mode is missing.')

    const clearAvailability = await service
      .from('tutor_availability')
      .delete()
      .eq('tutor_id', tutorId)
    if (clearAvailability.error) throw clearAvailability.error
    const availability = await service.from('tutor_availability').insert(
      Array.from({ length: 7 }, (_, day_of_week) => ({
        tutor_id: tutorId,
        teaching_mode_id: modeRow.data.id,
        day_of_week,
        start_time: '00:00',
        end_time: '23:59',
        timezone: 'UTC',
      })),
    )
    if (availability.error) throw availability.error

    const profile = await service
      .from('tutor_profiles')
      .update({
        headline: 'E2E mathematics tutor for focused practice',
        bio: 'A qualified tutor fixture for validating the complete TutorConnect booking and review journey in a real browser.',
        teaching_methodology: 'Short explanations, guided examples, and independent practice.',
        experience_years: 4,
        profile_completion_pct: 100,
        verification_status: 'verified',
        is_published: false,
      })
      .eq('user_id', tutorId)
    if (profile.error) throw profile.error
    const published = await service
      .from('tutor_profiles')
      .update({ is_published: true })
      .eq('user_id', tutorId)
    if (published.error) throw published.error
    const verification = await service.from('tutor_verification').upsert(
      { tutor_id: tutorId, submitted_at: new Date().toISOString(), verified_at: new Date().toISOString() },
      { onConflict: 'tutor_id' },
    )
    if (verification.error) throw verification.error

    studentContext = await browser.newContext({ viewport: { width: 1280, height: 1000 } })
    const studentPage = await studentContext.newPage()
    await signIn(studentPage, { email: studentEmail, password: studentPassword, label: 'student' })
    await studentPage.goto(`/student/book/${tutorId}`)
    await expect(studentPage.getByRole('heading', { name: /choose a real availability slot/i })).toBeVisible({
      timeout: 45_000,
    })

    const timeChoices = studentPage
      .getByRole('radiogroup', { name: 'Choose a start time' })
      .getByRole('radio')
    await expect(timeChoices.first()).toBeVisible({ timeout: 45_000 })
    await timeChoices.first().click()
    await studentPage.getByRole('button', { name: 'Send booking request' }).click()
    await expect(studentPage.getByRole('heading', { name: 'Request sent' })).toBeVisible({
      timeout: 45_000,
    })

    const createdBooking = await service
      .from('bookings')
      .select('id')
      .eq('student_id', studentId)
      .eq('tutor_id', tutorId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)
      .single()
    if (createdBooking.error || !createdBooking.data) {
      throw createdBooking.error ?? new Error('The browser request did not create a booking.')
    }
    bookingId = createdBooking.data.id

    const tutorContext = await browser.newContext({ viewport: { width: 1280, height: 1000 } })
    const tutorPage = await tutorContext.newPage()
    try {
      await signIn(tutorPage, { email: tutorEmail, password: tutorPassword, label: 'tutor' })
      await tutorPage.goto('/tutor/bookings')
      await expect(tutorPage.getByRole('button', { name: 'Accept', exact: true })).toBeVisible({
        timeout: 45_000,
      })
      await tutorPage.getByRole('button', { name: 'Accept', exact: true }).click()
      await expect(tutorPage.getByText('Booking accepted. The student has been notified.')).toBeVisible({
        timeout: 15_000,
      })

      // The workflow is completed immediately in this isolated test fixture.
      // Move only this accepted QA booking into the past; the accept, complete,
      // and review actions themselves all run through their browser screens.
      const start = new Date(Date.now() - 70 * 60_000)
      const end = new Date(Date.now() - 10 * 60_000)
      const backdate = await service
        .from('bookings')
        .update({ starts_at: start.toISOString(), ends_at: end.toISOString() })
        .eq('id', bookingId)
      if (backdate.error) throw backdate.error

      await tutorPage.reload()
      await tutorPage.getByRole('button', { name: 'Mark complete' }).click()
      await expect(tutorPage.getByText('Session marked complete. The student can now leave a review.')).toBeVisible({
        timeout: 15_000,
      })
    } finally {
      await tutorContext.close()
    }

    await studentPage.goto('/student/bookings')
    await studentPage.getByRole('button', { name: 'Leave a review' }).click()
    const reviewDialog = studentPage.getByRole('dialog')
    await expect(reviewDialog.getByRole('heading', { name: /review e2e tutor/i })).toBeVisible()
    await reviewDialog.getByLabel('Rating').selectOption('5')
    await reviewDialog.getByLabel('Review (optional)').fill('Clear explanations and a helpful session.')
    await reviewDialog.getByRole('button', { name: 'Submit review' }).click()
    await expect(studentPage.getByText('Review submitted. It is linked to the completed booking.')).toBeVisible({
      timeout: 15_000,
    })

    const review = await service.from('reviews').select('id').eq('booking_id', bookingId).single()
    expect(review.error).toBeNull()
    expect(review.data?.id).toBeTruthy()
  } finally {
    await studentContext?.close()
    await cleanup()
  }
})

test('email verification refreshes automatically after another device confirms the address', async ({
  browser,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium',
    'The live verification probe runs once in Chromium',
  )
  test.skip(
    !process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY,
    'The live verification probe needs the local development service key in .env.admin',
  )
  test.setTimeout(120_000)

  const service = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } },
  )
  const suffix = randomUUID()
  const email = `e2e-verify-${suffix}@tutorconnect.test`
  const password = `Verify-${randomUUID()}Aa1!`
  let userId: string | null = null
  let context: BrowserContext | null = null

  try {
    const { data, error } = await service.auth.admin.createUser({
      email,
      password,
      email_confirm: false,
      user_metadata: { full_name: 'E2E Verify Student', requested_role: 'student' },
    })
    if (error || !data.user) {
      throw error ?? new Error('Could not create the unconfirmed verification fixture.')
    }
    userId = data.user.id
    expect(data.user.email_confirmed_at).toBeFalsy()

    context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
    const page = await context.newPage()
    const pageErrors: string[] = []
    page.on('pageerror', (pageError) => pageErrors.push(pageError.message))

    await page.goto('/verify-email')
    await page.evaluate(
      ({ pendingEmail, pendingUserId }) => {
        window.sessionStorage.setItem(
          'tutorconnect:pending-verification',
          JSON.stringify({ email: pendingEmail, userId: pendingUserId }),
        )
      },
      { pendingEmail: email, pendingUserId: userId },
    )
    await page.reload()

    await expect(page.getByRole('heading', { name: 'Check your inbox' })).toBeVisible({
      timeout: 15_000,
    })
    await expect(
      page.getByText(/updates automatically once the address is confirmed/i),
    ).toBeVisible()

    // The marker proves the update below comes from the 5-second poll, not a reload.
    await page.evaluate(() => {
      ;(window as unknown as { __verificationMarker?: boolean }).__verificationMarker = true
    })

    // Simulate confirming the address from a separate device through the server API.
    const confirmed = await service.auth.admin.updateUserById(userId, { email_confirm: true })
    if (confirmed.error) throw confirmed.error

    await expect(page.getByRole('heading', { name: 'Email confirmed' })).toBeVisible({
      timeout: 15_000,
    })
    expect(
      await page.evaluate(
        () => (window as unknown as { __verificationMarker?: boolean }).__verificationMarker,
      ),
    ).toBe(true)
    await expect(
      page.getByText(/is confirmed\. Log in to continue to your account\./i),
    ).toBeVisible()
    await expect(
      page.getByText(/updates automatically once the address is confirmed/i),
    ).toHaveCount(0)

    await page.getByRole('link', { name: 'Continue to log in' }).click()
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByLabel(/email address/i)).toHaveValue(email)
    expect(pageErrors).toEqual([])
  } finally {
    await context?.close()
    if (userId) await service.auth.admin.deleteUser(userId)
    await service.auth.signOut()
  }
})
