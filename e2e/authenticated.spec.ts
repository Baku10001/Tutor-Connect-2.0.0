import { existsSync } from 'node:fs'
import { expect, test, type Browser, type Page } from '@playwright/test'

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
    { path: '/student', heading: /welcome back/i, dataMarker: 'Upcoming sessions' },
    { path: '/student/bookings', heading: /my bookings/i },
    { path: '/student/materials', heading: /learning materials/i },
    { path: '/student/assignments', heading: /^assignments$/i },
    { path: '/student/progress', heading: /learning progress/i },
    { path: '/messages', heading: /conversations/i },
    { path: '/notifications', heading: /^notifications$/i },
    { path: '/settings', heading: /your details, your control/i },
  ],
  tutor: [
    { path: '/tutor', heading: /welcome back/i, dataMarker: 'Pending requests' },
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
    heading: /welcome back/i,
    links: ['Overview', 'Find Tutors', 'My Bookings', 'Messages'],
  },
  tutor: {
    dashboard: '/tutor',
    heading: /welcome back/i,
    links: ['Overview', 'Profile & Services', 'Bookings', 'Messages'],
  },
  admin: {
    dashboard: '/admin',
    heading: /platform health/i,
    links: ['Overview', 'Verification', 'Users', 'Settings'],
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

    try {
      await signIn(page, accounts[role])

      const desktopNav = page.getByRole('navigation', { name: 'Workspace navigation' })
      await expect(desktopNav, `${role} desktop workspace navigation`).toBeVisible()
      await expect(
        page.getByRole('navigation', { name: 'Primary navigation' }),
        `${role} should not keep the public desktop navigation`,
      ).toHaveCount(0)

      for (const label of expected.links) {
        await expect(
          desktopNav.getByRole('link', { name: label, exact: true }),
          `${role} desktop ${label} link`,
        ).toBeVisible()
      }
      await expect(
        desktopNav.getByRole('link', { name: 'How It Works', exact: true }),
        `${role} desktop marketing link`,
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

      await page.setViewportSize({ width: 390, height: 844 })
      await page.getByRole('button', { name: 'Open navigation menu' }).click()
      const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' })
      await expect(mobileNav, `${role} mobile workspace navigation`).toBeVisible()

      for (const label of expected.links) {
        await expect(
          mobileNav.getByRole('link', { name: label, exact: true }),
          `${role} mobile ${label} link`,
        ).toBeVisible()
      }
      await expect(
        mobileNav.getByRole('link', { name: 'How It Works', exact: true }),
        `${role} mobile marketing link`,
      ).toHaveCount(0)

      await mobileNav.getByRole('link', { name: expected.links[0], exact: true }).click()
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
