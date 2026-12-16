# TutorConnect

A verification-first tutoring marketplace for **online and in-person learning**, built with React, TypeScript, Tailwind CSS, and Supabase.

> **Current status (2026-12-16): Phases 1–9 implemented; dev backend linked, migrated, and live-QA verified; public Cloudflare Workers deployment offline/paused pending review fixes; custom SMTP still pending.**
> The public marketplace, tutor onboarding, booking requests, dashboards, messaging, learning management, the external-link/Jitsi classroom, and administration are implemented. The `tutorconnect-dev` Supabase project has all twelve migrations applied, the database linter is clean, and the public catalogue/search work anonymously. A dedicated authenticated live suite passes 10/10 flows across student, tutor, and admin accounts, including RLS denials, storage, realtime, bookings, classroom lifecycle, reviews, learning, moderation, and suspension. The development administrator, local-only QA accounts, and six confirmed development demo accounts (three students, three published tutors) exist; their credentials live only in git-ignored local env files. The `admin-create-account` Edge Function is deployed so an administrator can create confirmed student or tutor accounts without email. Playwright passes 62 checks with 6 documented skips, including authenticated browser smoke at all required widths. The public development Worker deployment is currently offline/paused while the code-review findings are addressed. Custom SMTP/email delivery, a production Supabase project, backups, monitoring, and a custom domain remain pending, so public self-registration and password-reset email delivery still fail with an honest error until SMTP is configured.

---

## Quick start

**Requirements:** Node.js `>=22.12.0`, npm.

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

Then follow [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md) for the migration order, email settings, Edge Function deployment, and first-administrator bootstrap. The development project already has migrations `20261213000100` through `20261215000100` applied and the `admin-create-account` Edge Function deployed. To create the first administrator, copy `.env.admin.example` to `.env.admin`, fill in the project URL, secret key, and admin identity, and run `npm run admin:create`. That file is local and git-ignored. To create or refresh the two confirmed QA accounts used by the live suites, run `npm run test:users:create`; it writes `.env.test`, also git-ignored. To create or refresh the six confirmed demo student/tutor accounts (demo-marked names and profiles, three published verified tutors with zero review/session statistics), run `npm run demo:seed`; it writes `.env.demo`, also git-ignored. Demo credentials are never hard-coded in `src/`.

Signed-in administrators can also create confirmed student or tutor accounts from **Admin → Users → Add account**. That flow calls the `admin-create-account` Edge Function, which verifies the caller is an active administrator, creates the auth user with the service role, writes an `admin_actions` audit row, and returns the created user ID. The browser never receives a service-role key. A temporary password is shown once in the dialog so the administrator can share it privately. Because custom SMTP is not configured on `tutorconnect-dev`, public self-registration and password-recovery emails fail with an honest message until SMTP is configured.

Never put a Supabase secret key in a `VITE_` variable. Server-only secrets belong in Edge Function secrets or the local, git-ignored `.env.admin` file used by `npm run admin:create`.

---

## What exists today

### Implemented

