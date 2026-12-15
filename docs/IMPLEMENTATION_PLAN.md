# TutorConnect — Implementation Roadmap and Task Checklist

**Source of truth:** `Plan.md` (master specification)  
**Architecture:** `docs/ARCHITECTURE.md`  
**Schema:** `docs/DATABASE.md`  
**Security:** `docs/SECURITY.md`  
**Design:** `docs/DESIGN_SYSTEM.md`  
**Decisions:** `docs/DECISIONS_AND_GAPS.md`  
**Rule:** Do not begin a phase until the previous phase passes its quality gate. Do not claim a feature is complete until it is implemented and tested.

**Current build status (2026-12-14):** Phases 1–9 application code, services, migrations, and tests are implemented. The `tutorconnect-dev` Supabase project is linked and all ten migrations are applied; the public schema linter is clean and the public Playwright suite passes against the configured build (59 passed, 3 intentional mobile-only skips). Anonymous catalogue/search reads and private-table denials are live-verified. The first administrator, authenticated RLS/storage/realtime/booking/classroom checks, custom SMTP, backups, monitoring, and hosting remain pending. Do not read a checked implementation item as a claim of live verification beyond the checks recorded in [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md).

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
**Status:** Application code, migration, and local tests are implemented. The development project is linked and all migrations are applied. Public/auth-health checks pass; live signup/login/recovery journeys, authenticated RLS, custom SMTP, the Site URL/redirect allowlist, and the first administrator remain pending. Phase 2 is not claimed complete.

Recorded verification at this checkpoint: `npm run check` passes (54 unit tests plus typecheck, lint, and build) and `npm run e2e` passes 59 tests with 3 intentional skips against the configured build. Auth screenshots were reviewed at mobile, tablet, laptop, and desktop widths. Live database checks are recorded in [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md); they cover the public catalogue/search and anonymous private-table denials, not authenticated sessions.

The setup runbook is [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md).

### 2.1 Supabase and schema

- [x] Create the `tutorconnect-dev` Supabase project.
- [x] Store the URL and publishable key in `.env.local`; never commit.
- [ ] Add `SUPABASE_SECRET_KEY` to a local, git-ignored `.env.admin`.
- [x] Make the Supabase CLI available via `npx supabase` (3.6.0 verified).
- [x] Write the first migration: `supabase/migrations/20261213000100_phase2_auth.sql`.
- [x] Link the project and apply the migration set.
- [x] Define enums, `profiles`, `user_roles`, `profile_contacts`.
- [x] Add the `handle_new_user` trigger for profile/role/contact/student/tutor draft rows.
- [x] Add `private.is_admin`, `is_active`, `is_student`, `is_tutor`, `is_email_verified`.
- [x] Add `protect_profile_fields`, `protect_tutor_fields`, and `set_updated_at` triggers.
- [x] Enable RLS and define least-privilege grants/policies in the migration.
- [x] Generate `src/types/database.types.ts` from the linked project.
- [x] Seed education levels, subject categories, subjects, and platform settings safely.

### 2.2 Auth flows

- [x] Email provider and confirmation enabled; anonymous sign-ins disabled (verified via `/auth/v1/settings`).
- [ ] Configure and verify Site URL, redirect allowlist, JWT expiry, password policy, and rate limits.
- [ ] Configure free SMTP (Resend/Brevo) and branded templates; delivery is unverified.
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
- [x] Apply the full migration set to the linked development project.
- [ ] Run the admin bootstrap and verify the admin role against the live project.
- [ ] Onboarding completion checks against real accounts (Phase 3 pages are implemented locally).

### 2.3 Quality gate

