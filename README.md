# TutorConnect

A verification-first tutoring marketplace for **online and in-person learning**, built with React, TypeScript, Tailwind CSS, and Supabase.

> **Current status (2026-12-26):** Core application workflows, review fixes, and the latest UI/UX pass are implemented. The linked `tutorconnect-dev` project is migrated through `20261224000100` (including `20261224000100_review3_followups.sql`); the updated `admin-create-account` Edge Function is deployed. Local verification on 2026-12-26: `npm run check` passes with 89 unit tests across 23 files (lint warnings only); the latest full Playwright run passed 66 tests with 10 intentional skips; the smoke suite passed 60 tests with 4 project-specific skips. Remote verification on 2026-12-26: `npm run qa:live` passed 10/10 flows, including the Review 3 regression checks (forged message timestamps, canonical notification links, reschedule-window enforcement at request and acceptance, and expired booking responses), and remote schema lint reported no errors with one pre-existing unused-variable warning. The realtime probe now sends spaced inserts and waits for the first delivered event to tolerate Realtime subscription warm-up. The Cloudflare Workers development deployment is live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev` (redeployed 2026-12-27 from `c85d01e`; SPA routes, security headers, bundled browser-safe env values, Auth Site URL/redirect allowlist, public tutor directory, sign-in, session persistence, workspace navigation, and logout verified). Public self-registration and password recovery were owner-confirmed working end-to-end on 2026-12-27 (confirmation and recovery emails delivered and links worked); resend delivery was not separately reported. Production infrastructure, backups, monitoring, and a custom domain remain pending.

---

## Quick start

**Requirements:** Node.js `>=22.22.2`, npm.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

Supabase is **not required** to run the public site. Without it, data-backed pages show explicit "backend not configured" states and auth forms stay disabled. This workspace's `.env.local` is git-ignored and points at the development project:

```bash
cp .env.example .env.local
```

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_APP_URL=http://localhost:5173
```

