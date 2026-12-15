/**
 * Promotes (or creates) the first TutorConnect administrator.
 *
 * Run locally with:
 *   copy .env.admin.example .env.admin   (Windows)
 *   cp .env.admin.example .env.admin     (macOS/Linux)
 *   npm run admin:create
 *
 * The secret key is read only from the local, git-ignored `.env.admin` file or
 * the process environment. It is never bundled, logged, or written anywhere.
 * Admin is granted here through the server-side role table, never through
 * user-editable signup metadata.
 */
import { createClient } from '@supabase/supabase-js'

function loadAdminEnv() {
  try {
    process.loadEnvFile('.env.admin')
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
}

function required(name) {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`Missing ${name}. Add it to .env.admin (see .env.admin.example).`)
  }
  return value
}

function isPublishableKey(key) {
  if (key.startsWith('sb_publishable_')) return true
  if (!key.includes('.')) return false

  try {
    const payload = key.split('.')[1]
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    const claims = JSON.parse(atob(padded))
    return claims.role === 'anon'
  } catch {
    return false
  }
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

  throw new Error('More than 10,000 auth users exist. Promote this admin in the Supabase dashboard.')
}

async function ensureProfile(admin, userId, fallbackName) {
  const { data: profile, error: lookupError } = await admin
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle()

  if (lookupError) throw lookupError
  if (profile) return

  const fullName = fallbackName.trim().slice(0, 120) || 'Platform Owner'
  const { error: insertError } = await admin
    .from('profiles')
    .insert({ id: userId, full_name: fullName })

  if (insertError) throw insertError
}

async function main() {
  loadAdminEnv()

  const url = required('SUPABASE_URL')
  const secretKey = required('SUPABASE_SECRET_KEY')
  const email = required('ADMIN_EMAIL').toLowerCase()
  const password = required('ADMIN_PASSWORD')
  const fullName = process.env.ADMIN_FULL_NAME?.trim() || 'Platform Owner'

  if (!/^https:\/\/.+/i.test(url)) {
    throw new Error('SUPABASE_URL must be the https URL from the Supabase dashboard.')
  }

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL is not a valid email address.')
  }

  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters. Use a unique password.')
  }

  if (isPublishableKey(secretKey) || secretKey === process.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error('That is a publishable key. Use the secret key from the Supabase dashboard.')
  }

  const admin = createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  })

  const existing = await findUserByEmail(admin, email)
  let user = existing

  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        requested_role: 'student',
      },
    })

    if (error) throw error
    user = data.user
  } else {
    const { error } = await admin.auth.admin.updateUserById(user.id, {
      email_confirm: true,
    })
    if (error) throw error
  }

  if (!user) {
    throw new Error('Supabase did not return the admin user after creation.')
  }

  // The auth trigger creates these rows for new users. Repair them if the
  // account existed before the Phase 2 migration was applied.
  await ensureProfile(admin, user.id, fullName)

  const { error: roleError } = await admin.from('user_roles').upsert(
    {
      user_id: user.id,
      role: 'admin',
      granted_by: null,
    },
    { onConflict: 'user_id' },
  )

  if (roleError) throw roleError

  const { data: role, error: verifyError } = await admin
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle()

  if (verifyError) throw verifyError
  if (role?.role !== 'admin') {
    throw new Error('The role write completed but the admin role could not be verified.')
  }

  console.log('\nAdmin ready.')
  console.log(`  Email:   ${email}`)
  console.log(`  User ID: ${user.id}`)
  console.log('  Role:    admin')
  console.log('\nSign in at /login, then open /account. Never share or commit .env.admin.\n')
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

main().catch((error) => {
  console.error(`\nAdmin bootstrap failed: ${describeError(error)}\n`)
  process.exitCode = 1
})
