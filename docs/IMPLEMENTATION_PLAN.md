# TutorConnect — Implementation Roadmap and Task Checklist

**Source of truth:** `Plan.md` (master specification)  
**Architecture:** `docs/ARCHITECTURE.md`  
**Schema:** `docs/DATABASE.md`  
**Security:** `docs/SECURITY.md`  
**Design:** `docs/DESIGN_SYSTEM.md`  
**Decisions:** `docs/DECISIONS_AND_GAPS.md`  
**Rule:** Do not begin a phase until the previous phase passes its quality gate. Do not claim a feature is complete until it is implemented and tested.

---

## 0. Definition of done (every phase)

- [ ] Feature works against real Supabase data or a documented, honest empty state.
- [ ] No fake authentication, fabricated content, or dead controls.
- [ ] TypeScript passes with no errors (`npm run typecheck`).
- [ ] Lint passes (`npm run lint`).
- [ ] Unit/component tests pass (`npm run test`).
- [ ] Relevant RLS allow/deny tests pass.
- [ ] Build passes (`npm run build`).
- [ ] Loading, empty, error, success, and unauthorized states implemented where relevant.
- [ ] Keyboard and reduced-motion checks pass.
- [ ] Responsive at 320, 390, 768, 1024, and 1440 px.
- [ ] No secrets in the client bundle or git.
- [ ] Docs, migration notes, and this checklist updated.

---

## Phase 0 — Architecture and preparation (complete)

- [x] Read the full master specification.
- [x] Inspect Node/npm/Git environment.
- [x] Verify current package versions.
- [x] Verify Supabase free-tier limits.
- [x] Verify Cloudflare Pages free-tier limits.
- [x] Write technical architecture.
- [x] Design the database schema and ER diagram.
- [x] Write the Supabase security/RLS plan.
- [x] Write the dependency policy.
- [x] Write the paid-service and free-alternative analysis.
- [x] Record conflicts and missing requirements.
- [x] Define the design system.
- [x] Define the phase roadmap and quality gates.

**Blocked items carried forward:** Supabase URL/keys, first admin identity, final SMTP provider, final video-provider decision, custom domain/contact details, design reference assets.

---

## Phase 1 — Foundation and design

**Deliverable:** a complete responsive visual foundation.  
**Status:** Implemented and verified in this build.

### 1.1 Project initialization

- [x] Create Vite + React + TypeScript project in `E:\TutorConnect`.
- [x] Configure path aliases (`@/`).
- [x] Add Tailwind CSS v4 with `@tailwindcss/vite`.
- [x] Configure shadcn/ui conventions (`components.json`, `src/lib/utils.ts`).
- [x] Install Radix primitives used by Phase 1 components.
- [x] Install Motion and configure `LazyMotion` / `MotionConfig`.
- [x] Install and configure TanStack Query.
- [x] Install and configure Zustand.
- [x] Install React Hook Form, Zod, and resolvers for Phase 2.
- [x] Install Supabase JS client and a guarded client factory.
- [x] Install Lucide React, Sonner, class-variance-authority, clsx, tailwind-merge.
- [x] Add self-hosted Inter and Plus Jakarta Sans.
- [x] Add `.env.example` with placeholders only.
- [x] Add Cloudflare `_redirects` and `_headers`.
- [x] Add Vitest, Testing Library, jsdom, and Playwright.

### 1.2 Design system

- [x] Define brand palette, semantic tokens, gradients, and shadows.
- [x] Define display/body type scales.
- [x] Define radii, spacing, container widths, and responsive rules.
- [x] Implement Button, Badge, Card, Input, Sheet, Tabs, Accordion, Separator, Skeleton.
- [x] Implement brand logo and favicon.
- [x] Implement motion helpers with reduced-motion support.
- [x] Document the system in `docs/DESIGN_SYSTEM.md`.
- [x] Add an internal `/design-system` page for visual QA.

### 1.3 Routing and layouts

