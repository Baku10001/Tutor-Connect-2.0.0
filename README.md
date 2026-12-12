# TutorConnect

A verification-first tutoring marketplace for **online and in-person learning**, built with React, TypeScript, Tailwind CSS, and Supabase.

> **Current status: Phase 1 — foundation and design system.**
> The public site, design system, routing, and quality gates are implemented. Authentication, tutor onboarding, search, booking, messaging, and dashboards are specified but **not built yet**. Pages that depend on them say so explicitly instead of showing fake accounts, tutors, reviews, or metrics.

---

## Quick start

**Requirements:** Node.js `>=22.12.0`, npm.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

Supabase is **not required** to run the public site. Copy `.env.example` to `.env.local` when a Supabase project exists:

```bash
cp .env.example .env.local
```

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_APP_URL=http://localhost:5173
```

Never put a Supabase secret key in a `VITE_` variable. Server-only secrets belong in Edge Function secrets or a local, git-ignored admin file.

---

## What exists today

### Implemented

- Responsive marketing site with a sticky header, keyboard-accessible mobile sheet navigation, footer, skip link, and page transitions.
- Landing page in specification order: hero, teaching methods, how it works, featured tutors, benefits, become-a-tutor, testimonials.
- Honest empty states for featured tutors and testimonials until real Supabase data exists.
- Announced lazy-route loading state, branded route error recovery, 404 page, scroll restoration, and cross-route hash navigation.
- Public pages: Find Tutors preview (including teaching-mode intent from the landing page), How It Works, Become a Tutor, About, Contact, Terms, Privacy, 404.
- Auth-stage previews with disabled forms: login, student/tutor registration, password recovery, reset, email verification.
- Internal design system page at `/design-system` (`noindex`).
- Tailwind v4 brand tokens, semantic colours, gradients, shadows, display/body fonts, reduced-motion support.
- UI primitives in the shadcn convention: Button, Badge, Card, Input/Textarea, Sheet, Tabs, Accordion, Separator, Skeleton.
- Typed Zod validation primitives and a Supabase client factory that fails honestly when unconfigured.
- Vitest + Testing Library unit tests, Playwright desktop/mobile smoke tests, and a screenshot capture script.

### Intentionally not implemented yet

- Supabase schema, migrations, RLS policies, Auth, and Edge Functions.
- Student or tutor accounts, onboarding, verification, and dashboards.
- Tutor search results, profiles, availability, booking, messaging, reviews, materials, progress, or reports.
- Payments (not specified; proposed as outside MVP scope, with settlement between student and tutor).
- Live chat/video infrastructure.

The full sequence, dependencies, and quality gates are in [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md). Phase 2 is blocked until a Supabase project URL, publishable key, and the first admin identity are available.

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
    auth/                   Auth-stage preview shell and card
    brand/                  Logo
    common/                 Container, headings, empty states, motion, meta helpers
    layout/                 Marketing header and footer
    legal/                  Shared policy document layout
    marketing/              Landing-page sections
    providers/              Query, Motion, and toast providers
    ui/                     shadcn-style primitives
  config/                   Site navigation and metadata
  content/                  Journeys and FAQ copy
  hooks/                    Document metadata
  layouts/                  Root, marketing, and auth layouts
  lib/
    supabase/               Guarded browser client factory
    validation/             Shared Zod schemas
    utils.ts                Class merge helper
  pages/                    Route components
  stores/                   Zustand UI state
  test/                     Vitest setup
e2e/                        Playwright smoke tests
public/                     Favicon, manifest, robots, Cloudflare headers/redirects
docs/                       Architecture, schema, security, design, plan
scripts/                    Screenshot capture
```

---

## Design direction

Deep purple, lavender, electric blue/cyan, white, and navy, with Plus Jakarta Sans for display and Inter for body. Marketing pages are expressive; functional surfaces are calmer. All motion respects `prefers-reduced-motion`.

Reference: [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md).

---

## Architecture and security

- Frontend: React 19, Vite 8, TypeScript 7, React Router 7, TanStack Query, Zustand, React Hook Form + Zod, Motion.
- Backend target: Supabase Auth, PostgreSQL, RLS, Storage, Realtime, Edge Functions.
- Transactional workflows use Postgres RPC/`SECURITY DEFINER` functions; client-side validation is not treated as security.
- Public tutor profile data is separated from private contact details, certificates, and verification records.
- Admin access is controlled by server-side roles, never editable user metadata.
- No secrets in the client bundle. RLS allow/deny tests are required in every backend phase.

Read:

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/DATABASE.md`](docs/DATABASE.md)
- [`docs/SECURITY.md`](docs/SECURITY.md)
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

---

## Honesty rules for contributors

1. Do not add sample tutors, reviews, ratings, activity numbers, contact emails, or social URLs that are not real.
2. Do not wire a control to a fake success path. If a feature is not implemented, label the phase and disable or omit the action.
3. Do not weaken RLS or put private documents in public storage to make a demo work.
4. Update the phase checklist and relevant docs when a feature moves from preview to production.
