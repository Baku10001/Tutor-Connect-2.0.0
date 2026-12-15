# Supabase Setup — Authentication through Administration

**Status (2026-12-15):** The development project `tutorconnect-dev` is linked and all twelve migrations are applied. The public schema linter passes. Anonymous catalogue/search reads and private-table denials are verified, the first administrator exists, and the authenticated live QA suite passes 10/10 flows with real student, tutor, and admin accounts. Storage, realtime delivery, bookings, classroom lifecycle, reviews, learning, moderation, and suspension were exercised against the live backend. Custom SMTP/email delivery, backups, monitoring, and hosting are still pending. Nothing in this document should be read as production verification.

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
| First administrator | Created locally with `npm run admin:create` |
| Live QA accounts | Two confirmed student/tutor accounts, local-only `.env.test` |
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
| `20261214001000_service_role_grants.sql` | Grants required by the local admin bootstrap and service-role QA cleanup |
| `20261215000100_notifications_dashboard_fix.sql` | Dashboard reads explicit granted notification columns instead of `select *` |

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

- All twelve versions above are recorded remotely and match the local filenames.
- `supabase db lint --remote --schema public --level warning --fail-on error` reports **no schema errors**.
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

Password sign-in and persistent browser sessions are verified. **Email redirect targets remain unverified**: if the Site URL still points at a different port or the redirect allowlist is empty, confirmation and recovery links will not return to the app. Add the production host and `/**` pattern only when hosting is approved.

In **Authentication → Policies / Settings**, require at least 8 characters with letters and numbers, keep rate limits on, and use a short JWT expiry with refresh-token rotation. The password policy and rate-limit values have not been audited against the client schemas yet.

### Email delivery

The project currently uses Supabase's built-in email sender, which is heavily rate-limited and not suitable for production volume. Before relying on verification or recovery, configure a free SMTP provider (for example Resend or Brevo), send test messages, and confirm the templates.

Reference templates are committed at [`supabase/templates/confirmation.html`](../supabase/templates/confirmation.html) and [`supabase/templates/recovery.html`](../supabase/templates/recovery.html). Suggested subjects:

- `Confirm your TutorConnect email`
- `Reset your TutorConnect password`

**PKCE note:** recovery links are verified in the same browser that requested them. Opening one in a different browser can fail because the code verifier is stored locally. This is expected with the configured PKCE flow.

**Sign-out scope:** normal sign-out affects only the current browser. A completed password reset calls Supabase's global sign-out and only claims "existing sessions have been revoked" when that call succeeds.

## 5. First administrator and QA accounts

Admin cannot be self-registered and cannot be granted from browser metadata. **The development administrator has been created locally.** The script remains the supported bootstrap for any new environment:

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
- Reports the structured Supabase error (code, message, details, hint) instead of only a generic failure.

Use a unique password of at least 12 characters. If the email already exists, the script promotes that account without changing its password. `.env.admin` is git-ignored. The missing `service_role` table privileges that blocked the first run are fixed by `20261214001000_service_role_grants.sql`.

### Development-only QA accounts

`npm run test:users:create` creates or refreshes two confirmed accounts (student and tutor), assigns their roles, and writes `.env.test`. That file is git-ignored and is read only by the live QA suite and the authenticated browser smoke. The accounts use reserved `.test` addresses; no email is sent.

Alternative: create the user in the dashboard, then run the equivalent SQL as a trusted operator:

```sql
insert into public.user_roles (user_id, role)
values ('the-auth-user-uuid', 'admin')
on conflict (user_id) do update set role = excluded.role;
```

Never expose this SQL through the client or an unauthenticated endpoint.

## 6. What has been verified live

Run from the workspace on 2026-12-14 and 2026-12-15.

### Platform and public access

