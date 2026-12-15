# Supabase Setup — Authentication through Administration

**Status (2026-12-14):** The development project `tutorconnect-dev` is linked and all Phase 2–9 migrations are applied. The public schema linter passes, the public catalogue and search work anonymously, private tables deny anonymous reads, and the public Playwright suite passes against the configured build. The first administrator, authenticated RLS/storage/realtime checks, custom SMTP, backups, monitoring, and hosting are still pending. Nothing in this document should be read as production verification.

The public marketing site runs without Supabase. Without browser-safe env values, data-backed pages show explicit "backend not configured" states and auth forms stay disabled.

---

## 1. Current development project

| Item | Value |
|---|---|
| Project | `tutorconnect-dev` |
| Region | `ap-south-1` |
| Database | PostgreSQL 17.12 |
| Project ref | `vbyhdwuvoyoogiubumpg` |
| Auth email provider | Enabled |
| Confirm email | Required (`mailer_autoconfirm = false`) |
| Anonymous sign-ins | Disabled |
| Custom SMTP | Not configured or verified |
| Hosting | Deferred; no host configured |

Do not paste the secret key into chat, tickets, logs, or docs. It belongs only in the local, git-ignored `.env.admin` file used by the first-admin script.

## 2. Browser-safe environment values

`.env.local` is git-ignored and contains only browser-safe values:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
VITE_APP_URL=http://localhost:5173
```

Restart `npm run dev` after changing environment files; Vite reads them at startup. **Never** put the secret key in a `VITE_` variable, `.env.local`, the browser, a URL, or git. The publishable key is safe to expose because grants and Row Level Security protect the data.

## 3. Migration order and application

The migrations are applied in filename order:

| Version | Scope |
|---|---|
| `20261213000100_phase2_auth.sql` | Identity, roles, profiles, catalogue, settings, signup trigger |
| `20261214000100_phase3_marketplace.sql` | Tutor verification, qualifications, certificates, modes, availability, search, favourites, storage |
| `20261214000200_phase4_bookings.sql` | Bookings, participants, events, reschedules, notifications, reminder sync |
| `20261214000300_phase5_dashboards.sql` | Student and tutor dashboard aggregates |
| `20261214000400_phase6_messaging.sql` | Conversations, messages, attachments, realtime publication |
| `20261214000500_phase7_learning.sql` | Materials, assignments, submissions, progress, reviews, learning storage |
| `20261214000600_phase8_classrooms.sql` | Classroom links, Jitsi fallback, session lifecycle |
| `20261214000700_phase9_admin.sql` | Admin RPCs, reports, certificate verification, settings, audit |
| `20261214000800_lint_fixes.sql` | Lint follow-up for reschedule/admin verification functions |
| `20261214000900_publish_completion_guard.sql` | Auto-unpublish below 80% completion; reject publishing incomplete profiles |

### CLI path (used for this project)

```bash
npx supabase init
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase db push --remote --dry-run
npx supabase db push --remote
npx supabase migration list --remote
npx supabase db lint --remote --schema public --level warning --fail-on error
```

The CLI version used here (3.6) pushes through the Management API and did not require the database password. Older CLI versions may prompt for it; use the project's database password, never the publishable or secret API key. `supabase init` only creates local config and does not need Docker.

### SQL editor path (disposable development only)

Paste each migration in filename order into **SQL Editor** and run it once. This does not record CLI migration history. Prefer the CLI on a project that will be kept.

### Current migration state

- All ten versions above are recorded remotely.
- `supabase db lint --remote --schema public` reports **no schema errors**.
- `src/types/database.types.ts` was generated from the linked project with `supabase gen types typescript --linked --schema public`.

### Verify catalog seeds

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;

select key, value, is_public from public.platform_settings order by key;
select slug, name from public.subjects order by name;
```

Expected: the Phase 2–9 tables exist, twelve subjects and six education levels are seeded, and `platform_settings` contains `site_name`, `support_email` (null), and the documented limits.

## 4. Authentication settings

In **Authentication → Providers → Email**, keep the Email provider on, **Confirm email** enabled, email/password sign-in enabled, and anonymous sign-ins disabled. The live `/auth/v1/settings` response currently confirms email enabled, confirmation required, and anonymous sign-ins off.

In **Authentication → URL Configuration**, set:

| Setting | Development value |
|---|---|
| Site URL | `http://localhost:5173` |
| Redirect URLs | `http://localhost:5173/**` |

**Not yet verified.** If the Site URL still points at a different port or the redirect allowlist is empty, confirmation and recovery links will not return to the app. Add the production host and `/**` pattern only when hosting is approved.