Then follow [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md) for the migration order, email settings, Edge Function deployment, and first-administrator bootstrap. The linked development project has migrations `20261213000100` through `20261224000100` applied, and the updated `admin-create-account` Edge Function is deployed. The existing review migrations, browser journey, live QA, and UI checks were verified on development. The public development Worker is live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev`, and Supabase Auth's Site URL/redirect allowlist for that host were verified on 2026-12-27. To create the first administrator, copy `.env.admin.example` to `.env.admin`, fill in the project URL, secret key, and admin identity, and run `npm run admin:create`. That file is local and git-ignored. To create or refresh the two confirmed QA accounts used by the live suites, run `npm run test:users:create`; it writes `.env.test`, also git-ignored. To create or refresh the six confirmed demo student/tutor accounts (demo-marked names and profiles, three published verified tutors with zero review/session statistics), run `npm run demo:seed`; it writes `.env.demo`, also git-ignored. Demo credentials are never hard-coded in `src/`.

Signed-in administrators can also create confirmed student or tutor accounts from **Admin → Users → Add account**. That flow calls the `admin-create-account` Edge Function, which verifies the caller is an active administrator, creates the auth user with the service role, writes an `admin_actions` audit row, and returns the created user ID. The browser never receives a service-role key. A temporary password is shown once in the dialog so the administrator can share it privately. The Brevo SMTP IP-block issue is resolved, and signup confirmation and password recovery were owner-confirmed working end-to-end on 2026-12-27. The admin flow and `npm run demo:seed` remain available for creating pre-confirmed development accounts without email.

Never put a Supabase secret key in a `VITE_` variable. Server-only secrets belong in Edge Function secrets or the local, git-ignored `.env.admin` file used by `npm run admin:create`.

---

## What exists today

### Implemented

- Responsive marketing site with a sticky header, keyboard-accessible mobile sheet navigation, footer, skip link, and page transitions. Signed-in visitors see a role-specific workspace search in the top bar: students submit to `/student/find-tutors?q=…`, tutors to `/tutor/students?q=…`, and administrators to `/admin/users?q=…` (all three destinations filter by `q`). Signed-in footers show Workspace links instead of Log in / Sign Up. Signed-out visitors keep the public desktop navigation.
- Workspace dashboards keep the role-specific sidebar at `lg` and wider. Below `lg` (tablet and mobile), the main header's menu button opens a single adaptive Sheet: guests see the public links, while signed-in users see their role label/description plus the full role workspace navigation (same icons, labels, and active states as the sidebar) and Dashboard / Log out actions. The old separate inline workspace bar and its second menu button are gone; the header menu button uses the outlined rounded-xl style from that bar, and navigating or signing out closes the Sheet. The signed-in desktop header does not repeat workspace links.
- Auth pages were decluttered on `ui-clean-up` per owner approval (merged to `main` and deployed to the development Worker on 2026-12-27): `/forgot-password`, the `/register` chooser, `/register/student`, and `/register/tutor` dropped redundant bullet lists, technical implementation badges/subtitles, the `/register` backend notice box, and the tutor "After registration" checklist. All forms, validation, error states, and conditional backend-unconfigured notices remain; login, verify-email, and reset-password were left unchanged.
- `/register` is a compact, centered role chooser that fits without vertical scrolling at 1440×900, 1366×768, 1280×720, 1024×768, 768×1024, 390×844, 375×667, and 320×844. The short 320×568 viewport still scrolls about 95 px.
- Favicon and PWA manifest use `public/NewLogo.png` (505×480 PNG); the in-app `Logo` component remains SVG.
- Landing page in specification order: hero, teaching methods, how it works, featured tutors, benefits, become-a-tutor, testimonials, with honest empty states until real data exists.
- Announced lazy-route loading state, branded route error recovery, 404 page, scroll restoration, and cross-route hash navigation.
- Tutor discovery at `/find-tutors` for public visitors and `/student/find-tutors` inside the student workspace. The student route uses the workspace shell/sidebar without the public marketing hero; the top-bar search submits a keyword. Both routes use URL-synced filters, sorting, pagination, compare tray, favourites, and honest empty/loading/error/unconfigured states.
- Public tutor profiles with verified qualifications, certificates, services and rates, service areas, availability, and moderated reviews.
- Tutor workspace: profile basics, avatar, subjects and levels, online/in-person services, pricing and durations, service areas, qualifications, certificate uploads, weekly availability, and blocked periods.
- Student onboarding, favourites, and a booking request flow with server-priced modes, subjects, levels, durations, locations, and real availability.
- Booking management for both roles: accept/decline, cancel with reasons, reschedule request and response, complete, review, history filters, and notifications.
- Role-aware student and tutor dashboards, settings, notifications, and mobile workspace navigation.
- One-to-one messaging with realtime inserts, unread counts, read receipts, private attachments, and a report path for profiles, reviews, and messages.
- Learning management: materials, assignments, submissions with files, grading and feedback, progress records, and student progress timelines.
- Participant-only classroom with an external `https://` meeting link, a labelled Jitsi fallback, session start/end lifecycle, and honest provider limits.
- Administration: verification queue with credential and certificate review, user status and role management, admin account creation for confirmed student/tutor accounts (without email), subjects/categories, booking monitoring, review moderation, reports, settings, statistics, audit log, and security checklist.
- Auth UI and session handling: login, role-specific registration, email verification, password recovery, PKCE, protected and guest-only route guards, and safe redirect-after-login. Registration and recovery forms show guidance when email delivery fails; signup confirmation and password recovery were owner-confirmed working end-to-end on 2026-12-27. The verification screen refreshes automatically when the address is confirmed from another device: the original signed-out sign-up tab polls the narrow `email_verification_status` RPC every 5 seconds (and on focus/visibility) using the auth user ID returned at sign-up, and a signed-in unconfirmed tab re-reads its user with `getUser()`. Once confirmed, the pending state clears and the screen offers **Continue to log in** (or **Continue to your account**) without a reload.
- Server-side account creation: the `admin-create-account` Supabase Edge Function validates the caller's active admin role from `user_roles`/`profiles`, calls `auth.admin.createUser({ email_confirm: true })` with the service-role key, permits only `student`/`tutor`, repairs missing trigger rows defensively, and writes an `admin_actions` audit row. Verified live for admin create (student and tutor), duplicate `409`, non-admin `403`, sign-in with confirmed email, audit row insertion, and cleanup.
- The original twelve Supabase migrations cover identity through administration, RLS, private storage, realtime, booking constraints, audit trails, and dashboard fixes. Timestamped review-fix migrations through `20261215000450` harden certificates, conversations, active-account writes, and booking rules; `20261221000100_email_verification_status.sql` adds the narrow SECURITY DEFINER `email_verification_status(uuid)` RPC used only for cross-device verification polling. These are applied and live-checked on `tutorconnect-dev`. The follow-up migration `20261224000100_review3_followups.sql` enforces the reschedule window, server-owned message timestamps, and canonical message notification links; it is applied and covered by `npm run qa:live`. Regenerate database types if future schema changes alter the API contract.
- Server-side first-admin bootstrap script (`npm run admin:create`) using a local, git-ignored secret; admin is never obtainable from signup metadata. The development administrator was created and its live admin RPCs were exercised.
- A live authenticated QA suite (`npm run qa:live`) using real confirmed student, tutor, and admin accounts against `tutorconnect-dev`. It covers anonymous denials, role sign-in, tutor verification, directory visibility, realtime messaging and attachments, booking conflicts, classroom lifecycle, completion, reviews, dashboards, learning storage, admin moderation, and suspension.
- Internal design system page at `/design-system` (`noindex`), Tailwind v4 brand tokens, reduced-motion support, and shadcn-convention primitives.
- Vitest + Testing Library unit tests (89 across 23 files), Playwright public and authenticated browser tests (66 passed, 10 intentional skips), responsive checks at 320/390/768/1024/1440 px, registration fit/centering checks, role-search and header workspace-menu checks, a screenshot capture script, and a `supabase db lint` result for the public schema with no errors and one pre-existing unused-variable warning.