| Check | Result |
|---|---|
| Project reachability and auth health | Healthy |
| Applied migrations | All twelve match local history |
| Public schema lint | No errors |
| Generated database types | Created at `src/types/database.types.ts` |
| Anonymous `subjects` / `education_levels` reads | `200` with seeded rows |
| Anonymous `search_tutors` RPC | `200`; empty while no tutor is published |
| Anonymous `profiles` read | `200 []`; column-filtered grant and verified-tutor policy |
| Anonymous `bookings` read | `401`, SQLSTATE `42501`, permission denied |
| Anonymous `messages` read | `401`, SQLSTATE `42501`, permission denied |
| First administrator bootstrap | Created, signed in, role `admin`, `admin_dashboard_stats` returned all keys |
| Public Playwright suite | 60 passed, 4 intentional skips (3 mobile-only checks and the duplicate authenticated smoke on mobile) |

### Authenticated live service QA

Command: `npm run qa:live`. The suite uses real confirmed accounts, browser-safe keys for service-layer calls, and the service role only for fixture cleanup and one past-booking fixture. It resets its own artifacts and does not assume an empty directory.

| Flow | Result |
|---|---|
| Anonymous catalogue and private-table denials | Passed |
| Real admin/student/tutor sign-in and roles | Passed |
| Tutor profile completion, availability, certificate upload, verification request | Passed |
| Admin certificate verification and tutor approval | Passed |
| Verified, published tutor appears in the directory with credentials | Passed |
| Favourites, conversation, realtime insert, read receipts, private attachment and signed URL | Passed |
| Booking request, duplicate/conflict guard, tutor accept, classroom link and lifecycle, completion | Passed |
| Review submission, aggregate rating/session stats, notification list | Passed |
| Material upload/share/signed URL, assignment, student submission file, grading, progress record | Passed |
| RLS denial when a student inserts a material as a tutor | Passed |
| Admin reports, user/booking/subject/review screens, moderation, settings | Passed |
| Suspension hides the tutor and profile restore reactivates it | Passed |

Result: **10/10 tests passed** (25–39 seconds per full run, depending on network latency).

### Authenticated browser smoke

Command: `npm run e2e` (or `npx playwright test e2e/authenticated.spec.ts --project=chromium`).

- Signs in through the real login form as student, tutor, and admin in separate browser contexts.
- Visits 29 authenticated routes and asserts the expected page heading plus live dashboard markers.
- Asserts no error panel appears on those routes and no page-level JavaScript error is thrown.
- Confirms each role is redirected away from another role's workspace.
- Checks every authenticated route for horizontal overflow at 320 and 390 px, and dense pages at 768, 1024, and 1440 px.

### Defects found by live QA and fixed

| Defect | Fix |
|---|---|
| `service_role` had no table privileges, so the admin bootstrap failed with SQLSTATE `42501` | `20261214001000_service_role_grants.sql` |
| Dashboard RPCs used `select *` on `notifications`, which is column-granted and excludes `dedupe_key`; the app's notification list did the same | `20261215000100_notifications_dashboard_fix.sql` and an explicit column list in `src/services/bookings.ts` |
| `startClassroom` / `endClassroom` discarded the status returned by the RPC | Services now return `live` / `ended` |
| Re-sharing a material could conflict with the unique share row | Share upsert is idempotent (`ignoreDuplicates`) |
| Long submission filenames overflowed at 320 px on student and tutor assignment pages | Strip the storage UUID from the display name and truncate the button text |
| Long account email overflowed the settings header at 320 px | Constrain the flex child and truncate the email badge |

Still unverified:

- Confirmation, recovery, and resend emails: delivery, templates, rate limits, Site URL, and redirect allowlist.
- Realtime reconnect/recovery under network loss and multiple simultaneous tabs.
- Load, concurrency, and rate-limit behavior beyond the tested single-user flows.
- Jitsi availability and embedded audio/video (external `https://` links are the production-safe default).
- Backups, monitoring, alerting, incident response, and hosting.

## 7. Authenticated verification checklist

Status after the 2026-12-15 live runs:

1. **Verified:** first admin created; admin sign-in opens `/admin`; role guards redirect other workspaces.
2. **Verified for development:** confirmed student and tutor accounts exist; direct role sign-in works. Signup and email confirmation delivery remain unverified.
3. **Verified:** student favourites, booking request, accept/decline, completion, notifications, materials, assignments, and progress are covered by `npm run qa:live`.
4. **Verified:** tutor onboarding data, services, availability, certificate upload, verification submission, and unpublished-before-approval behavior are covered.
5. **Verified:** admin certificate verification, tutor approval, and visibility in `/find-tutors` only after verification and publishing.
6. **Verified:** messaging, realtime insert delivery, private attachment upload and signed URL, read receipts, and booking notifications.
7. **Verified:** material sharing, student submission file, tutor grading, progress records, and student-visible results.
8. **Verified:** classroom link validation, participant context, start/end lifecycle, and non-participant denial. External links are the default; Jitsi remains a labelled fallback.
9. **Verified:** report creation/resolution, review moderation, user/booking/subject screens, settings, and admin statistics.
10. **Verified:** `npm run check`, `npm run e2e` (60 passed, 4 intentional skips), `npm run qa:live` (10/10), migration parity, and schema lint.

**Still manual:** signup and confirmation-email delivery, recovery link in a real inbox, Site URL/redirect allowlist, custom SMTP, backup restore, monitoring, production hosting, and Jitsi/embedded-video availability.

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
| User selecting `*` from `notifications` | Denied, because `dedupe_key` has no column grant; select the public notification columns explicitly |
| Student inserting a learning material as a tutor | Denied by RLS |
| Suspended tutor publishing or appearing in the directory | Denied / hidden until restored |

The allow/deny rows above were exercised through the live service layer with real student, tutor, and admin sessions on 2026-12-15. Storage uploads/downloads used private buckets and short-lived signed URLs. Realtime delivery was verified with a second signed-in client; reconnect behavior was not.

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
- [x] All twelve migrations applied cleanly; remote history matches local files.
- [x] Public schema lint is clean.
- [x] Database types generated from the linked project.
- [x] Anonymous catalogue/search reads and private-table denials verified.
- [x] Public and authenticated Playwright suites pass against the configured build (60 passed, 4 documented skips).
- [x] Authenticated live suite passes 10/10 flows with real student, tutor, and admin accounts.
- [ ] Email confirmation and custom SMTP configured; test messages delivered.
- [ ] Site URL and redirect allowlist include localhost and, later, the production host.
- [ ] Student registration → verification → login → account → logout passes. *(Password sign-in/out is verified; registration and confirmation delivery are not.)*
- [ ] Tutor registration with real seeded subjects passes. *(The QA tutor was pre-confirmed and its profile completed through the service layer.)*
- [ ] Recovery link updates the password; the reset signs out other sessions; the old password no longer works.
- [ ] Protected-route redirect and unverified-user redirect pass with real sessions. *(Role redirects pass; the unverified-user path is untested.)*
- [x] RLS allow/deny checks pass for anon, student, tutor, and admin.
- [x] Private storage policies and signed URLs pass for certificates, attachments, materials, and submissions.
- [x] Realtime delivery passes with two signed-in clients.
- [ ] Realtime reconnect fallback passes under network loss.
- [x] First admin created with `npm run admin:create`; role survives sign-out/in.
- [x] Admin verification, moderation, reports, and settings pass. *(Audit-row inspection was not part of the suite.)*
- [ ] Booking conflict, timezone/DST, reschedule, completion, and reminder checks all pass. *(Conflict, completion, and review passed; the others remain.)*
- [x] Classroom participant and session-lifecycle checks pass.
- [x] No secret key appears in the bundle, network payloads, logs, or git.
- [ ] Backups, monitoring, and incident contacts are configured before launch.
- [ ] Responsive auth and workspace pages visually reviewed at 320, 390, 768, 1024, and 1440 px. *(Automated overflow checks pass at every width; manual review is incomplete.)*

Until this checklist is complete, keep the honest "not live-verified" language in project docs. Hosting and production remain deferred by the product owner.