In **Authentication → Policies / Settings**, require at least 8 characters with letters and numbers, keep rate limits on, and use a short JWT expiry with refresh-token rotation. The password policy and rate-limit values have not been audited against the client schemas yet.

### Email delivery

The project currently uses Supabase's built-in email sender, which is heavily rate-limited and not suitable for production volume. Before relying on verification or recovery, configure a free SMTP provider (for example Resend or Brevo), send test messages, and confirm the templates.

Reference templates are committed at [`supabase/templates/confirmation.html`](../supabase/templates/confirmation.html) and [`supabase/templates/recovery.html`](../supabase/templates/recovery.html). Suggested subjects:

- `Confirm your TutorConnect email`
- `Reset your TutorConnect password`

**PKCE note:** recovery links are verified in the same browser that requested them. Opening one in a different browser can fail because the code verifier is stored locally. This is expected with the configured PKCE flow.

**Sign-out scope:** normal sign-out affects only the current browser. A completed password reset calls Supabase's global sign-out and only claims "existing sessions have been revoked" when that call succeeds.

## 5. Create the first administrator

Admin cannot be self-registered and cannot be granted from browser metadata. The first admin is still pending. Use the local script:

```bash
cp .env.admin.example .env.admin
# fill in SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_EMAIL,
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

Use a unique password of at least 12 characters. If the email already exists, the script promotes that account without changing its password. `.env.admin` is git-ignored.

Alternative: create the user in the dashboard, then run the equivalent SQL as a trusted operator:

```sql
insert into public.user_roles (user_id, role)
values ('the-auth-user-uuid', 'admin')
on conflict (user_id) do update set role = excluded.role;
```

Never expose this SQL through the client or an unauthenticated endpoint.

## 6. What has been verified live

Run from the workspace on 2026-12-14:

| Check | Result |
|---|---|
| Project reachability and auth health | Healthy (`GoTrue v2.199.0`) |
| Applied migrations | All ten match local history |
| Public schema lint | No errors |
| Generated database types | Created at `src/types/database.types.ts` |
| Anonymous `subjects` / `education_levels` reads | `200` with seeded rows |
| Anonymous `search_tutors` RPC | `200`, empty result (no tutors yet) |
| Anonymous `profiles` read | `200 []`; column-filtered grant and verified-tutor policy |
| Anonymous `bookings` read | `401`, SQLSTATE `42501`, permission denied |
| Anonymous `messages` read | `401`, SQLSTATE `42501`, permission denied |
| Public Playwright suite against configured build | 59 passed, 3 intentional mobile-only skips |

Still unverified:

- Signup, confirmation email delivery, login, recovery, and global sign-out with real accounts.
- Authenticated RLS for student, tutor, and admin.
- Private storage policies and signed URLs.
- Realtime delivery and reconnect behavior.
- Concurrent booking prevention, timezone/DST, and reminder dedupe at runtime.
- Classroom participant checks and session lifecycle.
- Admin RPC boundaries, certificate review, report lifecycle, and audit writes.

## 7. Authenticated verification checklist

With `npm run dev` running and a confirmed admin account:

1. Run `npm run admin:create`, sign in at `/login`, and confirm `/admin` opens while `/student` and `/tutor` workspace routes reject the admin role.
2. Create one student and one tutor account. If using the app's registration, confirm the emails; otherwise use the Supabase admin API for development-only confirmed accounts.
3. Student: complete onboarding, save a tutor, request a booking, cancel or reschedule it, and open the notifications page.
4. Tutor: complete the workspace, add subjects/services/availability, submit verification, and confirm the profile is not public before approval.
5. Admin: approve the tutor, inspect qualifications/certificates, publish the profile, and confirm it appears in `/find-tutors` only after approval and publishing.
6. Student and tutor: accept/decline, reschedule, complete, review, message, attach files, and check read receipts. Use two browsers for realtime.
7. Tutor: upload a material and an assignment; student submits text plus a file; tutor grades it; student sees the grade and progress.
8. Both participants: open `/classroom/:bookingId`; a non-participant must be rejected. Open an external meeting link in a new tab; test the Jitsi fallback only as a labelled fallback.
9. Admin: hide/restore a review, resolve a report, change a non-admin user's status, edit a subject, and confirm the audit log has entries.
10. Re-run `npm run check`, `npm run e2e`, and the SQL/REST RLS matrix with real sessions.

## 8. RLS and privilege matrix

Run SQL checks in the dashboard as `postgres`, and prefer real browser sessions for end-to-end allow/deny tests.

```sql
-- Every application table should have RLS enabled.
select relname, relrowsecurity
from pg_class
where relnamespace = 'public'::regnamespace
  and relkind = 'r'
order by relname;

