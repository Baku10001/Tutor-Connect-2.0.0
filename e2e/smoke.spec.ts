import { expect, test, type Page } from '@playwright/test'

async function expectDirectoryResolved(page: Page) {
  const connectedResult = page.getByText(/\d+ tutors? found/i)
  const unconfiguredNotice = page.getByText(/^The tutor directory is not connected in this build$/i)
  // The free development project can cold-start; allow a longer wait than the
  // route assertions. Without Supabase env values the honest notice is valid.
  await expect(connectedResult.or(unconfiguredNotice)).toBeVisible({ timeout: 45_000 })
}

const publicRoutes = [
  { path: '/', heading: /learn without limits/i },
  { path: '/find-tutors', heading: /the right tutor/i },
  { path: '/how-it-works', heading: /clear steps/i },
  { path: '/become-a-tutor', heading: /teach what you love/i },
  { path: '/about', heading: /a tutoring marketplace/i },
  { path: '/contact', heading: /contact the project/i },
  { path: '/terms', heading: /the rules of the/i },
  { path: '/privacy', heading: /your data/i },
  { path: '/design-system', heading: /the tutorconnect design system/i },
  { path: '/login', heading: /log in to tutorconnect/i },
  { path: '/register', heading: /join tutorconnect/i },
  { path: '/register/student', heading: /start learning/i },
  { path: '/register/tutor', heading: /teach with/i },
  { path: '/forgot-password', heading: /locked out/i },
  { path: '/reset-password', heading: /a fresh start/i },
  { path: '/verify-email', heading: /one click to/i },
] as const

for (const route of publicRoutes) {
  test(`renders ${route.path} without a runtime error`, async ({ page }) => {
    const pageErrors: string[] = []
    const consoleErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    await page.goto(route.path)
    await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible()
    expect(pageErrors, `${route.path} should not throw`).toEqual([])
    expect(consoleErrors, `${route.path} should not log errors`).toEqual([])
  })
}

test('navigates from the hero to the tutor directory preview', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /find a tutor/i }).first().click()

  await expect(page).toHaveURL(/\/find-tutors$/)
  await expect(page.getByRole('heading', { level: 1, name: /the right tutor/i })).toBeVisible()
  await expectDirectoryResolved(page)
})

test('carries teaching-mode intent into the directory preview honestly', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /explore online tutors/i }).click()

  await expect(page).toHaveURL(/\/find-tutors\?mode=online$/)
  await expect(page.getByText('Online learning', { exact: true })).toBeVisible()
  await expect(
    page.getByText(/showing tutors who offer this teaching mode at a configured rate/i),
  ).toBeVisible()
  await expectDirectoryResolved(page)
})

test('opens primary navigation on desktop and mobile', async ({ page }) => {
  await page.goto('/')

  const desktopNav = page.getByRole('navigation', { name: 'Primary navigation' })
  if (await desktopNav.isVisible()) {
    await desktopNav.getByRole('link', { name: 'How It Works' }).click()
  } else {
    await page.getByRole('button', { name: 'Open navigation menu' }).click()
    const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' })
    await expect(mobileNav).toBeVisible()
    await mobileNav.getByRole('link', { name: 'How It Works' }).click()
  }

  await expect(page).toHaveURL(/\/how-it-works$/)
  await expect(page.getByRole('heading', { level: 1, name: /clear steps/i })).toBeVisible()
})

test('renders an honest 404 page for unknown routes', async ({ page }) => {
  await page.goto('/this-page-does-not-exist')

  await expect(page.getByRole('heading', { level: 1, name: /this page does not exist/i })).toBeVisible()
  await expect(page.getByText('404', { exact: true })).toBeVisible()
})