- [x] Configure React Router.
- [x] Add marketing layout with skip link, sticky header, footer, and page transitions.
- [x] Add the shared auth layout used by the Phase 2 account flows.
- [x] Add 404 page.
- [x] Add a branded route error boundary with reload and home recovery actions.
- [x] Lazy-load secondary routes with an announced page fallback.
- [x] Add path scroll restoration, cross-route hash navigation, and document metadata.

### 1.4 Responsive navigation

- [x] Logo, Home, Find Tutors, How It Works, Become a Tutor, About.
- [x] Login and Sign Up actions.
- [x] Active-route styling.
- [x] Mobile sheet navigation with a tested focus trap, Escape handling, and focus return to the trigger.
- [x] Close mobile navigation on route change.
- [x] Keyboard and screen-reader labels.

### 1.5 Landing page

- [x] Hero with "LEARN WITHOUT LIMITS.", supporting copy, and both CTAs.
- [x] Animated hero composition with floating educational objects.
- [x] Online vs. personal learning section with interactive cards.
- [x] How It Works with student/tutor tabs.
- [x] Featured tutors — honest verification-first empty state (no fabricated profiles).
- [x] Benefits grid with all six required benefits.
- [x] Become a tutor section.
- [x] Testimonials — honest empty state (no fabricated reviews).
- [x] Footer with about, contact, find tutors, become a tutor, terms, privacy, and honest social-channel placeholder.

### 1.6 Public foundation pages

- [x] `/find-tutors` — marketplace preview and planned capabilities, clearly phase-labelled; teaching-mode intent from the landing page is shown without pretending results were filtered.
- [x] `/how-it-works` — full student/tutor journeys, booking lifecycle, FAQ.
- [x] `/become-a-tutor` — value proposition, joining steps, requirements, FAQ.
- [x] `/about` — mission, principles, trust, online/in-person model.
- [x] `/contact` — honest support-channel status (no fake email).
- [x] `/terms` and `/privacy` — clearly marked draft policies.
- [x] `/login`, `/register`, role-specific registration previews, recovery, verification — Phase 2 notices without fake forms.
- [x] `/design-system` internal page.
- [x] 404 page.

### 1.7 Quality gate

- [x] `npm run typecheck` passes.
- [x] `npm run lint` passes.
- [x] `npm run test` passes.
- [x] `npm run build` passes.
- [x] Playwright smoke tests pass at desktop and mobile, including route rendering, primary navigation, 404, disabled auth and contact previews, honest empty states, active teaching-mode intent, hash navigation, mobile focus trap/Escape, and horizontal-overflow checks at 320, 390, 768, 1024, and 1440 px.
- [x] Loading and route-error states have component tests; a Playwright test aborts a lazy chunk and verifies the branded recovery page and actions.
- [x] Screenshots reviewed for layout, contrast, and overflow at desktop and mobile.
- [x] No page errors or console errors on the main routes.
- [x] No secrets in the bundle.
- [x] README updated.

The Phase 1 gate passed before Phase 2 began. Authentication still requires a live Supabase project, SMTP, and credentials.

---

## Phase 2 — Authentication

**Depends on:** Phase 1; Supabase project; auth env keys; first-admin identity.  
**Deliverable:** a functional multi-role authentication system.  
**Status:** Application code, migration, and local tests are implemented. **Live verification is blocked** because this workspace has no Supabase project URL, publishable/secret key, SMTP configuration, or first-admin identity. Phase 2 is not claimed complete.

Local verification at this checkpoint: `npm run check` passes (40 unit tests plus typecheck, lint, and build), and `npm run e2e` passes 57 tests with 3 intentional skips. Auth pages were captured and reviewed at mobile, tablet, laptop, and desktop widths. These checks do not exercise Supabase.

The setup runbook is [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md).

### 2.1 Supabase and schema

