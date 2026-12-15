import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-api-version',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

const fullNamePattern = /^[\p{L}\p{M}\s'.-]+$/u
const phonePattern = /^\+?[\d\s().-]{7,20}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type CreateAccountPayload = {
  fullName: string
  email: string
  password: string
  role: 'student' | 'tutor'
  phone: string | null
  city: string | null
}

function parsePayload(
  body: unknown,
): { ok: true; value: CreateAccountPayload } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Send a valid account request.' }
  }

  const record = body as Record<string, unknown>
  const fullName = typeof record.fullName === 'string' ? record.fullName.trim() : ''
  if (fullName.length < 2 || fullName.length > 120 || !fullNamePattern.test(fullName)) {
    return {
      ok: false,
      error: 'Enter a full name using letters, spaces, apostrophes, periods, or hyphens.',
    }
  }

  const email = typeof record.email === 'string' ? record.email.trim().toLowerCase() : ''
  if (!email || email.length > 254 || !emailPattern.test(email)) {
    return { ok: false, error: 'Enter a valid email address.' }
  }

  const password = typeof record.password === 'string' ? record.password : ''
  if (
    password.length < 8 ||
    password.length > 72 ||
    !/[A-Za-z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    return {
      ok: false,
      error: 'Choose a password with at least 8 characters, including a letter and a number.',
    }
  }

  const role = record.role
  if (role !== 'student' && role !== 'tutor') {
    return { ok: false, error: 'Only student and tutor accounts can be created here.' }
  }

  const rawPhone = typeof record.phone === 'string' ? record.phone.trim() : ''
  if (rawPhone && (rawPhone.length > 20 || !phonePattern.test(rawPhone))) {
    return { ok: false, error: 'Enter a valid phone number.' }
  }

  const rawCity = typeof record.city === 'string' ? record.city.trim() : ''
  if (rawCity.length > 120) {
    return { ok: false, error: 'City cannot exceed 120 characters.' }
  }

  return {
    ok: true,
    value: {
      fullName,
      email,
      password,
      role,
      phone: rawPhone || null,
      city: rawCity || null,
    },
  }
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders })
  }
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey =
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEY')
  if (!supabaseUrl || !serviceKey) {
    console.error('admin-create-account is missing Supabase server credentials.')
    return json({ error: 'Account creation is not configured on the server.' }, 500)
  }

  const authorization = request.headers.get('Authorization') ?? ''
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1]?.trim()
  if (!token) {
    return json({ error: 'Sign in as an administrator to create accounts.' }, 401)
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  })

  const { data: callerData, error: callerError } = await admin.auth.getUser(token)
  if (callerError || !callerData.user) {
    return json({ error: 'Your session is not valid. Sign in again.' }, 401)
  }
  const callerId = callerData.user.id

  const [{ data: roleRow, error: roleError }, { data: profileRow, error: profileError }] =
    await Promise.all([
      admin.from('user_roles').select('role').eq('user_id', callerId).maybeSingle(),
      admin.from('profiles').select('account_status').eq('id', callerId).maybeSingle(),
    ])
  if (roleError || profileError) {
    console.error(
      'admin-create-account could not verify caller privileges',
      roleError,
      profileError,
    )
    return json({ error: 'Could not verify administrator access.' }, 500)
  }
  if (roleRow?.role !== 'admin' || profileRow?.account_status !== 'active') {
    return json({ error: 'Administrator access is required.' }, 403)
  }

  let rawBody: unknown
  try {
    rawBody = await request.json()
  } catch {
    return json({ error: 'Send a valid account request.' }, 400)
  }
  const parsed = parsePayload(rawBody)
  if (!parsed.ok) {
    return json({ error: parsed.error }, 400)
  }
  const input = parsed.value

  const { data: createdData, error: createError } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      full_name: input.fullName,
      requested_role: input.role,
      phone: input.phone,
    },
  })

  if (createError || !createdData?.user) {
    console.error('admin-create-account failed to create the auth user', createError)
    const code =
      createError && 'code' in createError && typeof createError.code === 'string'
        ? createError.code
        : ''
    const message = createError?.message?.toLowerCase() ?? ''
    if (
      code === 'email_exists' ||
      code === 'user_already_exists' ||
      message.includes('already been registered') ||
      message.includes('already exists')
    ) {
      return json({ error: 'An account already exists for this email address.' }, 409)
    }
    if (code === 'weak_password' || code === 'validation_failed') {
      return json(
        {
          error:
            'Supabase rejected the account details. Check the email and password and try again.',
        },
        400,
      )
    }
    return json(
      { error: 'The account could not be created. Check the details and try again.' },
      500,
    )
  }

  const userId = createdData.user.id
  try {
    // The auth trigger creates the profile, role, and role-specific rows.
    // Repair missing rows defensively so an account is never left half-created.
    if (input.city) {
      const { error: cityError } = await admin
        .from('profiles')
        .update({ city: input.city })
        .eq('id', userId)
      if (cityError) throw cityError
    }

    const { data: profile, error: profileCheckError } = await admin
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .maybeSingle()
    if (profileCheckError) throw profileCheckError
    if (!profile) {
      const { error: profileInsertError } = await admin
        .from('profiles')
        .insert({ id: userId, full_name: input.fullName, city: input.city })
      if (profileInsertError) throw profileInsertError
    }

    const { data: roleAfter, error: roleCheckError } = await admin
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle()
    if (roleCheckError) throw roleCheckError
    if (!roleAfter) {
      const { error: roleInsertError } = await admin
        .from('user_roles')
        .insert({ user_id: userId, role: input.role })
      if (roleInsertError) throw roleInsertError

      if (input.role === 'tutor') {
        const { error: tutorInsertError } = await admin
          .from('tutor_profiles')
          .upsert({ user_id: userId }, { onConflict: 'user_id' })
        if (tutorInsertError) throw tutorInsertError
      } else {
        const { error: studentInsertError } = await admin
          .from('student_profiles')
          .upsert({ user_id: userId }, { onConflict: 'user_id' })
        if (studentInsertError) throw studentInsertError
      }
    }

    const { error: auditError } = await admin.from('admin_actions').insert({
      actor_id: callerId,
      action: 'user.created',
      target_type: 'profile',
      target_id: userId,
      metadata: { role: input.role, email: input.email },
    })
    if (auditError) {
      // Keep the created account, but leave a clear server log for the operator.
      console.error('admin-create-account could not write the audit action', auditError)
    }
  } catch (error) {
    console.error('admin-create-account post-create setup failed', error)
    return json(
      {
        user: {
          id: userId,
          email: input.email,
          full_name: input.fullName,
          role: input.role,
        },
        warning: 'Account created, but some optional setup could not be completed.',
      },
      201,
    )
  }

  return json(
    {
      user: {
        id: userId,
        email: input.email,
        full_name: input.fullName,
        role: input.role,
      },
    },
    201,
  )
})
