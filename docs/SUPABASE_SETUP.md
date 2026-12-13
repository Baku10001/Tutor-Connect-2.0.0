# Supabase Setup — Phase 2 Authentication

**Status:** The Phase 2 application code and migration are written. This workspace has **no Supabase project or credentials**, so live auth, email delivery, and RLS have not been verified here. Follow this runbook to connect a development project, then complete the checklist at the end.

The public marketing site runs without Supabase. Auth forms stay disabled and show an explicit "backend not configured" notice until both browser-safe values exist.

---

## 1. Create the development project

1. Sign in at [supabase.com](https://supabase.com) and create a project named `tutorconnect-dev`.
2. Choose the region closest to the intended users and save the database password in a password manager.
3. Wait for provisioning to finish.

Supabase Free permits two active projects and pauses inactive projects after about a week. This is a development project, not production.

## 2. Add browser-safe environment values

In **Project Settings → API**, copy:

- **Project URL**, for example `https://abcdefghijkl.supabase.co`
- **Publishable key**, for example `sb_publishable_…`

Then create `.env.local` from the committed example:

```bash
cp .env.example .env.local
```

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
VITE_APP_URL=http://localhost:5173
```

Restart `npm run dev` after changing environment files. Vite only reads them at startup.

**Never** put the secret key in a `VITE_` variable, `.env.local`, the browser, a URL, or git. The publishable key is safe to expose because RLS and grants protect the data.

## 3. Apply the Phase 2 migration

The migration is [`supabase/migrations/20261213000100_phase2_auth.sql`](../supabase/migrations/20261213000100_phase2_auth.sql). It creates:

- `app_role`, `account_status`, and `verification_status` enums
- `profiles`, `user_roles`, `profile_contacts`
- `student_profiles`, `tutor_profiles`, `tutor_subjects`
- `education_levels`, `subject_categories`, `subjects`
- `platform_settings`
- Private helper functions, protected-field triggers, and the `auth.users` signup trigger
- RLS policies, least-privilege grants, and safe catalog/settings seed data

### Option A — Supabase CLI (recommended)

```bash
npx supabase init
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase db push
```

`supabase init` creates the local project config without requiring Docker; `link` and `db push` only need the hosted project.

The CLI may ask for the database password. Use the project's database password, not the publishable or secret API key.

### Option B — SQL editor (development only)

Open **SQL Editor**, paste the entire migration, and run it once. This is acceptable for a disposable development project. The CLI path is preferred because it records migration history.

### Verify the migration

In the SQL editor:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;

select key, value, is_public from public.platform_settings order by key;
select slug, name from public.subjects order by name;
```

Expected: the Phase 2 tables exist, six education levels and twelve subjects are seeded, and `platform_settings` contains `site_name`, `support_email` (null), and the documented limits.

If the migration fails, do not hand-edit the hosted schema into a partial state. Fix the SQL locally and re-run it on a fresh development project.

## 4. Configure Authentication

In **Authentication → Providers → Email**:

- Enable the Email provider.
- Enable **Confirm email**.
- Keep email/password sign-in enabled.
- Disable anonymous sign-ins.

In **Authentication → URL Configuration**:

| Setting | Development value |
|---|---|
| Site URL | `http://localhost:5173` |
| Redirect URLs | `http://localhost:5173/**` |

Add the production Cloudflare Pages URL and its `/**` redirect pattern later. Recovery and verification emails will not return to the app if these values are missing.

In **Authentication → Policies / Settings**:

- Require at least 8 characters, with letters and numbers, to match the client schemas.
- Set a short JWT expiry (for example one hour) with refresh-token rotation.
- Keep auth rate limits enabled.

### Email delivery

Supabase's built-in email service is heavily rate-limited and is not suitable for real verification or recovery volume. Before relying on the flow, configure a free SMTP provider such as Resend or Brevo in **Authentication → SMTP Settings**, then send a test verification and recovery email.

Update the verification and recovery templates so they:

- Name TutorConnect.
- State that the link expires and can be used once.
- Tell the recipient to ignore the message if they did not request it.
- Do not promise support through an unmonitored address.

Reference templates are committed at [`supabase/templates/confirmation.html`](../supabase/templates/confirmation.html) and [`supabase/templates/recovery.html`](../supabase/templates/recovery.html). Paste their HTML into the dashboard, or keep the dashboard templates and apply the same rules. Suggested subjects:

- `Confirm your TutorConnect email`
- `Reset your TutorConnect password`

**PKCE note:** recovery links are verified in the same browser that requested them. Opening a recovery link in a different browser can fail because the code verifier is stored locally. This is expected with the configured PKCE flow.

**Sign-out scope:** normal sign-out affects only the current browser. A completed password reset calls Supabase's global sign-out and only claims "existing sessions have been revoked" when that call succeeds. Verify this in the checklist below.

## 5. Create the first administrator

Admin cannot be self-registered and cannot be granted from browser metadata. Use the local script:

```bash
cp .env.admin.example .env.admin
# edit .env.admin with SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_EMAIL,
# ADMIN_PASSWORD, and ADMIN_FULL_NAME
npm run admin:create
```

The script:

- Reads the **secret** key only from `.env.admin` or the process environment.
- Creates the auth user with a confirmed email, or finds the existing user.
- Repairs a missing profile if the user predates the migration.
- Upserts the single role row to `admin`.
- Verifies the role and prints only the email, user ID, and role.
- Never prints the password or secret key.

`.env.admin` is git-ignored. Use a unique password of at least 12 characters. Do not reuse a development admin password in production. If the email already exists, the script promotes that account without changing its password; sign in with the existing password or use the recovery flow.

Alternative: create the user in the dashboard, then run the equivalent SQL as a trusted operator:

```sql
insert into public.user_roles (user_id, role)
values ('the-auth-user-uuid', 'admin')
on conflict (user_id) do update set role = excluded.role;
```

Never expose this SQL through the client or an unauthenticated endpoint.

## 6. Verify the auth journey

With `npm run dev` running:

1. Open `/register/student`, create an account, and confirm the verification email arrives.
2. Open the link and confirm `/verify-email` reports success.
3. Sign in, confirm `/account` shows the student role and real profile data, then sign out.
4. Repeat with `/register/tutor`; confirm the subject list loads and the account shows the tutor role.
5. Open `/forgot-password`, request a link, use it, set a new password, and confirm old sessions are revoked.
6. While signed out, open `/account`; confirm the app redirects to `/login?redirectTo=%2Faccount`.
7. Try to sign in before confirming an email; confirm the unconfirmed-email message and resend action.
8. Try to open `/login` while signed in; confirm the guard sends you to the account or verification page.

## 7. RLS and privilege checks

Run these in the SQL editor as the `postgres` role, or use the REST API with each user's session.

```sql
-- Every Phase 2 table has RLS enabled.
select relname, relrowsecurity
from pg_class
where relnamespace = 'public'::regnamespace
  and relname in (
    'profiles', 'user_roles', 'profile_contacts',
    'student_profiles', 'tutor_profiles', 'tutor_subjects',
    'education_levels', 'subject_categories', 'subjects', 'platform_settings'
  )
order by relname;

-- Anon can read only active catalog rows and public settings.
-- It has no table-level SELECT grant on profiles, user_roles, or contacts.
```

Expected behavior:

| Check | Expected |
|---|---|
| Anonymous `select` on `profiles` | Permission denied (no grant) |
| Signed-in student selecting own profile | One row |
| Signed-in student selecting another profile | Zero rows |
| Signed-in student reading `user_roles` | Own role only |
| Browser inserting or updating `user_roles` | Denied (no grant) |
| Verified active user updating own `full_name` | Allowed |
| User changing `account_status` | Denied by column grant and protected-field trigger |
| Unverified user updating own profile | Zero rows / denied by policy |
| Tutor changing `verification_status` or `is_published` | Denied by column grant and trigger |
| Anonymous reading inactive subjects | Zero rows |
| Admin reading profiles and roles | Allowed |

Use the Supabase dashboard's SQL editor with `set role authenticated` plus `request.jwt.claims` only for controlled local experiments. Prefer real browser sessions for end-to-end checks.

## 8. Common failures

| Symptom | Likely cause | Fix |
|---|---|---|
| Forms stay disabled and the amber notice is visible | Browser-safe env values missing or dev server not restarted | Fill `.env.local`, restart Vite |
| Forms stay disabled even though `.env.local` has values | URL is not https/localhost, or a secret/`service_role` key was pasted as the publishable key (deliberately rejected) | Use the project https URL and the publishable key; restart |
| `Invalid API key` | Wrong key, legacy key on a new client, or stray spaces | Re-copy the publishable key; restart |
| `Database error saving new user` | Migration not applied, trigger missing, or seed/catalog error | Apply the full migration on a clean project |
| Verification email never arrives | SMTP not configured, rate limit, or spam filtering | Configure SMTP, check auth logs, wait for the rate limit, check spam |
| Recovery link says invalid/expired | Link reused, expired, or opened in a different browser with PKCE | Request a new link in the same browser |
| Account page says profile unavailable | Signup trigger did not create rows, or RLS/grant mismatch | Inspect `profiles` / `user_roles` for that auth user; re-run setup |
| Admin script reports missing env | `.env.admin` absent or incomplete | Copy `.env.admin.example` and fill every required value |
| Admin script says publishable key | Secret key not used | Use the `sb_secret_…` key, never the publishable key |

## 9. Phase 2 completion checklist

Mark these only after a live project passes them:

- [ ] `.env.local` has the project URL and publishable key; secret key is absent.
- [ ] Migration applied cleanly and seed counts match.
- [ ] Email confirmation and SMTP configured; test messages delivered.
- [ ] Site URL and redirect allowlist include localhost and the production domain.
- [ ] Student registration → verification → login → account → logout passes.
- [ ] Tutor registration with real seeded subjects passes.
- [ ] Recovery link updates the password; the reset signs out other sessions, and the old password no longer works.
- [ ] Protected-route redirect and unverified-user redirect pass.
- [ ] RLS allow/deny checks above pass for anon, student, tutor, and admin.
- [ ] First admin created with `npm run admin:create`; role survives sign-out/in.
- [ ] No secret key appears in the built bundle, browser network payloads, logs, or git.
- [ ] Responsive auth pages reviewed at 320, 390, 768, 1024, and 1440 px.

Until this checklist is complete, keep the honest "account backend not configured" and "not live-verified" language in project docs.