- [ ] Create the `tutorconnect-dev` Supabase project.
- [ ] Store the URL and publishable key in `.env.local`; never commit.
- [ ] Add `SUPABASE_SECRET_KEY` to a local, git-ignored `.env.admin`.
- [x] Make the Supabase CLI available via `npx supabase` (3.6.0 verified).
- [x] Write the first migration: `supabase/migrations/20261213000100_phase2_auth.sql`.
- [ ] Link the project and apply the migration.
- [x] Define enums, `profiles`, `user_roles`, `profile_contacts`.
- [x] Add the `handle_new_user` trigger for profile/role/contact/student/tutor draft rows.
- [x] Add `private.is_admin`, `is_active`, `is_student`, `is_tutor`, `is_email_verified`.
- [x] Add `protect_profile_fields`, `protect_tutor_fields`, and `set_updated_at` triggers.
- [x] Enable RLS and define least-privilege grants/policies in the migration.
- [ ] Generate `src/types/database.types.ts` (blocked until the project is linked).
- [x] Seed education levels, subject categories, subjects, and platform settings safely.

### 2.2 Auth flows

- [ ] Configure email provider, confirmation, Site URL, redirect allowlist, JWT expiry, password policy, rate limits.
- [ ] Configure free SMTP (Resend/Brevo) and branded templates.
- [x] Student registration form (RHF + Zod) with full name, email, password, optional phone, education level.
- [x] Tutor registration form with full name, email, password, phone, profile summary, live seeded subjects.
- [x] Login, logout, session persistence, and token refresh code.
- [x] Email verification screen and resend action with a cooldown.
- [x] Forgot-password and recovery-session password reset.
- [x] Auth provider using `getSession` + `onAuthStateChange`, with PKCE.
- [x] Role read from `user_roles`, never from user metadata.
- [x] Protected and guest-only route guards, with safe redirect-after-login.
- [x] Honest unconfigured, loading, error, unverified, suspended, and missing-profile states.
- [x] Account shell at `/account` showing only real profile/role data.
- [x] First-admin bootstrap script (`scripts/create-admin.mjs`) using the secret key locally.
- [ ] Apply the migration and run the admin bootstrap against a live project.
- [ ] Onboarding completion checks (deferred to Phase 3, when onboarding exists).

### 2.3 Quality gate

- [ ] Registration → verification → login → logout works against a live project.
- [ ] A user cannot self-assign admin in a live RLS test.
- [ ] Unverified users cannot access protected actions in a live check.
- [ ] Password reset works, expires, and revokes sessions.
- [ ] RLS tests: anon, student, tutor, admin, owner, non-owner.
- [x] Unit tests cover auth validation, safe redirects, error mapping, and the unconfigured form state.
- [x] Playwright covers the signed-out account guard and the honest auth configuration state.
- [x] Every Phase 2 auth route is checked for horizontal overflow at 320, 768, and 1024 px.
- [x] Auth screenshots reviewed at 320–1440 px; no clipped controls or overflow found.
- [ ] Live Playwright auth journey passes with real test accounts.
- [x] Typecheck, lint, unit tests, and production build pass locally.
- [x] Built bundle contains no Supabase secret value. The client guard's literal `sb_secret_` and `service_role` rejection checks are expected and are not credentials.
- [x] No secrets committed; `.env.local`, `.env.admin`, and `.env.admin.*` are git-ignored.

### 2.4 Known gaps at this checkpoint

- No live Supabase project or credentials; auth and RLS are unverified.
- No SMTP provider configured; verification and recovery email delivery is unverified.
- No public tutor profile reads yet; RLS intentionally keeps profiles private to the owner and admin until Phase 3.
- No generated database types; hand-written auth types mirror the migration.
- No account settings/profile editing yet; that belongs to Phase 5.
- Onboarding, verification, search, booking, messaging, and dashboards remain later phases.

---

## Phase 3 — Tutor marketplace

**Depends on:** Phase 2.  
**Deliverable:** a functional tutor marketplace.

### 3.1 Tutor profile and services