- Responsive marketing site with a sticky header, keyboard-accessible mobile sheet navigation, footer, skip link, and page transitions. Signed-in visitors see role-aware workspace links in the header and workspace links in the footer instead of the public marketing navigation and guest account links; signed-out visitors keep the marketing navigation.
- Landing page in specification order: hero, teaching methods, how it works, featured tutors, benefits, become-a-tutor, testimonials, with honest empty states until real data exists.
- Announced lazy-route loading state, branded route error recovery, 404 page, scroll restoration, and cross-route hash navigation.
- Public marketplace at `/find-tutors` with URL-synced filters, sorting, pagination, compare tray, favourites, and empty/loading/error/unconfigured states.
- Public tutor profiles with verified qualifications, certificates, services and rates, service areas, availability, and moderated reviews.
- Tutor workspace: profile basics, avatar, subjects and levels, online/in-person services, pricing and durations, service areas, qualifications, certificate uploads, weekly availability, and blocked periods.
- Student onboarding, favourites, and a booking request flow with server-priced modes, subjects, levels, durations, locations, and real availability.
- Booking management for both roles: accept/decline, cancel with reasons, reschedule request and response, complete, review, history filters, and notifications.
- Role-aware student and tutor dashboards, settings, notifications, and mobile workspace navigation.
- One-to-one messaging with realtime inserts, unread counts, read receipts, private attachments, and a report path for profiles, reviews, and messages.
- Learning management: materials, assignments, submissions with files, grading and feedback, progress records, and student progress timelines.
- Participant-only classroom with an external `https://` meeting link, a labelled Jitsi fallback, session start/end lifecycle, and honest provider limits.
- Administration: verification queue with credential and certificate review, user status and role management, admin account creation for confirmed student/tutor accounts (without email), subjects/categories, booking monitoring, review moderation, reports, settings, statistics, audit log, and security checklist.
- Auth UI and session handling: login, role-specific registration, email verification, password recovery, PKCE, protected and guest-only route guards, and safe redirect-after-login. Public registration and recovery forms map the live `Error sending confirmation/recovery email` failure to an honest SMTP-not-configured message.
- Server-side account creation: the `admin-create-account` Supabase Edge Function validates the caller's active admin role from `user_roles`/`profiles`, calls `auth.admin.createUser({ email_confirm: true })` with the service-role key, permits only `student`/`tutor`, repairs missing trigger rows defensively, and writes an `admin_actions` audit row. Verified live for admin create (student and tutor), duplicate `409`, non-admin `403`, sign-in with confirmed email, audit row insertion, and cleanup.
- Twelve Supabase migrations covering identity through administration, RLS, private storage buckets, realtime publication, booking exclusion constraints, audit trails, service-role grants, dashboard notification reads, and publish-completion guards. A generated `src/types/database.types.ts` mirrors the live development schema.
- Server-side first-admin bootstrap script (`npm run admin:create`) using a local, git-ignored secret; admin is never obtainable from signup metadata. The development administrator was created and its live admin RPCs were exercised.
- A live authenticated QA suite (`npm run qa:live`) using real confirmed student, tutor, and admin accounts against `tutorconnect-dev`. It covers anonymous denials, role sign-in, tutor verification, directory visibility, realtime messaging and attachments, booking conflicts, classroom lifecycle, completion, reviews, dashboards, learning storage, admin moderation, and suspension.
- Internal design system page at `/design-system` (`noindex`), Tailwind v4 brand tokens, reduced-motion support, and shadcn-convention primitives.
- Vitest + Testing Library unit tests, Playwright public and authenticated browser tests, responsive checks at 320/390/768/1024/1440 px, a screenshot capture script, and a clean `supabase db lint` result for the public schema.

### Pending live verification and out of scope

- Custom SMTP and real email delivery. Confirmation, recovery, and resend links are implemented and the accounts used for QA and demo seeding were pre-confirmed through the admin API, but inbox delivery has not been exercised end-to-end. On `tutorconnect-dev` (confirmation required, no custom SMTP), public `signUp` currently returns `Error sending confirmation email` and creates no auth user; until SMTP is configured, use **Admin → Users → Add account** or `npm run demo:seed` for development accounts. Do not disable email confirmation to work around this.
- Realtime reconnect and multi-tab behavior under network loss. A single live insert was delivered to a second client and the private attachment flow passed.
- Embedded audio/video, recording, screen sharing, and device testing; external meeting links and the labelled Jitsi fallback remain the documented classroom path. Jitsi availability is not guaranteed.
- Payments (not specified; settlement is between student and tutor).
- User blocking and group classes (not specified for this MVP; reports are the current safety path).
- A production Supabase project, production admin bootstrap, production migration application, backup/restore drill, monitoring/alerting, rate-limit tuning, custom domain, and production sign-off. The public development Cloudflare Workers deployment is currently offline/paused while the code-review findings are addressed; `wrangler.jsonc` is retained for a later controlled re-deploy, and no production data or production SLA is claimed.