test('keeps the login form honest about backend state', async ({ page }) => {
  await page.goto('/login')

  const submit = page.getByRole('button', { name: /^log in$/i })
  await expect(submit).toBeVisible()
  await expect(page.getByLabel(/email address/i)).toBeVisible()

  await expect(
    page.getByText(/authentication is not connected in this foundation preview/i),
  ).toHaveCount(0)

  if (await submit.isDisabled()) {
    // A disabled working form is only acceptable when the missing backend is named.
    await expect(page.getByText(/authentication backend is not configured/i)).toBeVisible()
    await expect(page.getByLabel(/email address/i)).toBeDisabled()
  }
})

test('guards the account route for signed-out visitors', async ({ page }) => {
  await page.goto('/account')

  await expect(page).toHaveURL(/\/login\?redirectTo=/)
  await expect(page.getByRole('heading', { level: 1, name: /log in to tutorconnect/i })).toBeVisible()
})

test('guards every workspace entry point for signed-out visitors', async ({ page }) => {
  const protectedPaths = [
    '/student',
    '/student/materials',
    '/student/assignments',
    '/student/progress',
    '/tutor',
    '/tutor/profile',
    '/tutor/materials',
    '/tutor/assignments',
    '/tutor/progress',
    '/admin',
    '/admin/verifications',
    '/admin/reports',
    '/messages',
    '/notifications',
    '/settings',
    '/classroom/00000000-0000-0000-0000-000000000000',
  ]

  for (const path of protectedPaths) {
    await page.goto(path)
    await expect(page, `${path} should redirect signed-out visitors`).toHaveURL(
      /\/login\?redirectTo=/,
    )
    await expect(
      page.getByRole('heading', { level: 1, name: /log in to tutorconnect/i }),
      `${path} should show the login page`,
    ).toBeVisible()
  }
})

test('does not present the contact form as connected', async ({ page }) => {
  await page.goto('/contact')

  await expect(page.getByLabel(/full name/i)).toBeDisabled()
  await expect(page.getByLabel(/^email$/i)).toBeDisabled()
  await expect(page.getByRole('button', { name: /send message/i })).toBeDisabled()
  await expect(page.getByText(/this form is a layout preview/i)).toBeVisible()
  await expect(page.getByText(/no support email is published yet/i)).toBeVisible()
})

test('scrolls cross-route hash links to their target', async ({ page }) => {
  await page.goto('/how-it-works#verification')

  await expect(
    page.getByRole('heading', { level: 2, name: /a profile earns its place/i }),
  ).toBeVisible()

  const target = page.locator('#verification')
  await expect
    .poll(
      () => target.evaluate((element) => Math.round(element.getBoundingClientRect().top)),
      { timeout: 5_000 },
    )
    .toBeLessThan(200)

  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  expect(
    await target.evaluate((element) => Math.round(element.getBoundingClientRect().top)),
  ).toBeGreaterThanOrEqual(0)
})

test('uses honest empty states for social proof', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByText(/no invented listings/i)).toBeVisible()
  await expect(page.getByText(/we don.t invent student stories/i)).toBeVisible()
})

test('renders recovery actions when a lazy route chunk fails', async ({ page }) => {
  await page.route(/\/assets\/home-[^/]+\.js$/, (route) => route.abort())
  await page.goto('/')

  await expect(page.getByRole('heading', { name: /this page hit a snag/i })).toBeVisible()
  await expect(page.getByRole('button', { name: /reload page/i })).toBeVisible()
  await expect(page.getByRole('link', { name: /back to home/i })).toHaveAttribute('href', '/')
  await expect(page.getByText(/nothing was saved or changed/i)).toBeVisible()
})

test('traps focus and closes the mobile menu with Escape', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Mobile navigation check')

  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'Open navigation menu' })
  await trigger.click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()

  for (let index = 0; index < 10; index += 1) {
    await page.keyboard.press('Tab')
  }

  expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true)

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('keeps social channels explicitly marked as launching soon', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByText(/social channels/i)).toBeVisible()
  await expect(page.getByText(/launching soon/i).first()).toBeVisible()
})

