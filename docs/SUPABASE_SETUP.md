# Supabase Setup — Authentication through Administration

**Status (2026-12-26):** `tutorconnect-dev` is migrated through `20261224000100`, and the updated `admin-create-account` Edge Function is deployed. On 2026-12-26, `npm run check` passed (89 unit tests across 23 files; lint warnings only), `npm run e2e` passed 66 tests with 10 intentional skips, `npm run qa:live` passed 10/10 flows after applying the Review 3 follow-up migration, and remote schema lint reported **no errors** and one pre-existing unused-variable warning (`v_text` in `admin_update_setting`). The latest browser suite covers role-based header search submission and results (student, tutor, admin), the below-desktop workspace Sheet opened from the main header and the desktop sidebar breakpoint, `/register` fit/centering at standard viewports, the isolated booking → accept → complete → review journey, and automatic verification refresh when another device confirms the address. On `ui-clean-up` (merged to `main` and deployed to the Cloudflare Worker on 2026-12-27), `/forgot-password`, `/register`, `/register/student`, and `/register/tutor` were decluttered per owner approval, and the below-desktop workspace navigation moved from a separate inline workspace bar into the main header Sheet (sidebar unchanged at `lg`+); `npm run check` passes and the two updated authenticated navigation Playwright tests pass. See [`PROJECT_GUIDE.md`](PROJECT_GUIDE.md). An earlier post-push dry run reported the database up to date; the direct `migration list` command could not authenticate the CLI temporary database role without `SUPABASE_DB_PASSWORD`. The Cloudflare Workers development deployment was redeployed on 2026-12-27 with the merged UI and is live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev`; Auth `site_url` and `additional_redirect_urls` were confirmed for that host with `npx supabase config diff`. Live spot-checks after the redeploy confirmed SPA deep links return 200 with the CSP header, the decluttered auth pages render, and the guest mobile header Sheet opens/closes with Escape and restores focus. The full RLS matrix and production readiness remain incomplete. **Email delivery:** the owner confirmed on 2026-12-27 that signup confirmation and password-recovery emails are delivered and their links work end-to-end; the resend flow was not separately reported. Production Supabase, backups, monitoring, a custom domain, and production sign-off remain pending. Nothing in this document should be read as production verification.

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
| Custom SMTP | Brevo SMTP configured; signup confirmation and password recovery owner-confirmed working end-to-end on 2026-12-27 (resend not separately reported) |
| First administrator | Created locally with `npm run admin:create` |
| Live QA accounts | Two confirmed student/tutor accounts, local-only `.env.test` |
| Demo accounts | Three confirmed students and three published verified demo tutors, local-only `.env.demo` |
| Edge Functions | `admin-create-account` deployed with `--use-api` (no Docker required) |
| Hosting | Cloudflare Workers static assets (`tutor-connect-2-0-0`), live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev` (redeployed 2026-12-27); Auth Site URL/redirect allowlist verified |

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
| `20261215000200_admin_verification_detail.sql` | Admin-only full tutor verification profile detail |
| `20261215000300_security_hardening.sql` | Certificate protections, rereview triggers, conversation/review privacy, active-account guards, settings validation |
| `20261215000350_storage_mutation_guards.sql` | Active-account checks on storage mutations |
| `20261215000400_booking_rules_fix.sql` | Lazy expiry, pending cap, timezone-aware availability, reschedule pricing, cancellation guards |
| `20261215000450_public_tutor_profile_role_gate.sql` | Require current tutor role for public tutor profile RPCs |
| `20261221000100_email_verification_status.sql` | Narrow SECURITY DEFINER `email_verification_status(uuid)` RPC (execute granted to `anon`, `authenticated`) so an unauthenticated pending sign-up tab can poll only whether its auth user confirmed |
| `20261224000100_review3_followups.sql` | Reschedule-window enforcement at request and acceptance, server-owned message timestamps, canonical message notification links |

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

