import { mkdirSync } from 'node:fs'

import { chromium } from 'playwright'

const baseUrl = process.env.SCREENSHOT_BASE_URL ?? 'http://127.0.0.1:4173'
const outputDir = process.env.SCREENSHOT_DIR ?? 'screenshots'

mkdirSync(outputDir, { recursive: true })

const shots = [
  { name: 'home-desktop', path: '/', viewport: { width: 1440, height: 1000 } },
  { name: 'home-mobile', path: '/', viewport: { width: 390, height: 844 } },
  {
    name: 'find-tutors-desktop',
    path: '/find-tutors',
    viewport: { width: 1440, height: 1000 },
  },
  {
    name: 'how-it-works-mobile',
    path: '/how-it-works',
    viewport: { width: 390, height: 844 },
  },
  {
    name: 'design-system-desktop',
    path: '/design-system',
    viewport: { width: 1440, height: 1000 },
  },
  { name: 'login-320', path: '/login', viewport: { width: 320, height: 844 } },
  { name: 'login-mobile', path: '/login', viewport: { width: 390, height: 844 } },
  { name: 'login-tablet', path: '/login', viewport: { width: 768, height: 1000 } },
  { name: 'login-laptop', path: '/login', viewport: { width: 1024, height: 1000 } },
  { name: 'login-desktop', path: '/login', viewport: { width: 1440, height: 1000 } },
  {
    name: 'register-student-desktop',
    path: '/register/student',
    viewport: { width: 1440, height: 1000 },
  },
  {
    name: 'register-student-320',
    path: '/register/student',
    viewport: { width: 320, height: 844 },
  },
  {
    name: 'register-tutor-mobile',
    path: '/register/tutor',
    viewport: { width: 390, height: 844 },
  },
  {
    name: 'forgot-password-mobile',
    path: '/forgot-password',
    viewport: { width: 390, height: 844 },
  },
  {
    name: 'reset-password-mobile',
    path: '/reset-password',
    viewport: { width: 390, height: 844 },
  },
  {
    name: 'verify-email-mobile',
    path: '/verify-email',
    viewport: { width: 390, height: 844 },
  },
]

const browser = await chromium.launch()

for (const shot of shots) {
  const context = await browser.newContext({
    viewport: shot.viewport,
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()

  await page.goto(`${baseUrl}${shot.path}`, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(250)

  await page.screenshot({
    path: `${outputDir}/${shot.name}.png`,
    fullPage: true,
  })

  console.log(`Captured ${shot.name}`)
  await context.close()
}

await browser.close()