### Pending live verification and out of scope

- Confirmation, recovery, and resend links are implemented, and QA/demo accounts were pre-confirmed through the admin API. The Brevo SMTP IP-block issue is resolved, and signup confirmation and password recovery were owner-confirmed working end-to-end on 2026-12-27 (emails delivered and links worked); resend delivery was not separately reported. **Admin → Users → Add account** and `npm run demo:seed` remain available for pre-confirmed development accounts. Do not disable email confirmation. The signed-in unconfirmed branch of cross-device verification polling is covered by unit tests; a real unconfirmed sign-in session cannot be created while remote email confirmation is required.
- The `/register` page fits without vertical scrolling at the standard viewports listed above; the legacy 320×568 short viewport still scrolls about 95 px. Full manual visual review at every listed width remains incomplete.
- Realtime reconnect and multi-tab behavior under network loss. A single live insert was delivered to a second client and the private attachment flow passed.
- Embedded audio/video, recording, screen sharing, and device testing; external meeting links and the labelled Jitsi fallback remain the documented classroom path. Jitsi availability is not guaranteed.
- Payments (not specified; settlement is between student and tutor).
- User blocking and group classes (not specified for this MVP; reports are the current safety path).
- A production Supabase project, production admin bootstrap, production migration application, backup/restore drill, monitoring/alerting, rate-limit tuning, custom domain, and production sign-off. The public development Cloudflare Workers deployment is live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev` (redeployed 2026-12-27) with Auth Site URL/redirect allowlist verified for that host; no production data or production SLA is claimed.

The full sequence, dependencies, and quality gates are in [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md). Migrations through `20261224000100` are applied to the development project; `npm run qa:live` passed 10/10 flows on 2026-12-26. Local verification on 2026-12-26: `npm run check` passes with 89 unit tests; Playwright passes 66 tests with 10 intentional skips, including the isolated booking → accept → complete → review journey; the smoke suite passes 60 tests with 4 project-specific skips. Signup confirmation and password recovery were owner-confirmed working end-to-end on 2026-12-27; the public development Worker is live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev`.

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check and build the production bundle into `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run typecheck` | Run TypeScript project checks. |
| `npm run check` | Run typecheck, lint, unit tests, and production build; used by GitHub Actions on pushes and pull requests. |
| `npm run lint` | Run oxlint. |
| `npm test` | Run Vitest once. |
| `npm run test:watch` | Run Vitest in watch mode. |
| `npm run e2e` | Build, then run Playwright public and authenticated browser checks on desktop and mobile. |
| `npm run e2e:smoke` | Build, then run the public Playwright smoke suite; also run by GitHub Actions. |
| `npm run qa:live` | Run the authenticated live Supabase suite against `tutorconnect-dev`. Requires `.env.test` and `.env.admin`. |
| `npm run screenshots` | Capture full-page QA screenshots. Requires a preview server at `http://127.0.0.1:4173`. |
| `npm run admin:create` | Promote or create the first administrator using `.env.admin` (local only). |
| `npm run test:users:create` | Create or refresh confirmed student/tutor QA accounts and write `.env.test` (local only). |
| `npm run demo:seed` | Create or refresh six demo accounts (three students, three published demo tutors) and write `.env.demo` (local only). |
| `npm run format` | Format with Prettier. |