- All nineteen migration versions through `20261224000100` are applied on `tutorconnect-dev`; the `20261221000100` RPC was live-verified through PostgREST on 2026-12-21, and the `20261224000100` follow-up migration is corroborated by the live QA checks for server-owned message timestamps, reschedule-window enforcement, and canonical notification links. An earlier post-push `supabase db push --linked --dry-run` reported that the remote database was up to date. A direct `supabase migration list --linked` could not authenticate the CLI temporary database role because `SUPABASE_DB_PASSWORD` was not available in the session.
- `npx supabase db lint --linked --schema public --level warning --fail-on error` was rerun on 2026-12-26 after the Review 3 follow-up migration and reports **no schema errors** and one warning for an unused variable (`v_text`) in `admin_update_setting`.
- `npm run qa:live` passed 10/10 flows on 2026-12-26 after applying `20261224000100_review3_followups.sql`. The realtime probe now sends spaced inserts during subscription warm-up and waits for the first delivered event within the same 30-second window. The isolated Chromium booking journey also passed against the migrated database.
- `src/types/database.types.ts` has not been regenerated after the review/verification-status follow-up migrations; the verification RPC wrapper is typed locally in `src/lib/supabase/auth.ts`.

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
| Site URL | `https://tutor-connect-2-0-0.dip-nep123.workers.dev` |
| Redirect URLs | `https://tutor-connect-2-0-0.dip-nep123.workers.dev/**`, `http://localhost:5173/**` |

Password sign-in and persistent browser sessions are verified. As of 2026-12-27, `npx supabase config diff` confirms the remote `site_url` is the Workers URL and `additional_redirect_urls` contains both the Workers `/**` wildcard and `http://localhost:5173/**`. Real-inbox delivery and link handling remain unverified.

In **Authentication → Policies / Settings**, require at least 8 characters with letters and numbers, keep rate limits on, and use a short JWT expiry with refresh-token rotation. The password policy and rate-limit values have not been audited against the client schemas yet.

### Email delivery

Brevo SMTP is configured. An earlier public `signUp` probe, run while Brevo SMTP IP blocking was active, returned `Error sending confirmation email` (HTTP 500) and created no auth user (`HAS_USER: false`). The owner reports the IP-block issue is resolved and confirmed on 2026-12-27 that **signup confirmation** and **password recovery** emails are delivered and their links work end-to-end. The resend flow was not separately reported. The app still maps email-send failures to guidance to use an administrator. **Do not disable email confirmation or blindly push local auth config**; `supabase/config.jsonc` contains local defaults (`enable_confirmations: false`) and pushing it could overwrite remote Site URL/redirect/SMTP settings. Use the admin account-creation flow or `npm run demo:seed` when you need pre-confirmed development accounts without email.

Brevo SMTP has been set up per the owner. For production, configure a domain-authenticated sender and verify templates and rate limits rather than the personal sender address used during testing.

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

### Admin-created accounts (no email delivery required)

Signed-in administrators can open **Admin → Users → Add account** to create a confirmed `student` or `tutor` account. The browser calls the `admin-create-account` Edge Function through `supabase.functions.invoke`; the function is committed at [`supabase/functions/admin-create-account/index.ts`](../supabase/functions/admin-create-account/index.ts) and deployed with:

```bash
npx supabase functions deploy admin-create-account --use-api --yes
```

The function:

- Requires a Bearer session token and resolves the caller with `auth.getUser`.
- Verifies the caller has `user_roles.role = 'admin'` and `profiles.account_status = 'active'`; other authenticated users receive `403`, and invalid sessions receive `401`.
- Accepts only `student` or `tutor` roles; admin cannot be created here.
- Validates the full name, email, password policy, optional phone, and optional city.
- Uses runtime-provided `SUPABASE_SERVICE_ROLE_KEY` (falling back to `SUPABASE_SECRET_KEY`) to call `auth.admin.createUser({ email_confirm: true, ... })`, so the account can sign in without an email being sent.
- Repairs missing profile/role/role-specific rows defensively if the signup trigger ever fails, then inserts an `admin_actions` row with `action = 'user.created'`.
- Returns `409` for an existing email and `400` for invalid input.

