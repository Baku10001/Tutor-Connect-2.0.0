import { existsSync } from 'node:fs'

/**
 * Live QA environment loader.
 *
 * Loads the local, git-ignored credential files written by:
 *   npm run admin:create
 *   npm run test:users:create
 *
 * The suite talks to the real development backend with real signed-in users.
 * It is intentionally separate from `npm test` so the normal unit suite never
 * depends on network access or credentials.
 */

// The service layer only needs a browser-like storage for the Supabase auth
// session. Running in the Node environment keeps native File/Blob/FormData so
// storage uploads serialize exactly as they do in a browser.
if (typeof localStorage === 'undefined') {
  const store = new Map<string, string>()
  const memoryStorage = {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.get(key) ?? null
    },
    key(index: number) {
      return [...store.keys()][index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, value)
    },
  }
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: memoryStorage,
  })
}

for (const file of ['.env.test', '.env.admin']) {
  if (!existsSync(file)) {
    throw new Error(
      `Missing ${file}. Run "npm run test:users:create" and "npm run admin:create" first.`,
    )
  }
  process.loadEnvFile(file)
}

export const liveConfig = {
  url: import.meta.env.VITE_SUPABASE_URL ?? '',
  publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '',
  secretKey: process.env.SUPABASE_SECRET_KEY ?? '',
  student: {
    email: process.env.QA_STUDENT_EMAIL ?? '',
    password: process.env.QA_STUDENT_PASSWORD ?? '',
    id: process.env.QA_STUDENT_ID ?? '',
  },
  tutor: {
    email: process.env.QA_TUTOR_EMAIL ?? '',
    password: process.env.QA_TUTOR_PASSWORD ?? '',
    id: process.env.QA_TUTOR_ID ?? '',
  },
  admin: {
    email: process.env.ADMIN_EMAIL ?? '',
    password: process.env.ADMIN_PASSWORD ?? '',
    id: '',
  },
}

const missing = Object.entries({
  VITE_SUPABASE_URL: liveConfig.url,
  VITE_SUPABASE_PUBLISHABLE_KEY: liveConfig.publishableKey,
  SUPABASE_SECRET_KEY: liveConfig.secretKey,
  QA_STUDENT_EMAIL: liveConfig.student.email,
  QA_STUDENT_PASSWORD: liveConfig.student.password,
  QA_STUDENT_ID: liveConfig.student.id,
  QA_TUTOR_EMAIL: liveConfig.tutor.email,
  QA_TUTOR_PASSWORD: liveConfig.tutor.password,
  QA_TUTOR_ID: liveConfig.tutor.id,
  ADMIN_EMAIL: liveConfig.admin.email,
  ADMIN_PASSWORD: liveConfig.admin.password,
})
  .filter(([, value]) => !value)
  .map(([key]) => key)

if (missing.length > 0) {
  throw new Error(`Live QA configuration is incomplete: ${missing.join(', ')}`)
}

if (!/^https:\/\//i.test(liveConfig.url)) {
  throw new Error('Live QA requires an https:// Supabase project URL.')
}

const projectRef = new URL(liveConfig.url).hostname.split('.')[0]
if (projectRef !== 'vbyhdwuvoyoogiubumpg' && process.env.QA_ALLOW_ANY_PROJECT !== '1') {
  throw new Error(
    'This destructive live QA suite only runs against the tutorconnect-dev project. Set QA_ALLOW_ANY_PROJECT=1 to override deliberately.',
  )
}