First Playwright run on a machine:

```bash
npx playwright install chromium
```

Screenshot capture:

```bash
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
# in a second terminal
npm run screenshots
```

Screenshots are written to `screenshots/` by default. Override with `SCREENSHOT_BASE_URL` and `SCREENSHOT_DIR`.

---

## Project structure

```text
src/
  app/
    router.tsx              Lazy route tree
  components/
    auth/                   Auth cards, forms, notices, and route guards
    brand/                  Logo
    common/                 Container, headings, empty states, dialogs, pagination, motion, meta helpers
    layout/                 Site header/footer, shared workspace navigation, admin navigation, auth cards/forms, guards
    legal/                  Shared policy document layout
    marketing/              Landing-page sections
    providers/              Query, Auth, Motion, and toast providers
    safety/                 Content report dialog
    tutors/                 Directory filters, tutor cards, compare tray
    ui/                     shadcn-style primitives
  config/                   Site navigation/metadata, workspace role copy, education levels, timezones
  content/                  Journeys and FAQ copy
  features/tutor-workspace/ Profile, services, qualifications, certificates, availability cards
  hooks/                    Document metadata, favourites
  layouts/                  Root, marketing, auth, and role-aware dashboard layouts
  lib/
    auth/                   Safe redirect, auth-callback errors, and tab-scoped pending verification storage
    supabase/               Guarded client, auth service, error mapping
    booking-slots.ts        Timezone-aware slot generation
    directory-filters.ts    URL filter state
    validation/             Shared Zod schemas
    utils.ts                Class merge helper
  pages/                    Public, auth, booking, messaging, learning, classroom, settings, and dashboard routes
  pages/admin/              Administration and moderation routes
  providers/                Session, profile, and role provider
  services/                 Marketplace, bookings, messaging, learning, admin, safety
  stores/                   Zustand UI, compare, and filter state
  test/                     Vitest setup
  types/                    Auth, marketplace, booking, messaging, learning, admin, and generated database types
e2e/                        Playwright smoke tests
public/                     NewLogo.png favicon/PWA icon, manifest, robots, and static metadata
supabase/functions/         Edge Functions (`admin-create-account`)
supabase/migrations/        Phase 2–9 migrations plus lint-fix, review, and verification-status follow-ups
supabase/templates/         Verification and recovery email HTML references
docs/                       Architecture, schema, security, design, project guide, plan, Supabase setup
scripts/                    Screenshots, first-admin bootstrap, QA accounts, demo seed
wrangler.jsonc              Cloudflare Workers static-assets and SPA fallback config
```

---

## Design direction

Deep purple, lavender, electric blue/cyan, white, and navy, with Plus Jakarta Sans for display and Inter for body. Marketing pages are expressive; functional surfaces are calmer. All motion respects `prefers-reduced-motion`.