The UI uses React Hook Form + Zod, offers a Generate temporary-password button, and shows the email, role, and temporary password once after creation with a reminder to change it in Settings. The list, dashboard statistics, and audit queries are invalidated after success. No service-role key is exposed to the browser.

Live verification on `tutorconnect-dev`: admin-created student and tutor accounts could sign in with confirmed email, received the expected role/profile rows and `user.created` audit row, duplicate creation returned `409`, a non-admin student call returned `403`, and the temporary probe accounts and audit rows were deleted afterward. The full browser flow (admin login → Add account → generate password → create tutor → confirmation panel → refreshed user list → new tutor sign-in) also passed.

### Development-only demo accounts

`npm run demo:seed` (`scripts/create-demo-users.mjs`) creates or refreshes six confirmed development accounts and writes their generated passwords and IDs to git-ignored `.env.demo`:

- `demo.student1@tutorconnect.test` — Demo Student Anisha, Kathmandu, undergraduate
- `demo.student2@tutorconnect.test` — Demo Student Bikash, Lalitpur, high-school
- `demo.student3@tutorconnect.test` — Demo Student Reema, Pokhara, secondary
- `demo.tutor1@tutorconnect.test` — Demo Tutor Aarav, Kathmandu, Mathematics/Physics
- `demo.tutor2@tutorconnect.test` — Demo Tutor Maya, Lalitpur, English/Nepali
- `demo.tutor3@tutorconnect.test` — Demo Tutor Suman, Pokhara, Computer Science/Mathematics/Programming

The script requires `.env.admin` (URL + secret key), refuses to overwrite an administrator role, marks every profile as development-only demo data, sets student onboarding/profile fields, and builds tutor qualifications, subjects, levels, teaching modes, service areas, and weekly availability until tutor completion reaches 100%. Demo tutors are marked verified/published with zero review/session/rating statistics; no reviews or metrics are invented. The script is idempotent and rotates demo passwords on each run; it prints names/emails/IDs but never passwords. Sign-in with all six accounts and public directory visibility of the three demo tutors were verified live, and the live QA suite was updated to assert anonymous profile reads expose only verified, published, active tutors. Demo credentials are not present in `src/`.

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

Run from the workspace on 2026-12-14, 2026-12-15, 2026-12-21, and 2026-12-26.

### Platform and public access