- [ ] Registration → verification → login → logout works against a live project.
- [ ] A user cannot self-assign admin in a live RLS test.
- [ ] Unverified users cannot access protected actions in a live check.
- [ ] Password reset works, expires, and revokes sessions.
- [ ] RLS tests: anon, student, tutor, admin, owner, non-owner.
- [x] Anonymous catalogue/search reads and private-table grant denials verified via REST on the development project.
- [x] Unit tests cover auth validation, safe redirects, error mapping, and the unconfigured form state.
- [x] Playwright covers the signed-out account guard and the honest auth configuration state.
- [x] Every Phase 2 auth route is checked for horizontal overflow at 320, 768, and 1024 px.
- [x] Auth screenshots reviewed at 320–1440 px; no clipped controls or overflow found.
- [ ] Live Playwright auth journey passes with real test accounts.
- [x] Typecheck, lint, unit tests, and production build pass locally.
- [x] Built bundle contains no Supabase secret value. The client guard's literal `sb_secret_` and `service_role` rejection checks are expected and are not credentials.
- [x] No secrets committed; `.env.local`, `.env.admin`, and `.env.admin.*` are git-ignored.

### 2.4 Known gaps at this checkpoint

- Authenticated RLS and the full auth journey are unverified; only public and anonymous REST checks have run.
- The first administrator is not created and `.env.admin` has not been supplied.
- Custom SMTP, Site URL/redirect allowlist, password policy, JWT expiry, and rate limits are not verified.
- The default Supabase email sender is rate-limited and unsuitable for production.
- Storage policies, realtime, booking conflicts, classroom access, and admin RPCs remain for their phase gates.
- Hosting, backups, monitoring, and production sign-off are deferred.

---

## Phase 3 — Tutor marketplace

**Depends on:** Phase 2.  
**Deliverable:** a functional tutor marketplace.

### 3.1 Tutor profile and services

**Status:** Implemented. The Phase 3 migration is applied to the development project; the public catalogue and `search_tutors` RPC are live-verified with an empty directory (no real tutors yet). The full tutor workspace, public profile, filters, and favourites are wired to the real services. Authenticated RLS, certificate storage, and a real published-tutor journey remain pending.

- [x] Tutor onboarding shell and profile completion meter.
- [x] Profile photo upload to `avatars` with browser compression and the 2 MB limit.
- [x] Headline, bio, methodology, experience years, intro video URL.
- [x] Qualifications CRUD.
- [x] Certificate upload to private `certificates` bucket (10 MB, PDF/JPEG/PNG).
- [x] Subject selection and education-level mapping.
- [x] Teaching modes: online, in-person, or both.
- [x] Independent online/in-person rates and durations.
- [x] In-person arrangements: travel, student visits, external location.
- [x] Service areas, travel fee, max travel distance.
- [x] Publish flow gated by verification and profile completion.
- [x] Automatic unpublish when completion falls below 80% (`20261214000900_publish_completion_guard.sql`).

### 3.2 Discovery

- [x] `search_tutors` RPC with pagination and total count.
- [x] Search by tutor name, subject, and focus using `pg_trgm`.
- [x] Filters: subject, level, mode, price, experience, rating, city/area, availability.
- [x] Mode-specific price semantics and "from" labelling.
- [x] Sort: rating, price, experience, newest.
- [x] URL-synced filters and page-based pagination.
- [x] Skeleton cards, error panel, and an empty state with a reset action.
- [x] Tutor cards with photo, name, subjects, rating, experience, modes, rates, and view profile.
- [x] Public tutor profile with qualifications, verified certificates, modes, areas, availability, and reviews.
- [x] Private contact details and private files never returned by directory/profile RPCs.
- [x] Favourites (student) persisted per account.
- [x] Compare tray for up to 4 tutors, persisted in localStorage.

### 3.3 Quality gate

- [ ] Live: only verified + published + complete + active tutors appear.
- [ ] Live: a tutor cannot edit another tutor's profile.
- [ ] Live: certificate files are not publicly readable.
- [ ] Live: search performance acceptable with representative seed data.
- [ ] Live: RLS tests for catalog and tutor tables.
- [x] Responsive directory and public profile implemented for 320–1440 px.
- [ ] Responsive directory and public profile visually reviewed after final docs pass.
- [ ] Live Playwright marketplace journey with real tutor data.

