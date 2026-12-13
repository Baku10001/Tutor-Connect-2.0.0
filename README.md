# TutorConnect

A verification-first tutoring marketplace for **online and in-person learning**, built with React, TypeScript, Tailwind CSS, and Supabase.

> **Current status: Phase 2 — secure accounts implemented, live backend verification pending.**
> The public site, design system, routing, and Phase 2 authentication code are implemented. Student and tutor registration, login, email verification, password recovery, protected routes, and the account shell are wired to Supabase Auth and Postgres RLS. This workspace has **no Supabase credentials**, so live auth, email delivery, and RLS have not been verified here. Tutor onboarding, search, booking, messaging, and dashboards are specified but **not built yet**. Pages that depend on them say so explicitly instead of showing fake accounts, tutors, reviews, or metrics.

---

## Quick start

**Requirements:** Node.js `>=22.12.0`, npm.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

Supabase is **not required** to run the public site. Without it, auth forms stay disabled and show an explicit "backend not configured" notice. Copy `.env.example` to `.env.local` when a Supabase project exists:

```bash
cp .env.example .env.local
```

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_APP_URL=http://localhost:5173
```

Then follow [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md) to apply the Phase 2 migration, configure email confirmation/SMTP, and create the first administrator.

Never put a Supabase secret key in a `VITE_` variable. Server-only secrets belong in Edge Function secrets or the local, git-ignored `.env.admin` file used by `npm run admin:create`.

---

## What exists today

### Implemented

- Responsive marketing site with a sticky header, keyboard-accessible mobile sheet navigation, footer, skip link, and page transitions.
- Landing page in specification order: hero, teaching methods, how it works, featured tutors, benefits, become-a-tutor, testimonials.
- Honest empty states for featured tutors and testimonials until real Supabase data exists.
- Announced lazy-route loading state, branded route error recovery, 404 page, scroll restoration, and cross-route hash navigation.
- Public pages: Find Tutors preview (including teaching-mode intent from the landing page), How It Works, Become a Tutor, About, Contact, Terms, Privacy, 404.
- Phase 2 auth UI: login, student registration, tutor registration with live subject choices, password recovery, reset, email verification, and a signed-in account page.
- Session handling with `getSession` + `onAuthStateChange`, PKCE, protected and guest-only route guards, safe redirect-after-login, role-aware header/mobile navigation, and honest unconfigured/error states.
- Phase 2 Postgres migration with enums, profiles, roles, private contacts, student/tutor drafts, catalog seeds, platform settings, protected-field triggers, RLS, and least-privilege grants.
- Server-side first-admin bootstrap script (`npm run admin:create`) using a local, git-ignored secret; admin is never obtainable from signup metadata.
- Internal design system page at `/design-system` (`noindex`).
- Tailwind v4 brand tokens, semantic colours, gradients, shadows, display/body fonts, reduced-motion support.
- UI primitives in the shadcn convention: Button, Badge, Card, Input/Textarea, Sheet, Tabs, Accordion, Separator, Skeleton.
- Typed Zod validation primitives and a guarded Supabase client factory.
- Vitest + Testing Library unit tests, Playwright desktop/mobile smoke tests, and a screenshot capture script.

### Intentionally not implemented yet

- Tutor onboarding, verification, qualifications, certificates, rates, and availability.
- Tutor search results, public tutor profiles, booking, messaging, reviews, materials, progress, or reports.
- Dashboards and account settings beyond the Phase 2 account shell.
- Payments (not specified; proposed as outside MVP scope, with settlement between student and tutor).
- Live chat/video infrastructure.
- A live Supabase project in this workspace. The migration, RLS checks, email delivery, and full auth journey are written but **not verified** until credentials and SMTP are provided.

The full sequence, dependencies, and quality gates are in [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md). Phase 2 remains gated on a Supabase project URL, publishable/secret keys, SMTP, and the first admin identity.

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
| `npm run e2e` | Build, then run Playwright smoke tests on desktop and mobile. |
| `npm run screenshots` | Capture full-page QA screenshots. Requires a preview server at `http://127.0.0.1:4173`. |
| `npm run check` | Typecheck, lint, unit tests, and production build. |
| `npm run admin:create` | Promote or create the first administrator using `.env.admin` (local only). |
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
    common/                 Container, headings, empty states, motion, meta helpers
    layout/                 Marketing header and footer
    legal/                  Shared policy document layout
    marketing/              Landing-page sections
    providers/              Query, Auth, Motion, and toast providers
    ui/                     shadcn-style primitives
  config/                   Site navigation, metadata, education levels
  content/                  Journeys and FAQ copy
  hooks/                    Document metadata
  layouts/                  Root, marketing, and auth layouts
  lib/
    auth/                   Safe redirect and auth-callback error helpers
    supabase/               Guarded client, auth service, error mapping
    validation/             Shared Zod schemas
    utils.ts                Class merge helper
  pages/                    Route components, including account and auth pages
  providers/                Session, profile, and role provider
  stores/                   Zustand UI state
  test/                     Vitest setup
  types/                    Auth and identity types
e2e/                        Playwright smoke tests
public/                     Favicon, manifest, robots, Cloudflare headers/redirects
supabase/migrations/        Phase 2 identity, catalog, triggers, RLS, seeds
supabase/templates/         Verification and recovery email HTML references
docs/                       Architecture, schema, security, design, plan, Supabase setup
scripts/                    Screenshot capture and first-admin bootstrap
```

---

## Design direction

Deep purple, lavender, electric blue/cyan, white, and navy, with Plus Jakarta Sans for display and Inter for body. Marketing pages are expressive; functional surfaces are calmer. All motion respects `prefers-reduced-motion`.

Reference: [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md).

---

## Architecture and security

- Frontend: React 19, Vite 8, TypeScript 7, React Router 7, TanStack Query, Zustand, React Hook Form + Zod, Motion.
- Backend: Supabase Auth and PostgreSQL for Phase 2; Storage, Realtime, and Edge Functions arrive with later phases.
- Transactional workflows use Postgres RPC/`SECURITY DEFINER` functions; client-side validation is not treated as security.
- Public tutor profile data is separated from private contact details, certificates, and verification records.
- Admin access is controlled by the server-side `user_roles` table and `private.is_admin()`, never editable user metadata.
- Phase 2 RLS keeps profiles private to the owner (plus admin); public tutor discovery is deliberately deferred to Phase 3.
- No secrets in the client bundle. RLS allow/deny tests are required in every backend phase; Phase 2 checks are documented in `docs/SUPABASE_SETUP.md` and still need a live project.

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

Cloudflare Pages, GitHub, and Supabase free tiers only.

Cloudflare Pages settings:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | `22` or newer |
| Environment variables | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_APP_URL` |

`public/_redirects` provides the SPA fallback. `public/_headers` sets security headers and long-lived asset caching. Because this is a client-rendered SPA, SEO metadata is applied at runtime; prerendering or static generation is a documented follow-up in the architecture plan.

The admin bootstrap runs locally only. Do not add `SUPABASE_SECRET_KEY` or `.env.admin` to Cloudflare Pages, CI logs, or any `VITE_` variable. Production admin creation is a deliberate operator action, not a deploy step.

---

## Honesty rules for contributors

1. Do not add sample tutors, reviews, ratings, activity numbers, contact emails, or social URLs that are not real.
2. Do not wire a control to a fake success path. If a feature is not implemented, label the phase and disable or omit the action.
3. Do not weaken RLS or put private documents in public storage to make a demo work.
4. Update the phase checklist and relevant docs when a feature moves from preview to production.