test('does not overflow horizontally on mobile', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Mobile layout check')

  for (const path of [
    '/',
    '/find-tutors',
    '/how-it-works',
    '/become-a-tutor',
    '/about',
    '/contact',
    '/terms',
    '/privacy',
  ]) {
    await page.goto(path)
    await page.getByRole('heading', { level: 1 }).waitFor()

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )

    expect(overflow, `${path} should not overflow horizontally`).toBeLessThanOrEqual(0)
  }
})

test('does not overflow horizontally at 320, 390, 768, 1024, or 1440 px', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'Breakpoint check runs once')
  test.setTimeout(180_000)

  const check = async (width: number) => {
    for (const path of [
      '/',
      '/find-tutors',
      '/how-it-works',
      '/login',
      '/register',
      '/register/student',
      '/register/tutor',
      '/forgot-password',
      '/reset-password',
      '/verify-email',
    ]) {
      await page.goto(path)
      await page.getByRole('heading', { level: 1 }).waitFor()

      const { overflow, offenders } = await page.evaluate(() => {
        const width = document.documentElement.clientWidth
        return {
          overflow: document.documentElement.scrollWidth - width,
          offenders: Array.from(document.querySelectorAll<HTMLElement>('body *'))
            .map((element) => {
              const rect = element.getBoundingClientRect()
              return {
                tag: element.tagName.toLowerCase(),
                className: typeof element.className === 'string' ? element.className : '',
                right: Math.round(rect.right),
                width: Math.round(rect.width),
                scrollWidth: element.scrollWidth,
                clientWidth: element.clientWidth,
              }
            })
            .filter((element) => element.right > width + 1 || element.scrollWidth > element.clientWidth + 1)
            .slice(0, 8),
        }
      })

      expect(
        overflow,
        `${path} should not overflow at ${width}px; offenders: ${JSON.stringify(offenders)}`,
      ).toBeLessThanOrEqual(0)
    }
  }

  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 })
    await check(width)
  }
})

test('keeps Join TutorConnect centered and fully visible without scrolling', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'Breakpoint check runs once')
  test.setTimeout(120_000)

  const viewports = [
    { width: 1440, height: 900 },
    { width: 1366, height: 768 },
    { width: 1280, height: 720 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 375, height: 667 },
    { width: 320, height: 844 },
  ]

  for (const viewport of viewports) {
    const label = `${viewport.width}x${viewport.height}`
    await page.setViewportSize(viewport)
    await page.goto('/register')

    await expect(
      page.getByRole('heading', { level: 1, name: /join tutorconnect/i }),
      `${label} headline`,
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: /continue as a student/i }),
      `${label} student action`,
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: /continue as a tutor/i }),
      `${label} tutor action`,
    ).toBeVisible()
    await expect(page.getByText(/already have an account/i), `${label} log in hint`).toBeVisible()

    await page.evaluate(() => document.fonts.ready)

    await expect
      .poll(
        () =>
          page.evaluate(
            () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
          ),
        { message: `${label} should not need vertical scrolling` },
      )
      .toBeLessThanOrEqual(0)
    await expect
      .poll(
        () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
        { message: `${label} should not overflow horizontally` },
      )
      .toBeLessThanOrEqual(0)

    const centers = await page.evaluate(() => {
      const width = document.documentElement.clientWidth
      const main = document.querySelector('main')
      const heading = main?.querySelector('h1')?.getBoundingClientRect()
      const cards = main?.querySelector('.grid')?.getBoundingClientRect()
      const offset = (rect?: DOMRect) =>
        rect ? Math.abs(rect.left + rect.width / 2 - width / 2) : Number.POSITIVE_INFINITY

      return { heading: offset(heading), cards: offset(cards) }
    })
    expect(centers.heading, `${label} headline should be centered`).toBeLessThanOrEqual(1)
    expect(centers.cards, `${label} role cards should be centered`).toBeLessThanOrEqual(1)
  }
})