---

## Phase 4 — Booking system

**Depends on:** Phase 3.  
**Deliverable:** complete booking functionality for online and in-person classes.

### 4.1 Booking workflow

**Status:** Implemented. The Phase 4 migration is applied to the development project, and availability, slot building, booking creation, transitions, rescheduling, completion, history, and reminders are represented in code and SQL. Live conflict, timezone/DST, reminder-dedupe, and authenticated RLS checks remain pending.

- [x] Recurring availability CRUD per mode and tutor timezone.
- [x] Blocked periods (`tutor_unavailability`).
- [x] Calendar/slot picker with timezone conversion and contradiction checks between public bookings and blocked time.
- [x] Booking request form: mode, subject, level, date, time, duration, location arrangement, notes.
- [x] `create_booking` RPC with server-side price and validation.
- [x] GiST exclusion constraints for tutor and student.
- [x] Tutor accept/reject.
- [x] Student/tutor cancellation with reason.
- [x] Reschedule request/response flow.
- [x] Tutor completion and student review eligibility.
- [x] Pending-request expiry function (48 h configurable).
- [x] Booking events history.
- [x] In-app notifications for every transition.
- [x] Student booking history and tutor booking management, including filters.
- [x] 24-hour reminders generated on demand for the signed-in participant (deduped; pg_cron optional).
- [x] Empty/loading/error/success states.
- [ ] Live: concurrent double-booking is prevented by the database.
- [ ] Live: a client cannot submit a price.
- [ ] Live: invalid transitions fail without partial writes.
- [ ] Live: timezone/DST tests pass against real sessions.
- [ ] Live: RLS non-participants cannot read bookings.
- [ ] Live: Playwright booking journey with two accounts.

---

## Phase 5 — Dashboards

**Depends on:** Phase 4.  
**Deliverable:** functional user dashboards.  
**Status:** Student and tutor workspaces are implemented with role-aware desktop and mobile navigation, aggregate dashboard RPCs, settings, availability, students, reviews, and informational payout guidance. The Phase 5 migration is applied to the development project; live aggregate scoping and authenticated RLS checks are pending.

- [x] Student dashboard: next session, upcoming bookings, unread messages, saved tutors, pending requests, progress shortcut.
- [x] Tutor dashboard: requests, today's sessions, earnings summary (informational only), reviews, profile status.
- [x] Booking management cards with filters.
- [x] Profile management for both roles.
- [x] Availability management with recurring slots, date ranges, and blocked periods.
- [x] Notification centre; header badges read live unread counts.
- [x] Account settings and password change.
- [x] Mobile dashboard navigation and accessible desktop side navigation.
- [x] Skeleton, empty, error, unauthorized, and unconfigured states.
- [x] Responsive cards and tables.
- [ ] Live: dashboard data is scoped to the signed-in user.
- [ ] Live: aggregate RPCs and query plans checked with realistic data.
- [ ] Live: Playwright dashboard smoke test with real student and tutor accounts.

---

## Phase 6 — Communication

**Depends on:** Phase 5.  
**Deliverable:** student–tutor communication.  
**Status:** Implemented. The Phase 6 migration is applied and one-to-one conversations, realtime inserts, read receipts, unread counts, text, attachments, and reporting are wired to protected RPCs and storage policies. Live two-browser realtime, private file access, and authenticated RLS remain pending.