| Check | Result |
|---|---|
| Project reachability and auth health | Healthy |
| Applied migrations | All nineteen through `20261224000100` applied; verification-status RPC live-verified through PostgREST; Review 3 follow-up checks passed live QA |
| Public schema lint | No errors |
| Generated database types | Created at `src/types/database.types.ts` |
| Anonymous `subjects` / `education_levels` reads | `200` with seeded rows |
| Anonymous `search_tutors` RPC | `200`; empty while no tutor is published |
| Anonymous `profiles` read | `200`; after demo seeding returns only verified, published, active tutor profiles (3 demo tutors); student, QA tutor, and admin profiles stay hidden |
| Anonymous `tutor_profiles` read | `200`; returns only the 3 verified published demo tutors |
| Anonymous `bookings` read | `401`, SQLSTATE `42501`, permission denied |
| Anonymous `messages` read | `401`, SQLSTATE `42501`, permission denied |
| First administrator bootstrap | Created, signed in, role `admin`, `admin_dashboard_stats` returned all keys |
| `admin-create-account` Edge Function deployed | Created student and tutor via admin, confirmed email, role/profile/audit rows present; duplicate `409`; non-admin `403`; probe users cleaned up |
| Demo seed (`npm run demo:seed`) | Six confirmed accounts sign in, repeated run is idempotent, three demo tutors at 100% completion, verified and published in `search_tutors`, zero rating/review/session stats |
| Signed-in navigation and workspace browser checks (2026-12-21; updated `ui-clean-up`) | Desktop header shows the role search bar instead of marketing/workspace links; submitting `zzznomatch` navigates to `/student/find-tutors?q=zzznomatch`, `/tutor/students?q=zzznomatch`, or `/admin/users?q=zzznomatch` and each page shows its real no-match state. Originally below `lg` (390 and 768 px) a workspace card showed a top-right **Open workspace menu** button; on `ui-clean-up`, the main header's **Open navigation menu** button opens the Sheet with the role label/description and full role links, the inline workspace bar is gone, and the sidebar is visible only at 1024 px and wider. All three roles and both suites (Chromium authenticated tests) passed; the two updated navigation tests were rerun and passed on `ui-clean-up`. |
| Register layout browser check (2026-12-21) | `/register` has zero vertical and horizontal overflow and horizontally centered headline/role cards at 1440×900, 1366×768, 1280×720, 1024×768, 768×1024, 390×844, 375×667, and 320×844. The legacy 320×568 viewport still scrolls about 95 px. |
| Cross-device verification refresh (2026-12-21) | Live browser test created a real unconfirmed auth user through the admin API, seeded the pending tab storage, waited for the pending state, confirmed the user from the “other device” API call, and observed the page flip to **Email confirmed** after one 5 s poll with a window marker proving no reload; **Continue to log in** prefilled the email. Probe user deleted. The signed-in unconfirmed `getUser()` refresh branch is unit-tested (a real unconfirmed sign-in is blocked while remote confirmation is required). |
| Admin add-account browser check | Dialog opens from `/admin/users`, role select offers only Student/Tutor, Generate produces a policy-compliant temporary password |
| Workers dev deployment | `https://tutor-connect-2-0-0.dip-nep123.workers.dev` — redeployed 2026-12-27 with the merged `ui-clean-up` UI and verified live: SPA fallback routes (including decluttered `/forgot-password`, `/register`, `/register/student`, `/register/tutor`), security headers/CSP, immutable asset caching, guest mobile header Sheet open/Escape/focus restore, bundled browser-safe env values, public tutor directory, demo login/session/workspace/logout; Auth `site_url` and redirect allowlist confirmed via `npx supabase config diff` |
| Public Playwright suite (2026-12-21) | 66 passed, 10 intentional skips (mobile-only duplicate skips and desktop-only authenticated checks duplicated on mobile) |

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
| Signed-in users still saw the public marketing nav and guest footer account links | Role-aware `workspaceNav` in the header and Workspace links in the footer; signed-out `Primary navigation` / `Mobile navigation` labels preserved |
| No working account-creation path during the earlier SMTP delivery failure | Deployed audited `admin-create-account` Edge Function and Add-account dialog; mapped `Error sending confirmation/recovery email` to honest delivery guidance |
| Live QA assumed anonymous `profiles` was always empty | Seed published demo tutors exposed a stale test assumption; test now asserts anonymous reads contain only verified, published, active tutors and hidden accounts remain hidden |

Still unverified:

- Signup confirmation and password recovery: owner-confirmed working end-to-end on 2026-12-27 (emails delivered and links worked). Resend-flow delivery, template/rate-limit checks in real inboxes, and a domain-authenticated sender remain unverified. Admin-created/seeded confirmed accounts work without email.
- Realtime reconnect/recovery under network loss and multiple simultaneous tabs.
- Load, concurrency, and rate-limit behavior beyond the tested single-user flows.
- Jitsi availability and embedded audio/video (external `https://` links are the production-safe default).
- Backups, monitoring, alerting, incident response, production Supabase, custom domain, and production hardening.

## 7. Authenticated verification checklist

Status after the 2026-12-15 live runs:

1. **Verified:** first admin created; admin sign-in opens `/admin`; role guards redirect other workspaces.
2. **Verified for development:** confirmed student and tutor accounts exist; direct role sign-in works. Signup confirmation email delivery and its link were owner-confirmed working on 2026-12-27; resend was not separately reported.
3. **Verified:** student favourites, booking request, accept/decline, completion, notifications, materials, assignments, and progress are covered by `npm run qa:live`.
4. **Verified:** tutor onboarding data, services, availability, certificate upload, verification submission, and unpublished-before-approval behavior are covered.
5. **Verified:** admin certificate verification, tutor approval, and visibility in `/find-tutors` only after verification and publishing.
6. **Verified:** messaging, realtime insert delivery, private attachment upload and signed URL, read receipts, and booking notifications.
7. **Verified:** material sharing, student submission file, tutor grading, progress records, and student-visible results.
8. **Verified:** classroom link validation, participant context, start/end lifecycle, and non-participant denial. External links are the default; Jitsi remains a labelled fallback.
9. **Verified:** report creation/resolution, review moderation, user/booking/subject screens, settings, and admin statistics.
10. **Verified (2026-12-26):** `npm run check` (89 unit tests across 23 files; lint warnings only), `npm run e2e` (66 passed, 10 intentional skips), `npm run qa:live` (10/10 flows including the Review 3 follow-up checks and resilient realtime probe), remote schema lint (no errors, one pre-existing unused-variable warning), the new `email_verification_status` RPC, the Review 3 follow-up migration, role header search, below-desktop workspace menu, `/register` fit/centering, cross-device verification refresh, `admin-create-account` Edge Function, admin Add-account browser flow, and demo seed login/directory visibility.

**Still manual:** resend-flow delivery in a real inbox, template/rate-limit review with a domain-authenticated sender, backups/restore, monitoring, production Supabase/domain, and Jitsi/embedded-video availability. *(Signup confirmation and password recovery are owner-confirmed working end-to-end as of 2026-12-27.)*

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
| Verification email never arrives / signup returns `Error sending confirmation email` | SMTP not configured, rate limit, Site URL/redirect mismatch, or spam filtering | Configure SMTP and URLs, check auth logs, wait, check spam. Until then, use **Admin → Users → Add account** or `npm run demo:seed` |
| Admin create dialog says could not reach account service | `admin-create-account` Edge Function not deployed or network failure | Deploy with `npx supabase functions deploy admin-create-account --use-api --yes`, then retry |
| Admin create dialog says an account already exists | Email already used by an auth user | Search the user list or reset/reuse the existing account; do not create duplicates |
| Admin create dialog returns administrator access required | Caller is not an active admin or session expired | Sign in as an active administrator in `user_roles` and retry |
| Recovery link says invalid/expired | Link reused, expired, or opened in a different browser with PKCE | Request a new link in the same browser |
| Account page says profile unavailable | Signup trigger did not create rows, or RLS/grant mismatch | Inspect `profiles` / `user_roles` for that auth user |
| Admin script reports missing env | `.env.admin` absent or incomplete | Copy `.env.admin.example` and fill every required value |
| Admin script says publishable key | Secret key not used | Use the `sb_secret_…` key, never the publishable key |
| A signed-out visitor reaches a dashboard | Route guard or role guard missing | Check `RequireAuth` / `RequireRole` in `src/app/router.tsx`; fix in code, not RLS |
| A published tutor does not appear | Verification, publishing, or profile completion failed | Check `tutor_profiles.verification_status`, `is_published`, and completion fields |

## 10. Completion checklist

Mark these only after a live project passes them:

- [x] `.env.local` has the project URL and publishable key; no secret key is present.
- [x] The original twelve migrations through `20261215000100` are applied cleanly to the linked development project.
- [x] Apply and verify review migrations `20261215000200`–`20261215000450`; an earlier post-push dry run reports up to date, and live QA/browser checks pass.
- [x] Apply `20261221000100_email_verification_status.sql`; verify the RPC through PostgREST, rerun remote lint (no errors, one pre-existing warning), and cover the pending-tab refresh in Playwright.
- [x] Apply `20261224000100_review3_followups.sql`; verify reschedule-window enforcement, server-owned message timestamps, and canonical notification links through `npm run qa:live` on 2026-12-26 (10/10 flows).
- [x] Public schema lint has no errors (one pre-existing unused-variable warning).
- [x] Database types generated from the linked project.
- [x] Anonymous catalogue/search reads and private-table denials verified.
- [x] Admin account creation works without email: `admin-create-account` Edge Function verifies active admin, creates confirmed student/tutor, writes audit row; non-admin and duplicate requests denied.
- [x] The Playwright suite passed 66 tests with 10 documented skips on 2026-12-21, including the isolated booking → accept → complete → review journey.
- [x] Signed-in header/footer navigation is role-aware, with role search bars in the header and, on `ui-clean-up` (merged to `main` and deployed 2026-12-27), the full workspace menu in the main header Sheet below `lg` (the old inline workspace bar was removed; sidebar at `lg`+). All three roles passed dedicated authenticated browser checks on 2026-12-21, including search submission/no-match states and the 390/768/1024 px breakpoint behavior; the two updated navigation tests passed again on `ui-clean-up`, and the deployed Worker was spot-checked for the guest mobile header Sheet.
- [x] `/register` fits without vertical/horizontal overflow and stays centered at 1440×900, 1366×768, 1280×720, 1024×768, 768×1024, 390×844, 375×667, and 320×844. *(320×568 still scrolls about 95 px.)*
- [x] Cross-device confirmation refresh flips the pending verification tab to “Email confirmed” without reloading; the signed-in `getUser()` refresh branch is unit-tested. *(Real signed-in unconfirmed session remains blocked by required email confirmation.)*
- [x] Demo seed creates six confirmed accounts and publishes three verified demo tutors with zero invented metrics; `.env.demo` is git-ignored.
- [x] Cloudflare Workers development deployment serves the live SPA build from `wrangler.jsonc` (redeployed 2026-12-27; verified SPA routes, security headers, login/session/workspace/logout, and bundled env values).
- [x] Authenticated live suite passes 10/10 flows with real student, tutor, and admin accounts.
- [x] Confirm signup and verification messages are delivered and the confirmation link works. *(Owner-confirmed 2026-12-27.)*
- [x] Recovery emails are delivered and the password-recovery flow works end-to-end. *(Owner-confirmed 2026-12-27.)*
- [ ] Resend verification message delivery is confirmed in a real inbox. *(Not separately reported.)*
- [x] Development Site URL and redirect allowlist set (`https://tutor-connect-2-0-0.dip-nep123.workers.dev` and `/**`, plus `http://localhost:5173/**`; confirmed via `npx supabase config diff` on 2026-12-27). *(Production host remains pending; real inbox links remain unverified.)*
- [x] Student registration → verification → login → account → logout passes. *(Signup confirmation delivery/link and password recovery were owner-confirmed working on 2026-12-27; password sign-in/out and session persistence were verified earlier in the browser.)*
- [ ] Tutor registration with real seeded subjects passes. *(The QA tutor was pre-confirmed and its profile completed through the service layer.)*
- [x] Recovery link updates the password and the reset flow works end-to-end. *(Owner-confirmed 2026-12-27; separate verification of other-session revocation and old-password rejection was not reported.)*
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
- [ ] Responsive auth and workspace pages visually reviewed at 320, 390, 768, 1024, and 1440 px. *(Automated overflow, fit/centering, header search, and workspace-menu checks pass at every width; manual visual review of the remaining pages is incomplete.)*

The review migrations and the specified post-migration live/browser checks are complete on `tutorconnect-dev`; do not describe them as pending or unverified. The Cloudflare Workers development deployment is live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev` (redeployed 2026-12-27). The full RLS matrix, production Supabase, production admin/data, custom domain, and production hardening remain deferred or incomplete.