Reference: [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md).

---

## Architecture and security

- Frontend: React 19, Vite 8, TypeScript 7, React Router 7, TanStack Query, Zustand, React Hook Form + Zod, Motion.
- Backend: Supabase Auth, PostgreSQL, private/public Storage buckets, and Realtime. Transactional workflows use Postgres RPC/`SECURITY DEFINER` functions.
- Public tutor profile data is separated from private contact details, certificates, and verification records. Private files use short-lived signed URLs.
- Admin access is controlled by the server-side `user_roles` table and `private.is_admin()`, never editable user metadata. Admin mutations are written to `admin_actions`.
- Anonymous users can read only public catalogue/profile RPC output; direct reads of `bookings`, `messages`, and other private tables are denied at the grant level. Authenticated RLS allow/deny checks have been executed with real student, tutor, and admin sessions on the development project.
- No secrets in the client bundle. The generated database types, bundle, and migrations are checked locally; the live storage, realtime, and RLS matrix is recorded in `docs/SUPABASE_SETUP.md` and `docs/SECURITY.md`.

Read:

- [`docs/PROJECT_GUIDE.md`](docs/PROJECT_GUIDE.md) — stack, file map, runtime flow, UI clean-up rationale, decision log
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/DATABASE.md`](docs/DATABASE.md)
- [`docs/SECURITY.md`](docs/SECURITY.md)
- [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md)
- [`docs/DEPENDENCIES.md`](docs/DEPENDENCIES.md)
- [`docs/SERVICE_LIMITS.md`](docs/SERVICE_LIMITS.md)
- [`docs/DECISIONS_AND_GAPS.md`](docs/DECISIONS_AND_GAPS.md)

---

## Deployment target

**Development deployment (live):** The Cloudflare Workers static-assets Worker `tutor-connect-2-0-0` is deployed at `https://tutor-connect-2-0-0.dip-nep123.workers.dev`. It was redeployed on 2026-12-27 from commit `c85d01e` with the SPA build serving `./dist` and `not_found_handling: "single-page-application"` from `wrangler.jsonc`. Live checks confirmed SPA fallback routes, `_headers` security headers, immutable asset caching, bundled browser-safe env values, the public tutor directory, sign-in, session persistence, workspace navigation, and logout. Supabase Auth `site_url` is `https://tutor-connect-2-0-0.dip-nep123.workers.dev` and `additional_redirect_urls` includes `https://tutor-connect-2-0-0.dip-nep123.workers.dev/**` (confirmed with `npx supabase config diff` on 2026-12-27). Production Supabase, a custom domain, and CI deployment gates are still pending.

Cloudflare Worker build settings used for deployment:

| Setting | Value |
|---|---|
| Build command | `npm run build` with `VITE_APP_URL=https://tutor-connect-2-0-0.dip-nep123.workers.dev` |
| Build output directory | `dist` |
| Deploy command | `npx wrangler deploy` |
| Node version | `22.22.2` or newer |
| Build-time environment variables | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_APP_URL=https://tutor-connect-2-0-0.dip-nep123.workers.dev` |

The retained Worker config supplies the SPA fallback. Because this is a client-rendered SPA, SEO metadata is applied at runtime; prerendering or static generation is a documented follow-up in the architecture plan.

The admin bootstrap, demo seed, and QA scripts run locally only. Do not add `SUPABASE_SECRET_KEY` or `.env.admin` to hosting environment variables, CI logs, or any `VITE_` variable. The `admin-create-account` Edge Function runs server-side on Supabase with its own runtime-provided service-role credentials; it is not bundled into the client.

---

## Honesty rules for contributors

1. Do not add sample tutors, reviews, ratings, activity numbers, contact emails, or social URLs that are not real.
2. Do not wire a control to a fake success path. If a feature is not implemented, label the phase and disable or omit the action.
3. Do not weaken RLS or put private documents in public storage to make a demo work.
4. Update the phase checklist and relevant docs when a feature moves from preview to production.