- [x] `get_or_create_conversation` RPC, including booking-linked conversations.
- [x] Conversation list with last message and unread count.
- [x] Real-time message inserts and conversation refresh.
- [x] Message composer with text and attachment.
- [x] Attachment upload to private `message-attachments` (10 MB, MIME allowlist).
- [x] Short-lived signed URL display.
- [x] Read receipts / mark conversation read.
- [x] Unread notification badge.
- [x] Realtime cleanup on unmount; Strict Mode safe.
- [x] Fallback refetch on reconnect/focus where applicable.
- [x] Report path for profiles, reviews, and messages; administrators receive a notification.
- [x] Pagination/bounded message history.
- [ ] Blocking a user is not implemented; reports are the current safety path.
- [ ] Live: non-participants cannot read or write messages.
- [ ] Live: recipients cannot edit message content (only read state).
- [ ] Live: realtime delivery tested with two browsers.
- [ ] Live: reconnect fallback tested.
- [ ] Live: file limits and MIME allowlists enforced.
- [ ] Live: no duplicate channels under Strict Mode.

---

## Phase 7 — Learning management

**Depends on:** Phase 6.  
**Deliverable:** learning-management functionality.  
**Status:** Implemented. The Phase 7 migration is applied and materials, assignments, submissions, grading, progress records, reviews, and rating aggregation are wired to private storage and SQL. Live file, review, and authenticated RLS checks remain pending.

- [x] Material upload (25 MB) with visibility rules.
- [x] Student material access and signed URLs.
- [x] Assignment create/publish/close.
- [x] Student submission (20 MB) with text and optional file.
- [x] Tutor grading and feedback; students cannot alter grades.
- [x] Progress records with topics, strengths, improvements, homework, assessment JSON, and comments.
- [x] Student progress timeline.
- [x] Review submission only for completed bookings.
- [x] One review per booking via database unique constraint.
- [x] Tutor rating aggregation and review count triggers.
- [x] Public review display with moderation.
- [x] Admin hide/restore hooks; UI in Phase 9.
- [x] Featured reviews only when real moderated data exists.
- [ ] Live: students cannot read other students' materials or progress.
- [ ] Live: a review requires a completed booking and the unique constraint holds.
- [ ] Live: aggregate rating recalculates after moderation.
- [ ] Live: file-type/size checks against storage policies.
- [ ] Live: empty states remain free of fabricated reviews.
- [ ] Live: submission file access tested for student, tutor, and admin.

---

## Phase 8 — Online classroom (conditional)

**Depends on:** Phase 7; provider decision; free-tier confirmation.  
**Deliverable:** online tutoring classroom.  
**Gate:** embedded video remains conditional. External `https://` meeting links are the production-safe default, with Jitsi as a clearly labelled free fallback. No embedded video, recording, or device test is claimed.  
**Status:** Implemented and migrated to the development project. Participant-only access, link management, Jitsi room creation, and session start/end are in code and SQL. Live participant checks and provider fallback testing remain pending.

- [x] Evaluate Jitsi and external-link options; record the decision in `SERVICE_LIMITS.md` and `DECISIONS_AND_GAPS.md`.
- [x] Define `classrooms.provider` behaviour for external and Jitsi rooms.
- [x] Participant-only room access enforced by RPCs.
- [x] Session start/end lifecycle with database timestamps and participant checks.
- [x] Meeting access permissions and per-booking classroom links.
- [x] External meeting link validation (`https://` only) and new-tab opening.
- [x] Jitsi room creation as a labelled free fallback.
- [x] Participant list and session status.
- [ ] Embedded audio/video, microphone/camera controls, and screen sharing are not implemented.
- [ ] Live: a non-participant cannot join.
- [ ] Live: meeting secrets are never in the client bundle.
- [ ] Live: audio/video tested on desktop and mobile.
- [ ] Live: provider failure has a tested fallback.
- [ ] No paid plan is required without approval.

---

## Phase 9 — Administration and deployment

**Depends on:** Phases 1–8 (or 1–7 plus approved Phase 8 scope).  
**Deliverable:** a complete deployable TutorConnect application.  
**Status:** Administration, moderation, reports, settings, statistics, audit, and security checklist are implemented. The Phase 9 migration is applied, the schema linter is clean, and anonymous private-table denials are verified. Admin bootstrap, authenticated admin RPCs, storage review, and end-to-end moderation checks remain pending. Deployment is explicitly deferred by the product owner; no hosting or production migration is claimed.

