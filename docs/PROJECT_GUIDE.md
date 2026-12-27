# TutorConnect — Implementation, Stack, and Decision Guide

> **Scope of this document:** a practical, end-to-end explanation of what TutorConnect is built with, where each piece lives, how the parts fit together at runtime, and why the implementation took the path it did instead of the obvious alternatives. It is written for maintainers joining the codebase.
>
> **Status note:** the `ui-clean-up` work was merged to `main` and deployed to the development Worker on 2026-12-27. This guide describes the application after the auth-page declutter and mobile workspace-navigation consolidation; the earlier layout had a separate mobile workspace bar. See [§7](#7-navigation-and-layout-after-ui-clean-up) for the exact UI changes and rationale.
>
> **Companion documents:** [`ARCHITECTURE.md`](ARCHITECTURE.md) (system design), [`DATABASE.md`](DATABASE.md) (schema, RLS, RPCs), [`SECURITY.md`](SECURITY.md) (threat model and checks), [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) (tokens and components), [`DECISIONS_AND_GAPS.md`](DECISIONS_AND_GAPS.md) (product decisions), [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md) (live project state and operations), [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) (phased delivery).

---

## 1. What the application is

TutorConnect is a verification-first tutoring marketplace for **online and in-person** learning. It is a client-rendered single-page application (SPA) backed by Supabase:

- Students discover verified tutors, save favourites, book and reschedule sessions, message tutors, and use learning tools (materials, assignments, progress).
- Tutors publish a professional profile only after manual verification, configure subjects, rates, service areas, availability, and teaching modes, and manage bookings, students, materials, and reviews.
- Administrators review tutor verification requests, manage users/subjects/reviews/reports/settings, inspect statistics and audit logs, and can create pre-confirmed student/tutor accounts.
- Visitors can browse the marketing pages and the public tutor directory/profile without an account.

The application is honest about its boundaries: when Supabase is not configured, data-backed pages show explicit "backend not configured" states and account forms are disabled rather than pretending to work. No fake tutors, reviews, contact addresses, or success paths are allowed in the codebase.

---

## 2. Tech stack: what, where, and why

### 2.1 Summary table

| Concern | Technology (version family) | Where it is used | Why this choice over alternatives |
|---|---|---|---|
| Language / runtime | **TypeScript 7**, Node `>=22.22.2`, ESM | Entire `src/`, `supabase/functions/`, `scripts/`, `e2e/` | Static typing catches schema/route/prop mistakes before runtime. `strict` TS with typed Supabase rows. Plain JavaScript was rejected because the domain has many cross-cutting types (roles, bookings, RPC payloads). |
| UI runtime | **React 19** | `src/main.tsx`, all components | Hooks + Suspense fit lazy routes and query-driven data. Component model matches the rest of the ecosystem. |
| Build/dev server | **Vite 8** + `@vitejs/plugin-react` | `vite.config.ts`, `npm run dev/build/preview` | Instant HMR, native ESM, first-class TypeScript and env replacement (`import.meta.env`), small config. Next.js/Remix SSR was rejected because the authenticated product is a dashboard SPA backed by Supabase's browser SDK, and the app is hosted as static assets behind Cloudflare. SEO for the SPA is handled at runtime (with prerendering noted as a follow-up, not silently assumed). |
| Routing | **React Router 7** (`createBrowserRouter`) | `src/app/router.tsx` | Explicit nested route tree with layout routes, lazy page modules, and guard wrappers. File-based routing or a framework router would add coupling without solving a problem here. |
| Styling | **Tailwind CSS v4** via `@tailwindcss/vite` | `src/index.css`, every component | Utility classes co-located with markup; design tokens as CSS variables; no CSS-in-JS runtime. A prebuilt component kit (MUI/Mantine) was rejected to keep a distinct visual design and avoid bundle weight. |
| Primitives | **Radix UI** wrappers in shadcn/ui style | `src/components/ui/*` (`dialog`, `sheet`, `tabs`, `accordion`, `slot`, `separator`) | Accessible focus management, ARIA wiring, and keyboard behavior are hard to get right; Radix supplies that while the source stays local and restylable. |
| Icons / fonts | **lucide-react**, `@fontsource-variable` Inter + Plus Jakarta Sans | Components, `src/main.tsx` | Tree-shakable icons; self-hosted variable fonts avoid third-party font requests and layout shift. |
| Animation | **motion** (React) with `LazyMotion` + `domAnimation` in strict mode, `MotionConfig reducedMotion="user"` | `src/components/providers/app-providers.tsx`, `AnimatedOutlet`, page mount transitions | Only DOM animation features are loaded (`domAnimation`), keeping the bundle smaller than full Framer Motion; reduced-motion is respected globally. |
| Forms & validation | **React Hook Form** + **Zod v4** + `@hookform/resolvers` | `src/components/auth/*-form.tsx`, `src/components/auth/verify-email-panel.tsx`, `src/lib/validation/*` | RHF owns field state with minimal re-renders; Zod schemas are the single client-side validation contract shared by forms and tests. Manual `useState` forms were rejected for complexity and duplication. Client validation is convenience only — RPCs/RLS remain authoritative. |
| Server state | **TanStack Query v5** | `src/components/providers/app-providers.tsx`, page hooks | Caching, request deduplication, loading/error states, invalidation after mutations. Defaults: `staleTime: 30s`, `retry: 1`, `refetchOnWindowFocus: false`, mutation `retry: 0`. A global Redux store was rejected; server data is not copied into a client store. |
| Client/UI state | **Zustand v5** | `src/stores/ui-store.ts` (mobile nav Sheet), `src/stores/marketplace-store.ts` (persisted compare tray, max 4) | Tiny API, selector-based subscriptions, no provider boilerplate. The compare tray persists to `localStorage` under `tutorconnect:compare`. Context was kept for auth (long-lived session) rather than transient UI state. |
| Backend | **Supabase**: Auth, PostgreSQL, Storage, Realtime, Edge Functions (Deno) | `supabase/`, `src/lib/supabase/*`, `src/services/*` | Postgres RLS and `SECURITY DEFINER` RPCs enforce policy and invariants in the database, not in the browser. A custom API server was rejected: it would duplicate auth/storage/realtime and was unnecessary for this scope. |
| Supabase client | `@supabase/supabase-js` v2 | `src/lib/supabase/client.ts` | Browser client configured with `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: true`, `flowType: 'pkce'`. The client module rejects `sb_secret_` keys, legacy `service_role` JWTs, and non-HTTPS/non-localhost URLs, so a server secret cannot accidentally be bundled as a "publishable" key. |
| Dates/time zones | **date-fns v4** + **date-fns-tz v3** | `src/lib/booking-slots.ts`, availability/booking screens | Explicit IANA time-zone handling for availability, slot generation, and booking windows. Moment/heavy date libraries were rejected. |
| Image handling | **browser-image-compression** | `src/features/tutor-workspace/basics-card.tsx`, `src/pages/settings.tsx` | Avatars are compressed in the browser before upload, reducing Storage egress/size. |
| Notifications/toasts | **sonner** | `AppProviders`, mutation handlers | Consistent toast UI for client feedback; persistent notifications live in database rows (`notifications` table). |
| Hosting | **Cloudflare Workers static assets** via Wrangler | `wrangler.jsonc`, `public/_headers`, `dist/` | The Worker (`tutor-connect-2-0-0`) serves the Vite build from `./dist` with `not_found_handling: "single-page-application"`, giving SPA deep-link fallback without a separate origin server. `public/_headers` supplies CSP, HSTS, frame denial, and immutable caching for `/assets/*`. Cloudflare Pages or a Node SSR host were alternatives; the Worker static-assets model already matched the account/project setup and requires no server runtime. |
| Auth email | Supabase Auth SMTP via **Brevo** | Supabase project auth settings | Supabase's built-in email service is rate-limited and not meant for production volume. Brevo SMTP is configured and the owner confirmed signup confirmation and password recovery work end-to-end on 2026-12-27. A domain-authenticated sender and production domain remain follow-ups. |
| Tests | **Vitest** + jsdom + Testing Library; **Playwright**; live QA suite (`vitest.live.config.ts`) | `src/**/*.test.*`, `e2e/*.spec.ts`, live QA files | Unit tests cover pure logic and key components; Playwright covers browser flows at desktop/mobile; the live suite exercises real RLS/RPC/Realtime against `tutorconnect-dev` with confirmed QA accounts. Cypress/Jest were rejected to keep one Vite-native runner and one browser runner. |
| Lint/format | **oxlint**, `tsc -b`, Prettier | `npm run check`, editor | Fast lint with a small rule set; the build step also type-checks; Prettier handles formatting/tailwind class ordering. |

### 2.2 The dependency graph in one paragraph

`src/main.tsx` imports fonts, `src/index.css`, and renders `<App />` in React Strict Mode. `App` wraps `<RouterProvider router={router} />` in `AppProviders` (QueryClient → AuthProvider → LazyMotion/MotionConfig → Toaster). The router composes layout routes (`RootLayout`, `MarketingLayout`, `AuthLayout`, `DashboardLayout`) with lazy page modules and guard components (`GuestOnly`, `RequireAuth`, `RequireRole`). Pages call data services in `src/services/*`, which call the singleton Supabase client (`src/lib/supabase/client.ts`) for table queries, RPCs, Storage, and Realtime. Auth state comes from `AuthProvider`; UI-only state comes from Zustand stores.

---

## 3. Repository map — what is used where

```text
src/
  main.tsx                      React entry point; font imports + index.css, StrictMode
  App.tsx                       RouterProvider wrapped by AppProviders
  index.css                     Tailwind v4 import, brand tokens, base styles, reduced-motion rules
  app/router.tsx                Complete route tree, lazy imports, guard composition, errorElement
  layouts/
    root-layout.tsx             ScrollToTop + Outlet for every route (paired with the router's errorElement)
    marketing-layout.tsx        SiteHeader + main + SiteFooter for public marketing pages
    auth-layout.tsx             Auth chrome (skip link, Logo header with Back to home, animated outlet, small footer); no SiteHeader
    dashboard-layout.tsx        Signed-in workspace shell: SiteHeader + lg+ sticky sidebar (role card + DashboardNav) + animated Outlet
  components/
    layout/site-header.tsx      Single responsive header. Guest: desktop marketing nav, mobile Logo/nav sheet. Signed in: logo + role search, mobile workspace Sheet (DashboardNav), desktop Dashboard/Log out.
    layout/site-footer.tsx      Public footer; signed-in footer swaps account links for Workspace links
    layout/workspace-nav.tsx    DashboardNav (student/tutor arrays, AdminNav for admin) with icons + active styles; reused by sidebar and header Sheet
    layout/admin-nav.tsx        Admin section links + active styles
    auth/                       AuthCard, AuthShell, AuthField, PasswordInput, SubmitButton, FormAlert, backend notice, forms (login/register student/register tutor/forgot/reset/resend), VerifyEmailPanel, guards (GuestOnly/RequireAuth/RequireRole)
    brand/logo.tsx              Inline SVG logo
    common/                     Container, PageHeading, EmptyState, DataStates, PageLoader, AnimatedOutlet, ErrorBoundary (route) helpers, Pagination, motion wrappers
    marketing/                  Landing-page sections (hero, teaching modes, how it works, featured tutors, etc.)
    providers/app-providers.tsx QueryClient, AuthProvider, LazyMotion, MotionConfig, Toaster
    safety/                     Content report dialog
    tutors/                     Directory filters, tutor card, compare tray
    ui/                         Local shadcn-style primitives (button, input, textarea, select, badge, dialog, sheet, tabs, accordion, skeleton, etc.)
  config/
    site.ts                     siteConfig (name, tagline, url, public nav), workspaceHomePath, footerNav
    workspace.ts                workspaceRoleCopy: label + description for student/tutor/admin workspaces
    education-levels.ts         Student/tutor education-level options
    timezones.ts                IANA timezone options
  content/                      Journeys + FAQ copy for marketing pages
  features/tutor-workspace/     Profile/onboarding cards: basics, subjects, services/modes, service areas, qualifications, certificates, availability, teaching-mode card
  hooks/                        useDocumentMeta, useFavourites and other query hooks
  pages/                        One file per public/auth/workspace page; pages/admin/* for the admin area
  providers/auth-provider.tsx   Session + profile + role state machine (see §5)
  services/                     Data access modules: marketplace, bookings, messaging, learning, classroom, admin, safety
  stores/
    ui-store.ts                 mobileNavOpen + setters (Zustand)
    marketplace-store.ts        Persisted compare tray (max 4; localStorage key tutorconnect:compare)
  lib/
    supabase/client.ts          Guarded singleton client (URL/key safety, PKCE env)
    supabase/auth.ts            signUpStudent/Tutor, signInWithEmail, requestPasswordReset, updatePassword, resendVerificationEmail, checkEmailVerificationStatus
    supabase/data.ts            Shared query helpers
    supabase/errors.ts          Maps Supabase/network errors to safe user copy; existing-account detection
    auth/redirect.ts            safeRedirect(): only same-origin absolute paths, blocks /login and /register loops
    auth/callback.ts            Parses auth callback URL errors
    auth/verification.ts        Tab-scoped sessionStorage pending verification (email + auth user id)
    booking-slots.ts            Timezone-aware availability/slot helpers
    directory-filters.ts        URL filter/sort/pagination state helpers for tutor discovery
    notifications.ts            Notification link/label helpers
    tutor-students.ts           Tutor student list helpers
    validation/                 Zod schemas: auth, common, tutor, admin
    bookings/action-feedback.ts Feedback helpers for booking actions
    utils.ts                    cn() class merge helper
  types/                        App types (auth, marketplace, bookings, messaging, learning, admin) + generated database.types.ts
  test/setup.ts                 Vitest + Testing Library setup
e2e/
  smoke.spec.ts                 Public Playwright checks (desktop + mobile)
  authenticated.spec.ts         Live-account authenticated browser checks (routes, search, workspace menu, admin create account, etc.)
supabase/
  migrations/                   19 migrations: phases 2–9, lint fixes, security/storage hardening, email_verification_status, review3 follow-ups
  functions/admin-create-account/  Server-side admin user creation (index.ts + logic.ts)
  templates/                    Confirmation / recovery email HTML references
scripts/                        Screenshot capture, first-admin bootstrap, QA users, demo seed
public/                         NewLogo.png favicon/PWA icon, manifest, robots.txt, _headers
docs/                           Architecture, database, security, design system, setup, plan, decisions, dependencies, limits, this guide
wrangler.jsonc                  Cloudflare Worker static-assets config for ./dist + SPA fallback
```

---

## 4. Boot sequence and routing

1. `src/main.tsx` loads Inter and Plus Jakarta Sans variable fonts and `index.css`, then mounts `<App />` under `StrictMode`.
2. `App` renders `AppProviders`:
   - `QueryClientProvider` with shared defaults (see §2.1).
   - `AuthProvider`, which starts `supabase.auth.getSession()` and subscribes to `onAuthStateChange` when Supabase is configured.
   - `LazyMotion` + `MotionConfig` (respects OS reduced-motion) and the global `Toaster`.
3. `RouterProvider` mounts `src/app/router.tsx`:
   - **RootLayout** wraps every route and provides the route error element (`RouteErrorPage`) and global scroll/outlet behavior.
   - **MarketingLayout** (`SiteHeader` + `SiteFooter`) hosts `/`, `/find-tutors`, `/tutors/:tutorId`, `/how-it-works`, `/become-a-tutor`, `/about`, `/contact`, `/terms`, `/privacy`, `/design-system`, protected `/account`, and the 404 fallback.
   - **AuthLayout** hosts guest-only `/login`, `/register`, `/register/student`, `/register/tutor`, plus public `/forgot-password`, `/reset-password`, `/verify-email`. Guest-only routes are wrapped in `GuestOnly`; public recovery/verification routes are not.
   - **Protected workspace** routes are nested under `RequireAuth` → `DashboardLayout` → `RequireRole allow={[...]}`:
     - `/student` (role `student`): index dashboard, `find-tutors`, `onboarding`, `book/:tutorId`, `bookings`, `favourites`, `materials`, `assignments`, `progress`.
     - `/tutor` (role `tutor`): index dashboard, `onboarding`, `profile`, `availability`, `bookings`, `students`, `materials`, `assignments`, `progress`, `reviews`, `payments`.
     - `/admin` (role `admin`): index dashboard, `verifications`, `users`, `subjects`, `bookings`, `reviews`, `reports`, `stats`, `settings`, `audit`, `security`.
     - Shared signed-in routes: `/messages`, `/notifications`, `/settings`, `/classroom/:bookingId`.
4. Every page module is lazy-loaded, so Vite emits per-route chunks. `Suspense` inside layouts shows `PageLoader` while a chunk or route loads; a chunk failure is caught by the route error boundary with reload/home recovery actions.
5. `useDocumentMeta` sets the page title/description (`noIndex` for private or utility screens). Because delivery is an SPA, this happens at runtime; prerender/static SEO is a documented follow-up.

**Why this structure:** the router file is the single source of truth for URL structure and role protection. Guards are declarative layout elements rather than scattered `useEffect` redirects, so a signed-out visitor or wrong-role user is redirected consistently before a protected page ever renders. Lazy loading keeps the public landing bundle small; the guarded layouts own the fallback so navigation chrome stays visible.

---

## 5. Authentication and account lifecycle

### 5.1 Configuration guard

`src/lib/supabase/client.ts` reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` at build time. It exports:

- `isSupabaseConfigured` — true only for a valid URL (HTTPS, or HTTP on `localhost`/`127.0.0.1`) and a browser-safe key (not `sb_secret_*`, not a JWT whose `role` claim is `service_role`).
- `getSupabaseClient()` — lazily creates the single client with PKCE, persisted sessions, automatic token refresh, and URL session detection.

When configuration is invalid/missing, the app still renders; `AuthStatus` starts as `'unconfigured'`, and auth forms/cards show the backend notice and disable submission. This is deliberate: secrets are never placed in `VITE_` variables, and a misconfigured build fails visibly rather than leaking a key or silently accepting input.

### 5.2 AuthProvider state machine

`src/providers/auth-provider.tsx` holds `{ status, session, user, profile, role, error, isRecovery }` plus derived `isEmailVerified` / `isActive`. Status values: `'loading' | 'authenticated' | 'unauthenticated' | 'unconfigured'`.

- On mount (when configured): `getSession()` then `loadProfile(user, session)`.
- `onAuthStateChange` handles:
  - `PASSWORD_RECOVERY`: sets a session-scoped flag (`sessionStorage` key `tutorconnect:password-recovery`) so the recovery session is treated distinctly from a normal login.
  - `SIGNED_OUT`: clears session/user/profile/role.
  - `TOKEN_REFRESHED`: updates the stored session without re-loading the profile.
  - `INITIAL_SESSION`: ignored after initial `getSession()`.
  - Sign-in / user-update events: surfaces the session immediately so guards do not bounce the user, then loads the profile on a timeout (Supabase auth callbacks must stay synchronous; awaiting network work inside the callback can deadlock).
- `loadProfile` runs two parallel reads: `profiles` (display fields + `account_status`, onboarding metadata) and `user_roles` (single role). If either row is missing, the state is `authenticated` with `role: null` and an explicit error message telling the user an administrator must repair the account. A request-ID guard discards stale async results when auth events overlap.
- `refreshUser()` re-reads the auth user from the server (`auth.getUser()`) without relying only on the local token; this powers automatic verification refresh in an already signed-in tab.
- `signOut(opts)` supports `scope: 'global' | 'local' | 'others'`; password recovery completes with a global sign-out so other sessions are revoked.

Roles live in `user_roles` and are readable through RLS; they are never taken from user-editable metadata. Signup metadata may request only `student` or `tutor`, and the database signup trigger creates the corresponding profile/role. Admin can never be requested from the browser; administrator status is assigned by the local admin bootstrap or by an existing active admin through the Edge Function.

### 5.3 Signup, confirmation, recovery, and session security

Service functions live in `src/lib/supabase/auth.ts`:

| Function | Behavior |
|---|---|
| `signUpStudent` / `signUpTutor` | `auth.signUp` with `emailRedirectTo` = current origin + `/verify-email` and metadata (`full_name`, `requested_role`, phone, education level or summary/subjects). The DB trigger creates the profile/role and tutor draft. |
| `signInWithEmail` | `auth.signInWithPassword`; `LoginForm` then uses `safeRedirect` on `?redirectTo=` (fallback `/account`). |
| `requestPasswordReset` | `auth.resetPasswordForEmail` with redirect to `/reset-password`. The UI always reports a neutral success message (does not reveal whether an address exists). |
| `updatePassword` | `auth.updateUser({ password })` only inside a valid recovery state (`isRecovery` + recovery session); then marks recovery complete and signs out globally. |
| `resendVerificationEmail` | `auth.resend({ type: 'signup' })` to the same `/verify-email` redirect. |
| `checkEmailVerificationStatus` | Calls the narrow `email_verification_status(uuid)` SECURITY DEFINER RPC. Used only by a pending sign-up tab that has no session yet. |

**Cross-device verification refresh:** after sign-up, the pending tab stores `{ email, userId }` in tab-scoped `sessionStorage` (`tutorconnect:pending-verification`) and navigates to `/verify-email`. Supabase does not create a usable session before confirmation, so that tab cannot call `getUser()`. `VerifyEmailPanel` polls `email_verification_status(userId)` every 5 seconds while the tab is visible and also checks on `focus`/`visibilitychange`. If the user is already signed in but unconfirmed, the panel calls `refreshUser()` instead. Once confirmed, the screen switches to a confirmed state and offers "Continue to log in" (pending tab) or "Continue to your account" (signed-in tab) without a page reload.

**Error mapping:** `src/lib/supabase/errors.ts` translates Supabase error codes/messages (invalid credentials, existing account, rate limits, email-send failures, network failures) into safe user-facing copy. Signup/recovery forms surface guidance to use administrator-created accounts if email delivery fails; they do not expose raw backend errors.

**Redirect safety:** `safeRedirect` accepts only same-origin absolute paths that start with `/` but not `//`, and rejects `/login*` and `/register*` to prevent loops/open redirects. `getAuthCallbackError` interprets error parameters returned on auth callback URLs.

### 5.4 Admin-side account creation

`supabase/functions/admin-create-account` is a server-side Edge Function (not bundled into the browser):

1. Verifies the caller's JWT and checks `user_roles`/`profiles` that the caller is an active `admin`.
2. Accepts only `student` or `tutor` as the target role.
3. Calls `auth.admin.createUser({ email_confirm: true, ... })` with the runtime-provided service-role credentials.
4. Defensively repairs missing trigger rows if needed and writes an `admin_actions` audit row.
5. Returns the created user ID; the browser shows a generated temporary password once for the admin to share privately (no email required).

The client calls it through `src/services/admin.ts` (`createAdminUser`). The service-role key never reaches the browser; the browser only holds the publishable key and the admin's session.

### 5.5 Route guards

- `RequireAuth`: waits for auth loading; redirects unauthenticated/unconfigured users to `/login` (preserving a safe redirect target when appropriate).
- `GuestOnly`: if a session exists, sends the user to their role workspace or account area instead of showing login/register.
- `RequireRole allow={[...]}`: assumes the parent `RequireAuth` has validated the session; while loading it shows `PageLoader`; with no loaded role it redirects to `/account`; a signed-in user who lands on another role's workspace is redirected to their own role home (`/student`, `/tutor`, or `/admin`). It is a usability guard only — RLS and RPC checks remain the security boundary.

### 5.6 Auth page declutter (`ui-clean-up`, merged to `main`)

Only the pages explicitly approved were changed:

| Page | Removed | Kept |
|---|---|---|
| `/forgot-password` (`src/pages/forgot-password.tsx`, `forgot-password-form.tsx`) | Three technical bullets (Supabase link generation, no account-existence disclosure, browser/server validation); long security paragraph; duplicate email hint ("Use the address linked…"); "Recovery" badge | Eyebrow, heading, one-line description ("Enter your email and we'll send you a reset link."), email field, submit button, return-to-login link, error/alert handling |
| `/register` chooser (`src/pages/register.tsx`) | Four feature bullets per role card; blue "Registration is connected to Supabase Auth…" / "not connected" notice box | Centered layout/compact height rules, role cards with icon/title/subtitle/short description, Continue buttons, "Already have an account? Log in" |
| `/register/student` (`src/pages/register-student.tsx`) | Three intro bullets; card subtitle "Registration is handled by Supabase Auth."; "Student" badge | Eyebrow, heading, shortened one-line description, card with student form |
| `/register/tutor` (`src/pages/register-tutor.tsx`, `tutor-register-form.tsx`) | Three intro bullets; AuthCard notice about draft profile/manual review; "After registration" numbered five-step box | Eyebrow, heading, shortened one-line description, card title/subtitle, "Tutor" badge, tutor form (all fields/validation/error states intact) |

Supporting component changes:

- `AuthShell` now treats `bullets` as optional and only renders the list when non-empty.
- `AuthCard` treats `description` as optional, allows `badge` to be `null` (hides the badge), and no longer supports the removed `notice` prop.
- Login, verify-email, and reset-password pages were intentionally left untouched; they still use bullets and default card behavior.

**Why:** these pages presented the same reassurance twice (page bullets + card subtitle/badge/notice) and mixed end-user guidance with implementation details ("Supabase Auth", validation layers, certificate workflow). The result was dense on small screens and pushed the actual form below the fold. Removing redundant copy improves scanability and keeps the focus on the one action per page. The changes preserve all form controls, validation, accessibility attributes, error mapping, and the conditional backend-unconfigured notice inside `AuthCard` (which is functional feedback, not marketing copy).

---

## 6. Data access, backend architecture, and domain modules

### 6.1 Layers

```text
Page / feature component
  → service module in src/services/*.ts
    → getSupabaseClient() (src/lib/supabase/client.ts)
      → Supabase PostgREST RPC / table / Storage / Realtime channel
        → PostgreSQL RLS policies + SECURITY DEFINER functions
```

- Pages never embed SQL or create their own Supabase clients. Services are plain async functions returning typed app objects.
- Generated database types live in `src/types/database.types.ts`; app-level types live beside them (`marketplace.ts`, `bookings.ts`, etc.).
- Services follow a simple rule: read/write through tables when RLS fully expresses the rule, and call RPCs for multi-table/transactional workflows where partial writes or race conditions would be unsafe.

### 6.2 Why RPCs and RLS are central

- **RLS is the enforcement boundary.** Anonymous and authenticated grants are narrow; private tables (`bookings`, `messages`, `notifications`, `learning_*`, verification records, `admin_actions`, etc.) are not directly readable/writable by roles that do not own the row. Public discovery uses read-only projections/RPCs so private columns (contacts, certificates, internal verification data) never leak.
- **`SECURITY DEFINER` RPCs own transactions and invariants.** Examples: booking creation with conflict checks, respond/cancel/complete/reschedule lifecycle rules (including reschedule-window enforcement), review submission tied to a completed booking, admin mutations with audit rows, conversation/message writes with server-owned timestamps, notification creation, verification submission/review, and learning submission/grade flows. Doing these via multiple client-side queries would allow race conditions (double-booking, stale state, forged timestamps) or require exposing sensitive tables.
- **Storage:** public profile images are readable as needed; private files (certificates, message attachments, learning materials/submissions) live in private buckets and are accessed through short-lived signed URLs created on demand. Storage policies and RPC guards enforce ownership.
- **Realtime:** Supabase Realtime channels deliver new messages/notifications; the client subscribes only to rows it is allowed to see and reconciles with React Query caches.
- **Migrations** are ordered SQL files in `supabase/migrations` (phase 2 auth through phase 9 admin, lint fixes, publish guard, service-role grants, notification/dashboard fixes, admin verification detail, security hardening, storage mutation guards, booking rules, public profile role gate, `email_verification_status`, and Review 3 follow-ups). See [`DATABASE.md`](DATABASE.md) for each object and [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md) for the applied boundary (`20261224000100` on `tutorconnect-dev`).

### 6.3 Domain modules

| Module | Service file(s) | What it owns |
|---|---|---|
| Marketplace / profiles | `marketplace.ts` | Catalogue (subjects, levels, modes), tutor search with URL-synced filters, public tutor profile/reviews, favourites, tutor workspace data, profile/contact/qualifications/certificates/subjects/levels/services/service areas/availability/unavailability, publish toggle, onboarding completion, avatar upload/compression |
| Bookings & notifications | `bookings.ts` | Student/tutor dashboards, booking lists/detail/events, create/respond/cancel/complete, reschedule request/response, busy slots, notifications fetch/sync/read, tutor student list |
| Messaging | `messaging.ts` | Conversation list/get-or-create, unread counts, message fetch/send, attachment upload + signed URL, mark read, profile names, realtime integration in `pages/messages.tsx` |
| Learning | `learning.ts` | Tutor/student materials, upload/share/delete, assignments CRUD, submissions and files, grading, progress records, tutor review records, review submission, content reports helper |
| Classroom | `classroom.ts` | Classroom context, external meeting link, Jitsi room creation fallback, start/end lifecycle |
| Admin | `admin.ts` | Statistics, verification queue/detail/review, certificate signed URLs/verification, user search/status/role, admin account creation via Edge Function, subjects/categories, bookings, review moderation, reports resolution, settings, audit log |
| Safety | `safety.ts` | Content report creation (profiles, reviews, messages) |

### 6.4 Critical workflow summaries

- **Registration/onboarding:** signup → confirmation email → `/verify-email` → login → role workspace. Student onboarding captures education level/learning goals. Tutor onboarding builds a draft profile and requires verification before publishing.
- **Tutor publishing:** tutor fills basics, avatar, subjects/levels, services/pricing/modes, service areas, qualifications, private certificates, availability/blocked periods, then submits for verification. Admin reviews in `/admin/verifications`; approval plus publish toggle makes the tutor appear in public search. Public profile visibility is role-gated (only verified, published, active tutors).
- **Discovery:** `/find-tutors` (public) and `/student/find-tutors` (workspace shell) share `FindTutorsPage` and filter state helpers (`lib/directory-filters.ts`), including URL `?q=` keyword search. Signed-in header search submits to the role-appropriate destination (`/student/find-tutors?q=`, `/tutor/students?q=`, `/admin/users?q=`).
- **Booking lifecycle:** student creates request from tutor availability (server-priced by mode/subject/level/duration/location); tutor accepts/declines; either side can request/respond to reschedules within policy windows; cancel/complete transitions and notifications are RPC-enforced; completed bookings unlock reviews.
- **Messaging:** conversation tied to tutor/student (optionally a booking); realtime insert subscription for live messages; unread/read tracking; attachments stored privately with signed URLs.
- **Learning:** tutors create materials and share them with students; create assignments with due dates; students submit text/file; tutors grade with feedback; progress records build timelines visible to the relevant parties.
- **Classroom:** participant-only route for a booking; uses an external `https://` meeting link or a labelled Jitsi fallback; tracks start/end; clearly states provider/device limits (no embedded audio/video guarantees).
- **Admin:** verification review, user status/role management, account creation, subject catalogue, booking/review/report moderation, platform settings, statistics, audit trail, and security checklist. Admin mutations are audited.

---

## 7. Navigation and layout after UI clean-up

### 7.1 What changed

Before this branch, signed-in workspaces had **two** navigation triggers below the `lg` breakpoint (1024 px):

1. The main header hamburger opened a generic sheet listing only 4 curated workspace links (`workspaceNav` in `config/site.ts`).
2. A separate "Student workspace / Tutor workspace" bar at the top of page content held the profile name and a second hamburger that opened a sheet containing the full role navigation (`DashboardNav` from that role's link arrays).

The roles had diverging labels for the same destinations, two open/close states, and duplicated vertical chrome on every small screen.

Now:

- **Single small-screen navigation entry point.** The main header's hamburger (`Open navigation menu`, restyled as the outlined rounded-xl Button that used to live on the workspace bar) opens one Sheet.
  - Guests: sheet shows the Logo, "Explore TutorConnect", and the public `Mobile navigation` links (`siteConfig.nav`) plus Create account / Log in actions.
  - Signed-in users: sheet shows the role workspace label + description (from `config/workspace.ts`), the full role navigation from `components/layout/workspace-nav.tsx` with icons and active states, and the existing Dashboard / Log out footer. Selecting a link calls `onNavigate` to close the Sheet; the route-change effect also closes it; sign-out closes it before clearing the session.
- **Workspace bar removed.** `DashboardLayout` no longer renders the inline mobile workspace card/sheet or owns its open state. It keeps the skip link, `SiteHeader`, the `<main>` container, and the `lg+` sticky sidebar with role card + `DashboardNav`.
- **Shared nav extracted.** `DashboardNav` (with its student/tutor arrays and `AdminNav` delegation) moved to `src/components/layout/workspace-nav.tsx`; `workspaceRoleCopy` moved to `src/config/workspace.ts`. The old `workspaceNav` export was removed from `src/config/site.ts`, and `site.ts` still owns `siteConfig`, `workspaceHomePath`, and `footerNav`.
- **Desktop unchanged:** at `lg` and wider the header shows logo + role search + Dashboard/Log out, the header trigger is hidden (`lg:hidden`), and the workspace sidebar remains visible. At 390 and 768 px the header trigger is visible; at 1024 px it is hidden and the sidebar shows.
- **Behaviour preserved:** guest public navigation/sheet, signed-in role searches, `safeRedirect`, close-on-navigation, focus trap/Escape/trigger-focus return from the Radix Dialog Sheet, and all workspace destinations.

### 7.2 Why these choices over alternatives

| Decision | Alternative considered | Why rejected / chosen |
|---|---|---|
| Header Sheet is adaptive (guest nav vs full workspace nav) | Keep a separate workspace bar and header hamburger | Two triggers for the same job on the same screen, mismatched link sets, more vertical space used, and two state variables to keep in sync. One adaptive sheet matches "navigation belongs to the header". |
| Keep desktop sidebar at `lg+` | Move all workspace navigation into the header on desktop too | The sidebar provides persistent orientation, the role/profile card, and one-click access to 10–13 destinations. On wide screens there is room; hiding it would push navigation behind a click and discard the role context card. On small screens the sidebar is hidden anyway, so consolidating there has no context cost. |
| Extract `DashboardNav` to `workspace-nav.tsx` and copy to `config/workspace.ts` | Duplicate link arrays in `site-header.tsx` or import from `dashboard-layout.tsx` | Header must not import a layout (circular dependency and poor ownership). One shared component/arrays guarantee the sidebar and mobile sheet list identical labels, order, icons, and active states. Copy as a constant module avoids Fast Refresh lint warnings from mixed component/constant exports. |
| Reuse the old workspace-bar Button styling for the header trigger (`variant="outline"`, rounded-xl) | Keep the previous ghost icon button | The user requested the workspace-tab hamburger icon/button in the main tab; the outlined rounded square is the visual cue that matches the old workspace menu control while the icon (`Menu`) and aria-label remain unchanged for accessibility/tests. |
| Remove the `workspaceNav` config export and old workspace-menu state | Leave them for possible reuse | Dead configuration invites future drift (two sources of truth for workspace links). Git history preserves the old code if needed. |
| Keep `bullets`/`description`/`badge` props optional on AuthShell/AuthCard | Fork separate components or delete shared components | Other auth pages (login, verify-email, reset-password) still use bullets/badges. Optional props let approved pages opt out without changing any untouched page. The unused `notice` prop was deleted instead of left dead. |

### 7.3 Test coverage for the new behaviour

`e2e/authenticated.spec.ts` was updated to assert the new contract:

- Signed-in header/footer test: after mobile viewport, opens `Open navigation menu`, sees a dialog titled with the role workspace label (`Student workspace` / `Tutor workspace` / `Administration`), the full workspace link set inside the role-labelled navigation, no marketing link, and navigates via **Overview**.
- "below desktop, the workspace menu opens from the main header" test: verifies the sidebar is visible and `Open navigation menu` is hidden at 1440 px; at 390 px the trigger is visible, `Open workspace menu` does not exist, the sheet heading/description/full links are visible, selecting a target link navigates and closes the sheet; at 768 px the trigger is visible; at 1024 px the trigger is hidden and the sidebar is visible again.
- The public smoke suite continues to test guest header/mobile sheet behavior.

---

## 8. Design system, accessibility, and honesty rules

- **Brand:** deep purple/violet, lavender, electric blue/cyan, white, navy; Plus Jakarta Sans for display headings, Inter for body. CSS variables and Tailwind v4 tokens in `src/index.css`; `cn()` (`clsx` + `tailwind-merge`) resolves conditional classes. See `docs/DESIGN_SYSTEM.md`.
- **Layout:** `Container` caps marketing widths; workspace layout uses a `14rem` sidebar + flexible main column at `lg+`; mobile pages use single-column stacking with overflow checks at 320/390/768/1024/1440 px.
- **Accessibility:** Radix Dialog/Sheet handles focus trapping, Escape, and focus restore; skip link on dashboard layout; labelled inputs and `aria-invalid`/`aria-describedby` error wiring in auth forms; navigation landmarks carry distinct labels (`Primary navigation`, `Mobile navigation`, `Student dashboard`, `Tutor dashboard`, `Administration`); `prefers-reduced-motion` is respected globally and via MotionConfig.
- **Feedback states:** loading (`PageLoader`, skeletons), empty states (honest, no fabricated counts/quotes), errors with retry, form alerts, toasts, pagination. Data pages use shared data-state components so an unconfigured backend, empty result, and error are visually distinct.
- **Honesty rules (from README):** no invented tutors/reviews/ratings/emails/social URLs; no fake-success controls; never weaken RLS or expose private files to make a demo work; update docs when a feature moves.

---

## 9. Environments, configuration, and deployment

### 9.1 Environment variables

Browser-safe (`VITE_`) values are compiled by Vite into the bundle; they are protected by RLS, not secrecy:

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL (must be HTTPS or localhost) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable/anon key; client guard rejects secret/service-role keys |
| `VITE_APP_URL` | Canonical app URL used for metadata/links (`siteConfig.url`) |

Local-only server-side values (never `VITE_`, never committed, git-ignored):

- `.env.admin` — `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_FULL_NAME` used by `npm run admin:create` (`scripts/create-admin.mjs`).
- `.env.test` — confirmed QA student/tutor/admin credentials written by `npm run test:users:create`; consumed by `npm run qa:live` and Playwright authenticated tests.
- `.env.demo` — six demo accounts (students + published verified demo tutors) written by `npm run demo:seed`.

The Edge Function receives its own runtime credentials from Supabase; no service-role key is ever bundled.

### 9.2 Local development

```bash
npm install
cp .env.example .env.local   # fill in dev project URL + publishable key
npm run dev                  # http://localhost:5173
```

Without valid Supabase values the public marketing UI still runs; auth forms disable and data pages show honest unconfigured states.

### 9.3 Cloudflare Workers hosting

- `wrangler.jsonc` defines Worker `tutor-connect-2-0-0` serving `./dist` with `not_found_handling: "single-page-application"` and observability enabled. Deep links like `/student/bookings` fall back to `index.html` so React Router can resolve them.
- Build with the production URL so `siteConfig.url` and auth redirect construction use the hosted origin:

  ```powershell
  $env:VITE_APP_URL="https://tutor-connect-2-0-0.dip-nep123.workers.dev"
  npm run build
  npx wrangler deploy
  ```

  Process environment variables override `.env.local` for that build.
- `public/_headers` is copied to `dist/_headers` by Vite and applied by Cloudflare: CSP (self + Supabase HTTPS/WSS, frame limited to self + Supabase), HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy, plus one-year immutable caching for `/assets/*`.
- Supabase Auth must allow the deployed origin: `site_url` = Worker URL; `additional_redirect_urls` includes `https://tutor-connect-2-0-0.dip-nep123.workers.dev/**` and `http://localhost:5173/**`. `npx supabase config diff` confirmed these on 2026-12-27.
- The public development Worker was redeployed on 2026-12-27 and verified for SPA fallback, security headers, immutable assets, bundled env values, public directory/profile, sign-in, session persistence, `/student` workspace navigation, and logout. Combined with the owner-confirmed signup confirmation and password recovery on 2026-12-27, these flows are working in the development setup. Production Supabase, custom domain, backups, monitoring, and production sign-off remain pending.

**Why Cloudflare Workers rather than alternatives:** the built app is pure static assets; Cloudflare's static-assets Worker gives global CDN delivery, SPA fallback, custom security headers, and deploy-from-CLI with the project's existing account/Worker naming, without running or paying for an origin server. Cloudflare Pages would also work but would introduce a separate project/config model. Server-side rendering was rejected for this phase (client-rendered SPA is simpler and the auth/data layer lives in Supabase); SEO trade-offs are documented.

### 9.4 Supabase operations

- Migrations are applied to `tutorconnect-dev`; the current documented boundary is `20261224000100_review3_followups.sql` (19 migrations total). Check `docs/SUPABASE_SETUP.md` for the exact applied/verified state before pushing new migrations.
- The `admin-create-account` Edge Function is deployed with the project.
- Do not blindly push local `supabase/config.jsonc`: its local defaults (e.g. confirmation settings) could overwrite remote Site URL/redirect/SMTP configuration. Change remote auth settings deliberately through the dashboard/CLI and verify with `npx supabase config diff`.
- Email: Brevo SMTP configured; signup confirmation and password recovery were owner-confirmed working end-to-end on 2026-12-27 (resend flow not separately reported). A domain-authenticated sender is still required before production reliance.

---

## 10. Testing, QA, and verification

| Layer | Tooling | What it covers |
|---|---|---|
| Type safety | `tsc -b` (`npm run typecheck`) | All TS/TSX, strict project references |
| Lint | `oxlint` (`npm run lint`) | React hooks/compiler warnings; pre-existing warnings remain in unrelated files |
| Unit tests | Vitest + jsdom + Testing Library (`npm test`) | 89 tests across 23 files: validation schemas, redirect/callback/verification helpers, Supabase client guards, error mapping, booking slots, directory filters, notifications, actions, auth provider, login, route error, verify-email panel, learning/admin services, etc. |
| Build | `npm run build` | `tsc -b && vite build`; catches bundle/import errors |
| Browser E2E | Playwright (`npm run e2e`) | Public smoke suite (desktop + Pixel 7) and authenticated suite using QA accounts. Covers navigation, mobile focus trap/Escape, overflow at 320–1440, lazy-route error recovery, `/register` fit/centering, role header search, workspace menu/sidebar breakpoints, booking → accept → complete → review journey, admin add-account dialog. |
| Live QA | `npm run qa:live` (`vitest.live.config.ts`) | Real accounts against `tutorconnect-dev`: anonymous denials, role sign-in, verification, directory visibility, messaging/realtime/attachments, booking conflicts, classroom lifecycle, completion, reviews, dashboards, learning storage, admin moderation/suspension |
| Schema lint | `supabase db lint` | SQL lint; last recorded result: no errors, one pre-existing unused-variable warning |
| Screenshots | `npm run screenshots` | Captures QA screenshots against a preview server |

**Full gate:** `npm run check` runs typecheck → lint → unit tests → build. Run `npm run check` and relevant Playwright tests before pushing. For this branch, `npm run check` passed (89 unit tests, 23 files, lint warnings only); the two updated authenticated Playwright navigation tests passed against the local preview build; and the guest navigation/focus-trap smoke checks passed (3 passed, 1 mobile-only skip on desktop project). A full E2E/live QA rerun was not performed for this UI-only change.

**Testing philosophy:** pure logic and edge cases live in fast unit tests; browser interactions, responsive breakpoints, focus behavior, and auth-dependent UI are verified in Playwright against the production build; database policy/RPC behavior is verified in the live suite because mocked Supabase clients cannot prove RLS or transaction correctness.

---

## 11. Decision log: notable choices and rejected alternatives

| Topic | Chosen approach | Rejected alternative and why |
|---|---|---|
| Authorization | RLS at grant/policy level + `SECURITY DEFINER` RPCs for transactions, verified active admin role via DB | Client-side route hiding alone (bypassable), or a custom backend service with its own auth (extra surface/complexity). |
| Roles storage | `user_roles` table read by `AuthProvider`; signup trigger creates profile/role from limited metadata | Storing role only in JWT/user metadata (editable/unsafe) or allowing role selection in client for admin (impossible role escalation risk). |
| Client env handling | `isSupabaseConfigured` gate + reject secret-looking keys/insecure URLs | Trusting any env value and letting forms fail at runtime; or placing service keys in build env (would leak). |
| Session security | PKCE, persisted session, auto-refresh; recovery flag in tab `sessionStorage`; global sign-out after password reset | Implicit flow (less safe for SPAs), or treating recovery as a normal session. |
| Verification refresh | Pending tab polls narrow boolean RPC every 5 s + focus/visibility; signed-in tab calls `getUser()` | Websocket subscription to auth internals (not provided), manual refresh only (bad UX), or disabling email confirmation (weakens security). |
| Signup/email failures | Neutral responses; map errors to guidance to use admin-created accounts; keep confirmation enabled | Disabling confirmation or faking success to make demos pass. |
| State management | TanStack Query for server state; Zustand for tiny UI/compare state; Context for auth | Redux/global store for everything (boilerplate/duplication), or storing server data in client stores (stale cache issues). |
| Styling/components | Tailwind v4 tokens + local shadcn-style Radix wrappers | Third-party UI framework with heavy theme override or CSS-in-JS runtime. |
| Animation | LazyMotion + `domAnimation` strict, reduced-motion config | Full animation bundle or ignoring reduced-motion. |
| Date/time | date-fns + date-fns-tz with explicit IANA zones | Browser-local-only comparisons (wrong availability/slot results across zones) or moment (larger, legacy). |
| Hosting | Cloudflare Worker static assets with SPA fallback + `_headers` CSP/HSTS/immutable caching | SSR/Next.js server (unnecessary runtime/cost), Pages project (extra project split), or loose headers. |
| Mobile workspace navigation (this branch) | Single main-header Sheet whose content adapts by role; removed workspace bar; desktop sidebar kept; shared `workspace-nav.tsx` + `config/workspace.ts` | Two bars/triggers (redundant, divergent labels), or hiding desktop sidebar (loses persistent navigation/context). |
| Auth page copy (this branch) | Removed approved redundant/technical copy; made AuthShell bullets, AuthCard description/badge optional; deleted unused `notice` prop | Keeping marketing bullets/implementation badges (noise, pushes forms down), or rewriting shared components into separate forks (unneeded churn). |

---

## 12. Contributor checklist

1. **New page:** add a lazy import + route in `src/app/router.tsx` inside the correct layout/guard; set metadata via `useDocumentMeta`.
2. **New data operation:** add/extend a service in `src/services/*`, use `getSupabaseClient()`. If it spans tables or enforces invariants, write a migration RPC with RLS/grants and regenerate `src/types/database.types.ts`.
3. **New validation:** add a Zod schema in `src/lib/validation/` and reuse it in the form via `zodResolver`; mirror server constraints in SQL.
4. **UI primitive/layout change:** prefer `src/components/ui/*` primitives and Tailwind tokens; verify keyboard/focus behavior and both 390 px and 1440 px layouts.
5. **Tests:** add unit tests for pure logic/helpers; add Playwright assertions for user-visible navigation/flow changes; if touching DB policies/RPCs, extend live QA and run `npm run qa:live`.
6. **Docs:** update relevant docs (`ARCHITECTURE`, `DATABASE`, `SECURITY`, `DESIGN_SYSTEM`, `DECISIONS_AND_GAPS`, `SUPABASE_SETUP`, this guide) and never claim verification that did not happen.
7. **Secrets:** only `VITE_*` browser-safe values in `.env.local`/build env; local admin scripts stay git-ignored.
8. **Before commit:** run `npm run check`; run relevant Playwright tests; inspect `git status` for unintended files (`.unslop-anything/`, `testreport.md` are intentionally untracked in this workspace).
