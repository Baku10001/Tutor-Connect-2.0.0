import { createClient } from 'npm:@supabase/supabase-js@2'

import { buildPartialWarning, parsePayload, resolveCors, type SetupIssue } from './logic.ts'

type SupabaseAdmin = ReturnType<typeof createClient>

function json(
  body: Record<string, unknown>,
  status: number,
  headers: Record<string, string>,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  })
}

async function repairRoleProfile(
  admin: SupabaseAdmin,
  userId: string,
  role: 'student' | 'tutor',
  issues: SetupIssue[],
) {
  const table = role === 'tutor' ? 'tutor_profiles' : 'student_profiles'
  const { data: existing, error: checkError } = await admin
    .from(table)
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle()
  if (checkError) {
    console.error(`admin-create-account could not check ${table}`, checkError)
    issues.push('role_profile')
    return
  }
  if (existing) return

  const { error: insertError } = await admin
    .from(table)
    .upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true })
  if (insertError) {
    console.error(`admin-create-account could not repair ${table}`, insertError)
    issues.push('role_profile')
  }
}

Deno.serve(async (request) => {
  const cors = resolveCors(
    request.headers.get('Origin'),
    Deno.env.get('ALLOWED_ORIGINS'),
  )
  if (!cors.allowed) {
    return json({ error: 'Origin not allowed.' }, 403, cors.headers)
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors.headers })
  }
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405, cors.headers)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey =
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEY')
  if (!supabaseUrl || !serviceKey) {
    console.error('admin-create-account is missing Supabase server credentials.')
    return json({ error: 'Account creation is not configured on the server.' }, 500, cors.headers)
  }

  const authorization = request.headers.get('Authorization') ?? ''
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1]?.trim()
  if (!token) {
    return json(
      { error: 'Sign in as an administrator to create accounts.' },
      401,
      cors.headers,
    )
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  })

  const { data: callerData, error: callerError } = await admin.auth.getUser(token)
  if (callerError || !callerData.user) {
    return json({ error: 'Your session is not valid. Sign in again.' }, 401, cors.headers)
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
    return json({ error: 'Could not verify administrator access.' }, 500, cors.headers)
  }
  if (roleRow?.role !== 'admin' || profileRow?.account_status !== 'active') {
    return json({ error: 'Administrator access is required.' }, 403, cors.headers)
  }

  let rawBody: unknown
  try {
    rawBody = await request.json()
  } catch {
    return json({ error: 'Send a valid account request.' }, 400, cors.headers)
  }
  const parsed = parsePayload(rawBody)
  if (!parsed.ok) {
    return json({ error: parsed.error }, 400, cors.headers)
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
      return json(
        { error: 'An account already exists for this email address.' },
        409,
        cors.headers,
      )
    }
    if (code === 'weak_password' || code === 'validation_failed') {
      return json(
        {
          error:
            'Supabase rejected the account details. Check the email and password and try again.',
        },
        400,
        cors.headers,
      )
    }
    return json(
      { error: 'The account could not be created. Check the details and try again.' },
      500,
      cors.headers,
    )
  }

  const userId = createdData.user.id
  const issues: SetupIssue[] = []

  try {
    // The auth trigger creates the profile, role, and role-specific rows.
    // Repair each missing piece independently so a partial trigger never
    // leaves an account half-created.
    if (input.city) {
      const { error: cityError } = await admin
        .from('profiles')
        .update({ city: input.city })
        .eq('id', userId)
      if (cityError) {
        console.error('admin-create-account could not set city', cityError)
        issues.push('city')
      }
    }

    const { data: profile, error: profileCheckError } = await admin
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .maybeSingle()
    if (profileCheckError) {
      console.error('admin-create-account could not check profile', profileCheckError)
      issues.push('profile')
    } else if (!profile) {
      const { error: profileInsertError } = await admin
        .from('profiles')
        .insert({ id: userId, full_name: input.fullName, city: input.city })
      if (profileInsertError) {
        console.error('admin-create-account could not insert profile', profileInsertError)
        issues.push('profile')
      }
    }

    let effectiveRole: 'student' | 'tutor' = input.role
    const { data: roleAfter, error: roleCheckError } = await admin
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle()
    if (roleCheckError) {
      console.error('admin-create-account could not check role', roleCheckError)
      issues.push('role')
    } else if (!roleAfter) {
      const { error: roleInsertError } = await admin
        .from('user_roles')
        .insert({ user_id: userId, role: input.role })
      if (roleInsertError) {
        console.error('admin-create-account could not insert role', roleInsertError)
        issues.push('role')
      }
    } else if (roleAfter.role === 'student' || roleAfter.role === 'tutor') {
      effectiveRole = roleAfter.role
    } else {
      issues.push('role_mismatch')
    }

    // Check the role-specific row even when user_roles already existed: the
    // trigger can create one without the other.
    await repairRoleProfile(admin, userId, effectiveRole, issues)

    const { error: auditError } = await admin.from('admin_actions').insert({
      actor_id: callerId,
      action: 'user.created',
      target_type: 'profile',
      target_id: userId,
      metadata: { role: effectiveRole, email: input.email, issues },
    })
    if (auditError) {
      console.error('admin-create-account could not write the audit action', auditError)
      issues.push('audit')
    }
  } catch (error) {
    console.error('admin-create-account post-create setup failed', error)
    issues.push('setup')
  }

  const user = {
    id: userId,
    email: input.email,
    full_name: input.fullName,
    role: input.role,
  }

  if (issues.length > 0) {
    return json(
      {
        status: 'partial',
        user,
        warning: buildPartialWarning(issues),
        issues: Array.from(new Set(issues)),
      },
      200,
      cors.headers,
    )
  }

  return json({ status: 'created', user }, 201, cors.headers)
})