### 9.1 Admin dashboard

- [x] Admin route guard + `private.is_admin()` RLS.
- [x] Dashboard statistics via admin-only RPC.
- [x] Tutor verification queue with qualification review, private certificate access, per-certificate verification, notification, and audit.
- [x] User management: search, suspend/reactivate, soft delete; administrator accounts protected from the screen.
- [x] Subject/category CRUD (category assignment; categories themselves remain a seeded admin-managed list).
- [x] Booking monitoring with filters.
- [x] Review moderation with hide/restore and featured control.
- [x] Report management with status lifecycle and resolution notes.
- [x] Platform settings with JSON validation and public/private control.
- [x] `admin_actions` append-only audit trail.
- [x] Self-lockout prevention and server-bootstrap-only administrator access.
- [x] Report creation from profiles, reviews, and messages.

### 9.2 Security and performance

- [ ] Live: full RLS test matrix.
- [ ] Live: storage policy tests.
- [ ] Live: CSP/security headers verified on the chosen host.
- [ ] Live: auth rate limits and password policy configured.
- [x] All migrations applied to the development project; remote history matches local files.
- [x] Public schema linter reports no errors (`supabase db lint --remote`).
- [x] Anonymous private-table denials and public catalogue/search reads verified via REST.
- [x] Secret scan of the local production bundle; only deliberate client guard strings matched.
- [ ] Live: query/index review with realistic data.
- [x] Bundle route splitting and production build checks.
- [x] Image compression and upload limits implemented locally.
- [ ] Live: scheduled `pg_dump` backup and restore test.
- [ ] Error monitoring and uptime strategy selected; monitoring is not configured.
- [ ] Live: health check for paused free projects.

### 9.3 Responsive and accessibility QA

- [ ] Desktop/laptop/tablet/mobile visual QA for every new page.
- [ ] Keyboard-only navigation for every new dialog and workspace.
- [ ] Screen-reader spot checks.
- [x] Reduced-motion handling inherited from the app motion configuration.
- [ ] Contrast audit for new dashboard/admin surfaces.
- [ ] 200% zoom.
- [x] Playwright horizontal-overflow checks for the new public and auth-adjacent routes; workspace routes still require a configured account.

### 9.4 Deployment and documentation

- [ ] GitHub repository and branch protection.
- [ ] Cloudflare Pages or Azure Static Web Apps project selected and configured — **deferred by product owner**.
- [ ] Production preview environment variables.
- [ ] Supabase production project and migrations.
- [ ] Auth Site URL and redirect allowlist.
- [ ] Custom domain or documented `pages.dev` URL.
- [x] README and runbooks updated for the Phase 3–9 migration set and honest unconfigured states.
- [x] Final architecture/security/decision docs updated.
- [ ] Release checklist and rollback steps exercised against a live host.

### 9.5 Quality gate

- [ ] All earlier gates pass against live services.
- [ ] End-to-end journey passes on production.
- [ ] No open critical security findings from an independent review.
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
| 2 — Authentication | Code and migrations applied; public/auth-health checks pass; live signup/login/recovery, authenticated RLS, SMTP, and first admin pending |
| 3 — Tutor marketplace | Migrated; live public catalogue/search verified with an empty directory; authenticated RLS and published-tutor journey pending |
| 4 — Booking system | Migrated; live conflict/timezone/reminder/RLS checks pending |
| 5 — Dashboards | Migrated; live scoping/aggregate checks pending |
| 6 — Communication | Migrated; live two-client realtime, file, and RLS checks pending |
| 7 — Learning management | Migrated; live storage/review/RLS checks pending |
| 8 — Online classroom | External-link and Jitsi fallback implemented and migrated; embedded video conditional; live participant checks pending |
| 9 — Administration | Implemented and migrated; admin bootstrap, live moderation/audit checks, and deployment explicitly deferred |