-- Inspect grants for the tables that must stay private.
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('profiles', 'bookings', 'messages', 'tutor_certificates')
order by table_name, grantee, privilege_type;
```

Expected behavior:

| Check | Expected |
|---|---|
| Anonymous `select` on `subjects` / `education_levels` | Active rows only |
| Anonymous `search_tutors` | Only verified, published, complete, active tutors |
| Anonymous `profiles` / `tutor_profiles` | Only rows for verified published tutors; empty today |
| Anonymous `bookings`, `messages`, `conversations`, `notifications` | Permission denied at grant level |
| Student selecting own profile | One row |
| Student selecting another student's private data | Zero rows |
| Student reading `user_roles` | Own role only |
| Browser inserting/updating `user_roles` | Denied |
| Verified active user updating own `full_name` | Allowed |
| User changing `account_status` or another protected column | Denied by grant and trigger |
| Tutor changing `verification_status` or `is_published` | Denied by grant and trigger |
| Tutor reading another tutor's private certificates | Zero rows |
| Admin reading private profiles, certificates, reports, audit | Allowed via admin policy/RPC |
| Non-participant reading a booking, message, or classroom | Zero rows / denied |
| Student editing a submission's grade fields | Denied by protection trigger |
| Notification duplicate reminder for the same session | Deduplicated |

Use the dashboard SQL editor with `set role authenticated` and `request.jwt.claims` only for controlled experiments. Real browser sessions are required for the final matrix.

## 9. Common failures

| Symptom | Likely cause | Fix |
|---|---|---|
| Forms stay disabled and the amber notice is visible | Browser-safe env values missing or dev server not restarted | Fill `.env.local`, restart Vite |
| Forms stay disabled even though `.env.local` has values | URL is not https/localhost, or a secret/`service_role` key was pasted as the publishable key (deliberately rejected) | Use the project https URL and publishable key; restart |
| `Invalid API key` | Wrong key, legacy key on a new client, or stray spaces | Re-copy the publishable key; restart |
| `Database error saving new user` | Migrations not applied, trigger missing, or seed/catalog error | Apply all migrations in order on a clean project |
| Verification email never arrives | SMTP not configured, rate limit, Site URL/redirect mismatch, or spam filtering | Configure SMTP and URLs, check auth logs, wait, check spam |
| Recovery link says invalid/expired | Link reused, expired, or opened in a different browser with PKCE | Request a new link in the same browser |
| Account page says profile unavailable | Signup trigger did not create rows, or RLS/grant mismatch | Inspect `profiles` / `user_roles` for that auth user |
| Admin script reports missing env | `.env.admin` absent or incomplete | Copy `.env.admin.example` and fill every required value |
| Admin script says publishable key | Secret key not used | Use the `sb_secret_…` key, never the publishable key |
| A signed-out visitor reaches a dashboard | Route guard or role guard missing | Check `RequireAuth` / `RequireRole` in `src/app/router.tsx`; fix in code, not RLS |
| A published tutor does not appear | Verification, publishing, or profile completion failed | Check `tutor_profiles.verification_status`, `is_published`, and completion fields |

## 10. Completion checklist

Mark these only after a live project passes them:

- [x] `.env.local` has the project URL and publishable key; no secret key is present.
- [x] All ten migrations applied cleanly; remote history matches local files.
- [x] Public schema lint is clean.
- [x] Database types generated from the linked project.
- [x] Anonymous catalogue/search reads and private-table denials verified.
- [x] Public Playwright suite passes against the configured build.
- [ ] Email confirmation and custom SMTP configured; test messages delivered.
- [ ] Site URL and redirect allowlist include localhost and, later, the production host.
- [ ] Student registration → verification → login → account → logout passes.
- [ ] Tutor registration with real seeded subjects passes.
- [ ] Recovery link updates the password; the reset signs out other sessions; the old password no longer works.
- [ ] Protected-route redirect and unverified-user redirect pass with real sessions.
- [ ] RLS allow/deny checks pass for anon, student, tutor, and admin.
- [ ] Private storage policies and signed URLs pass for certificates, attachments, materials, and submissions.
- [ ] Realtime delivery and reconnect fallback pass with two browsers.
- [ ] First admin created with `npm run admin:create`; role survives sign-out/in.
- [ ] Admin verification, moderation, reports, settings, and audit writes pass.
- [ ] Booking conflict, timezone/DST, reschedule, completion, and reminder checks pass.
- [ ] Classroom participant and session-lifecycle checks pass.
- [ ] No secret key appears in the bundle, network payloads, logs, or git.
- [ ] Backups, monitoring, and incident contacts are configured before launch.
- [ ] Responsive auth and workspace pages reviewed at 320, 390, 768, 1024, and 1440 px.

Until this checklist is complete, keep the honest "not live-verified" language in project docs. Hosting and production remain deferred by the product owner.