The full sequence, dependencies, and quality gates are in [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md). Authenticated business flows are covered by the live service suite; the authenticated Playwright check is a browser/route/responsive smoke. Email delivery still requires SMTP configuration, and public hosting remains paused while the code-review fixes are addressed.

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check and build the production bundle into `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run typecheck` | Run TypeScript project checks. |
| `npm run lint` | Run oxlint. |
| `npm test` | Run Vitest once. |
| `npm run test:watch` | Run Vitest in watch mode. |
| `npm run e2e` | Build, then run Playwright public and authenticated browser checks on desktop and mobile. |
| `npm run qa:live` | Run the authenticated live Supabase suite against `tutorconnect-dev`. Requires `.env.test` and `.env.admin`. |
| `npm run screenshots` | Capture full-page QA screenshots. Requires a preview server at `http://127.0.0.1:4173`. |
| `npm run check` | Typecheck, lint, unit tests, and production build. |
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
    layout/                 Marketing header/footer and admin navigation
    legal/                  Shared policy document layout
    marketing/              Landing-page sections
    providers/              Query, Auth, Motion, and toast providers
    safety/                 Content report dialog
    tutors/                 Directory filters, tutor cards, compare tray
    ui/                     shadcn-style primitives
  config/                   Site navigation, metadata, education levels, timezones
  content/                  Journeys and FAQ copy
  features/tutor-workspace/ Profile, services, qualifications, certificates, availability cards
  hooks/                    Document metadata, favourites
  layouts/                  Root, marketing, auth, and role-aware dashboard layouts
  lib/
    auth/                   Safe redirect and auth-callback error helpers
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
public/                     Favicon, manifest, robots, and static metadata
supabase/functions/         Edge Functions (`admin-create-account`)
supabase/migrations/        Phase 2–9 migrations plus lint-fix and publish-guard follow-ups
supabase/templates/         Verification and recovery email HTML references
docs/                       Architecture, schema, security, design, plan, Supabase setup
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

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/DATABASE.md`](docs/DATABASE.md)
- [`docs/SECURITY.md`](docs/SECURITY.md)
- [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md)
- [`docs/DEPENDENCIES.md`](docs/DEPENDENCIES.md)
- [`docs/SERVICE_LIMITS.md`](docs/SERVICE_LIMITS.md)
- [`docs/DECISIONS_AND_GAPS.md`](docs/DECISIONS_AND_GAPS.md)

---

## Deployment target

**Development deployment (paused):** The Cloudflare Workers static-assets Worker `tutor-connect-2-0-0` (previously `https://tutor-connect-2-0-0.dip-nep123.workers.dev`) is currently offline/paused while the code-review findings are addressed. Keep the public route disabled until the security and booking fixes are verified and a controlled re-deploy is approved. The repo root `wrangler.jsonc` is retained for a future deploy and serves `./dist` with `not_found_handling: "single-page-application"` for SPA routes. Production Supabase, a custom domain, and CI gates for production are still pending.

Cloudflare Worker build settings (for a future controlled re-deploy):

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | `22` or newer |
| Build-time environment variables | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_APP_URL=https://tutor-connect-2-0-0.dip-nep123.workers.dev` (when re-enabled) |

The retained Worker config supplies the SPA fallback. Because this is a client-rendered SPA, SEO metadata is applied at runtime; prerendering or static generation is a documented follow-up in the architecture plan.

The admin bootstrap, demo seed, and QA scripts run locally only. Do not add `SUPABASE_SECRET_KEY` or `.env.admin` to hosting environment variables, CI logs, or any `VITE_` variable. The `admin-create-account` Edge Function runs server-side on Supabase with its own runtime-provided service-role credentials; it is not bundled into the client.

---

## Honesty rules for contributors

1. Do not add sample tutors, reviews, ratings, activity numbers, contact emails, or social URLs that are not real.
2. Do not wire a control to a fake success path. If a feature is not implemented, label the phase and disable or omit the action.
3. Do not weaken RLS or put private documents in public storage to make a demo work.
4. Update the phase checklist and relevant docs when a feature moves from preview to production.