- [ ] Tutor onboarding shell and profile completion meter.
- [ ] Profile photo upload to `avatars` with compression and 2 MB limit.
- [ ] Headline, bio, methodology, experience years, intro video URL.
- [ ] Qualifications CRUD.
- [ ] Certificate upload to private `certificates` bucket (10 MB, PDF/JPEG/PNG).
- [ ] Subject selection and education-level mapping.
- [ ] Teaching modes: online, in-person, or both.
- [ ] Independent online/in-person rates and durations.
- [ ] In-person arrangements: travel, student visits, external location.
- [ ] Service areas, travel fee, max travel distance.
- [ ] Publish flow gated by verification.

### 3.2 Discovery

- [ ] `search_tutors` RPC with pagination and total count.
- [ ] Search by tutor name and subject using `pg_trgm`.
- [ ] Filters: subject, level, mode, price, experience, rating, city/area, availability.
- [ ] Mode-specific price semantics and "from" labelling.
- [ ] Sort: rating, price, experience, newest.
- [ ] URL-synced filters and pagination.
- [ ] Infinite query and skeleton cards.
- [ ] Empty state with useful reset action.
- [ ] Tutor cards with photo, name, subjects, rating, experience, modes, rates, view profile.
- [ ] Public tutor profile with qualifications, modes, areas, availability, reviews.
- [ ] Private data never exposed.
- [ ] Favourites (student).
- [ ] Optional compare tray (up to 3).

### 3.3 Quality gate

- [ ] Only verified + published + complete + active tutors appear.
- [ ] A tutor cannot edit another tutor's profile.
- [ ] Certificate files are not publicly readable.
- [ ] Search performance acceptable with seed data.
- [ ] RLS tests for catalog and tutor tables.
- [ ] Responsive directory at 320–1440 px.

---

## Phase 4 — Booking system

**Depends on:** Phase 3.  
**Deliverable:** complete booking functionality for online and in-person classes.

- [ ] Recurring availability CRUD per mode and tutor timezone.
- [ ] Blocked periods (`tutor_unavailability`).
- [ ] Calendar/slot picker with timezone conversion.
- [ ] Booking request form: mode, subject, level, date, time, duration, location arrangement, notes.
- [ ] `create_booking` RPC with server-side price and validation.
- [ ] GiST exclusion constraints for tutor and student.
- [ ] Tutor accept/reject.
- [ ] Student/tutor cancellation with reason.
- [ ] Reschedule request/response flow.
- [ ] Tutor completion.
- [ ] Pending-request expiry job (48 h configurable).
- [ ] Booking events history.
- [ ] In-app notifications for every transition.
- [ ] Student booking history.
- [ ] Tutor booking management.
- [ ] 24-hour reminders.
- [ ] Empty/loading/error states.

### 4.1 Quality gate

- [ ] Concurrent double-booking is prevented by the database.
- [ ] A client cannot submit a price.
- [ ] Invalid transitions fail without partial writes.
- [ ] Timezone/DST tests pass.
- [ ] RLS: non-participants cannot read bookings.
- [ ] Playwright booking journey passes with two accounts.

---

## Phase 5 — Dashboards

**Depends on:** Phase 4.  
**Deliverable:** functional user dashboards.

- [ ] Student dashboard: next session, upcoming bookings, unread messages, recommended actions, progress summary.
- [ ] Tutor dashboard: requests, today's sessions, earnings summary (informational only), reviews, profile status.
- [ ] Booking management tables/cards with filters.
- [ ] Profile management for both roles.
- [ ] Availability management.
- [ ] Notification centre and bell badge.
- [ ] Account settings and password change.
- [ ] Mobile dashboard navigation.
- [ ] Skeleton, empty, error, and unauthorized states.
- [ ] Responsive tables/cards.

### 5.1 Quality gate

- [ ] Dashboard data is scoped to the signed-in user.
- [ ] No N+1 queries; aggregate RPCs/views used.
- [ ] Every dashboard route has a loading state.
- [ ] Mobile navigation is keyboard accessible.
- [ ] Playwright dashboard smoke tests pass.

---

## Phase 6 — Communication

**Depends on:** Phase 5.  
**Deliverable:** student–tutor communication.

- [ ] `get_or_create_conversation` RPC.
- [ ] Conversation list with last message and unread count.
- [ ] Real-time message inserts.
- [ ] Message composer with text and attachment.
- [ ] Attachment upload to private `message-attachments` (10 MB).
- [ ] Signed URL display.
- [ ] Read receipts / mark conversation read.
- [ ] Unread notification badge.
- [ ] Realtime cleanup on unmount; Strict Mode safe.
- [ ] Fallback refetch on reconnect/focus.
- [ ] Report/block path.
- [ ] Pagination for message history.

### 6.1 Quality gate

- [ ] Non-participants cannot read or write messages.
- [ ] Recipients cannot edit message content (only read state).
- [ ] Realtime delivery tested with two browsers.
- [ ] Reconnect fallback works.
- [ ] File limits and MIME allowlists enforced.
- [ ] No duplicate channels under Strict Mode.

---

## Phase 7 — Learning management

**Depends on:** Phase 6.  
**Deliverable:** learning-management functionality.

- [ ] Material upload (25 MB) with visibility rules.
- [ ] Student material access and signed URLs.
- [ ] Assignment create/publish/close.
- [ ] Student submission (20 MB).
- [ ] Tutor grading and feedback.
- [ ] Progress records with topics, strengths, improvements, homework, assessment JSON.
- [ ] Student progress timeline.
- [ ] Review submission only for completed bookings.
- [ ] One review per booking.
- [ ] Tutor rating aggregation and review count.
- [ ] Public review display with moderation.
- [ ] Admin hide/restore hooks (UI in Phase 9).
- [ ] Feature legitimate reviews only when real data exists.

### 7.1 Quality gate

- [ ] Students cannot read other students' materials or progress.
- [ ] A review requires a completed booking and unique constraint.
- [ ] Aggregate rating recalculates after moderation.
- [ ] File-type/size tests pass.
- [ ] Empty states do not fabricate reviews.

---

## Phase 8 — Online classroom (conditional)

**Depends on:** Phase 7; provider decision; free-tier confirmation.  
**Deliverable:** online tutoring classroom.  
**Gate:** do not start until the product owner confirms whether embedded video is required. External meeting links are the approved fallback.

- [ ] Evaluate Jitsi, LiveKit, Daily, and external-link options against free-tier limits.
- [ ] Record the decision in `SERVICE_LIMITS.md`.
- [ ] Define `classrooms.provider` behavior.
- [ ] Create meeting via Edge Function (secret key server-side).
- [ ] Participant-only room access.
- [ ] Session start/end lifecycle.
- [ ] Audio/video device test.
- [ ] Screen sharing and chat (if provider supports).
- [ ] Waiting room/permissions (if supported).
- [ ] Recording policy (only with consent and a free storage path).
- [ ] Fallback to external meeting link.
- [ ] Browser/device test matrix.

### 8.1 Quality gate

- [ ] A non-participant cannot join.
- [ ] Meeting secrets are never in the client bundle.
- [ ] Audio/video tested on desktop and mobile.
- [ ] Provider failure has a fallback.
- [ ] No paid plan is required without approval.

---

## Phase 9 — Administration and deployment

**Depends on:** Phases 1–8 (or 1–7 plus approved Phase 8 scope).  
**Deliverable:** a complete deployable TutorConnect application.

### 9.1 Admin dashboard

- [ ] Admin route guard + `private.is_admin()` RLS.
- [ ] Dashboard statistics via admin-only RPC.
- [ ] Tutor verification queue with certificate access and audit.
- [ ] User management: search, suspend/reactivate, soft delete.
- [ ] Subject/category/level CRUD.
- [ ] Booking monitoring.
- [ ] Review moderation.
- [ ] Report management with status lifecycle.
- [ ] Platform settings.
- [ ] `admin_actions` audit trail.
- [ ] Self-lockout prevention.

### 9.2 Security and performance

- [ ] Full RLS test matrix.
- [ ] Storage policy tests.
- [ ] CSP/security headers verified.
- [ ] Auth rate limits and password policy.
- [ ] No secrets in bundle/git/history.
- [ ] Query/index review with realistic data.
- [ ] Bundle analysis and route splitting.
- [ ] Image/media discipline.
- [ ] Scheduled `pg_dump` backup and restore test.
- [ ] Error monitoring (free tier) if approved.
- [ ] Uptime/health check for paused free projects.

### 9.3 Responsive and accessibility QA

- [ ] Desktop/laptop/tablet/mobile visual QA.
- [ ] Keyboard-only navigation.
- [ ] Screen-reader spot checks.
- [ ] Reduced-motion checks.
- [ ] Contrast audit.
- [ ] 200% zoom.
- [ ] No horizontal overflow.

### 9.4 Deployment and documentation

- [ ] GitHub repository and branch protection.
- [ ] Cloudflare Pages project, build command, output directory.
- [ ] Production preview environment variables.
- [ ] Supabase production project and migrations.
- [ ] Auth Site URL and redirect allowlist.
- [ ] Custom domain or documented `pages.dev` URL.
- [ ] README setup/migrations/deployment/backup runbook.
- [ ] Final architecture/security/decision docs updated.
- [ ] Release checklist and rollback steps.

### 9.5 Quality gate

- [ ] All earlier gates pass.
- [ ] End-to-end journey passes on production.
- [ ] No open critical security findings.
- [ ] Backups tested.
- [ ] Monitoring and incident contacts documented.
- [ ] Product owner sign-off.

---

## Requirement traceability

| `Plan.md` section | Covered by |
|---|---|
| 1. Project overview | Phases 1–9 |
| 2. Project objectives | Phases 3, 4, 6, 7 |
| 3. Technology stack and hosting | Phase 1, Phase 9 |
| 4. Design direction | Phase 1, `DESIGN_SYSTEM.md` |
| 5. Roles and permissions | Phase 2, Phase 9, `SECURITY.md` |
| 6. Landing page | Phase 1 |
| 7. Authentication and registration | Phase 2 |
| 8. Tutor profile management | Phase 3 |
| 9. Online and in-person teaching | Phase 3, Phase 4 |
| 10. Search and discovery | Phase 3 |
| 11. Booking system | Phase 4 |
| 12. Student dashboard | Phase 5 |
| 13. Tutor dashboard | Phase 5 |
| 14. Messaging | Phase 6 |
| 15. Online classroom | Phase 8 (conditional), external links in Phase 4 |
| 16. Learning materials and progress | Phase 7 |
| 17. Reviews and ratings | Phase 7 |
| 18. Notifications | Phases 4–6 |
| 19. Database requirements | Phase 2 onward, `DATABASE.md` |
| 20. Security and validation | Every phase, `SECURITY.md` |
| 21. Administration | Phase 9 |
| 22. Responsive design | Every phase, Phase 1 baseline |
| 23. Project organization | Phase 1 |
| 24. Development phases | This document |
| 25. Development rules | Definition of done |
| 26. Expected final product | Phases 1–9 |

---

## Paid-service gates

No paid service may be introduced without approval. Before crossing a free-tier limit:

1. Measure usage.
2. Document the limit and the user impact.
3. Evaluate the free alternatives in `SERVICE_LIMITS.md`.
4. Choose a free path or request explicit approval.
5. Record the decision in the cost decision log.

Known gates: Supabase 500 MB DB / 1 GB storage / 5 GB egress / 200 realtime connections / no backups; Cloudflare 500 builds/month; custom domain cost; transactional email volume; video provider minutes; maps/geocoding.

---

## Current status

| Phase | Status |
|---|---|
| 0 — Architecture | Complete |
| 1 — Foundation and design | Complete (verified in this build) |
| 2 — Authentication | In progress — code and migration implemented; live verification blocked on Supabase credentials, SMTP, and first-admin identity |
| 3–9 | Not started; docs and schema proposed |
