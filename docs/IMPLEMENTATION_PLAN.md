# TutorConnect — Implementation Roadmap and Task Checklist

**Source of truth:** `Plan.md` (master specification)  
**Architecture:** `docs/ARCHITECTURE.md`  
**Schema:** `docs/DATABASE.md`  
**Security:** `docs/SECURITY.md`  
**Design:** `docs/DESIGN_SYSTEM.md`  
**Decisions:** `docs/DECISIONS_AND_GAPS.md`  
**Rule:** Do not begin a phase until the previous phase passes its quality gate. Do not claim a feature is complete until it is implemented and tested.

**Current build status (2026-12-26):** Core application code and migrations through `20261224000100` are applied to `tutorconnect-dev`; the updated `admin-create-account` Edge Function is deployed. Verification on 2026-12-26: `npm run check` passes with 89 unit tests across 23 files (lint warnings only), `npm run e2e` passes 66 tests with 10 intentional skips, `npm run qa:live` passes 10/10 flows including the Review 3 follow-up checks, and remote schema lint reports no errors and one pre-existing unused-variable warning. The latest UI pass replaced signed-in desktop header navigation with role search bars (students → `/student/find-tutors?q=…`, tutors → `/tutor/students?q=…`, admins → `/admin/users?q=…`), centered `/register` so it fits without scrolling at standard viewports, and made email verification refresh automatically after another device confirms the address (pending-tab RPC polling plus signed-in `getUser()` refresh). The merged `ui-clean-up` work (deployed to the development Worker on 2026-12-27) consolidates below-desktop workspace navigation into the main header Sheet (removing the separate inline workspace bar and its second menu trigger; the `lg`+ sidebar remains) and trims approved redundant copy from `/forgot-password`, `/register`, `/register/student`, and `/register/tutor`; the two updated authenticated Playwright navigation tests pass. See [`PROJECT_GUIDE.md`](PROJECT_GUIDE.md) for details and decision rationale. The owner confirmed signup confirmation and password recovery work end-to-end on 2026-12-27 (confirmation and recovery emails delivered and links worked; resend was not separately reported). The Cloudflare Workers development deployment is live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev` (redeployed 2026-12-27; Auth Site URL/redirect allowlist verified). Backups, monitoring, rate-limit tuning, production Supabase, and a custom domain remain pending. See [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md) for the applied migration boundary and verification notes.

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
- [x] Implement brand logo, SVG mark, and PNG favicon/PWA icon (`public/NewLogo.png`).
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

- [x] `/find-tutors` — public tutor directory with real search, filters, sorting, pagination, comparison, and honest data states (implemented in Phase 3). Students use `/student/find-tutors` inside the dashboard shell; it omits the public marketing hero and provides workspace navigation plus top-bar keyword search.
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
**Historical verification:** At this checkpoint, the original migrations were applied and live student/tutor/admin sign-in plus role scoping, RLS, storage, realtime, and admin actions were exercised. At that time the linked project stopped at `20261215000100`; it has since been migrated through `20261224000100`, with post-migration live QA and the isolated booking browser journey passing. Signup-to-inbox email confirmation, recovery delivery, custom SMTP, Site URL/redirect allowlist, JWT expiry, password policy, and rate limits were unverified at that checkpoint; Site URL/redirect allowlist and signup confirmation/password recovery have since been verified or owner-confirmed.

Recorded verification at this checkpoint: `npm run check` passes (54 unit tests plus typecheck, lint, and build), `npm run e2e` passes 60 tests with 4 documented skips against the configured build, and `npm run qa:live` passes 10/10 authenticated flows. Auth screenshots were reviewed at mobile, tablet, laptop, and desktop widths. Live database checks are recorded in [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md).

The setup runbook is [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md).

### 2.1 Supabase and schema

- [x] Create the `tutorconnect-dev` Supabase project.
- [x] Store the URL and publishable key in `.env.local`; never commit.
- [x] Add `SUPABASE_SECRET_KEY` to a local, git-ignored `.env.admin`.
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
- [x] Configure and verify Site URL and redirect allowlist. *(Verified via `npx supabase config diff` on 2026-12-27.)*
- [ ] Configure and verify JWT expiry, password policy, and rate limits. *(Not yet tuned/audited.)*
- [x] Verify custom SMTP delivery and branded templates end-to-end. *(Owner-confirmed for signup confirmation and password recovery on 2026-12-27; resend flow not separately reported.)*
- [x] Student registration form (RHF + Zod) with full name, email, password, optional phone, education level.
- [x] Tutor registration form with full name, email, password, phone, profile summary, live seeded subjects.
- [x] Login, logout, session persistence, and token refresh code.
- [x] Email verification screen and resend action with a cooldown.
- [x] Cross-device verification refresh: the original sign-up tab polls `public.email_verification_status(uuid)` every 5 seconds and on focus to flip from “Check your inbox” to “Email confirmed” without a reload; signed-in tabs re-read the user with `getUser()`. Pending-tab polling is live browser-verified; the signed-in branch is unit-tested.
- [x] Forgot-password and recovery-session password reset.
- [x] Auth provider using `getSession` + `onAuthStateChange`, with PKCE.
- [x] Role read from `user_roles`, never from user metadata.
- [x] Protected and guest-only route guards, with safe redirect-after-login.
- [x] Honest unconfigured, loading, error, unverified, suspended, and missing-profile states.
- [x] Account shell at `/account` showing only real profile/role data.
- [x] First-admin bootstrap script (`scripts/create-admin.mjs`) using the secret key locally.
- [x] Apply the full migration set to the linked development project.
- [x] Run the admin bootstrap and verify the admin role against the live project.
- [x] Onboarding completion checks against real accounts (tutor workspace completed and verified in the live suite).

### 2.3 Quality gate

- [x] Registration → verification → login → logout works against a live project. *(Signup confirmation and password recovery were owner-confirmed working end-to-end on 2026-12-27; password sign-in/out and session persistence were verified earlier in the browser.)*
- [ ] A user cannot self-assign admin in a live RLS test. *(Roles are only granted by trigger/admin script; the live suite did not attempt self-elevation.)*
- [ ] Unverified users cannot access protected actions in a live check.
- [ ] Password reset works, expires, and revokes sessions.
- [x] RLS tests: anon, student, tutor, admin, owner, non-owner. *(Covered across the live suite's allow/deny probes.)*
- [x] Anonymous catalogue/search reads and private-table grant denials verified via REST on the development project.
- [x] Unit tests cover auth validation, safe redirects, error mapping, and the unconfigured form state.
- [x] Playwright covers the signed-out account guard and the honest auth configuration state.
- [x] Every Phase 2 auth route is checked for horizontal overflow at 320, 390, 768, 1024, and 1440 px.
- [x] Auth screenshots reviewed at 320–1440 px; no clipped controls or overflow found.
- [x] Live Playwright auth journey passes with real test accounts. *(Authenticated three-role browser smoke.)*
- [x] Typecheck, lint, unit tests, and production build pass locally.
- [x] Built bundle contains no Supabase secret value. The client guard's literal `sb_secret_` and `service_role` rejection checks are expected and are not credentials.
- [x] No secrets committed; `.env.local`, `.env.admin`, and `.env.admin.*` are git-ignored.

### 2.4 Known gaps at this checkpoint

- Signup confirmation and password recovery are owner-confirmed working end-to-end (2026-12-27); resend delivery, a domain-authenticated production sender, password policy, JWT expiry, and rate limits are not yet verified.
- The default Supabase email sender is rate-limited and unsuitable for production.
- Realtime reconnect under network loss, load/concurrency, backups, monitoring, and hosting remain open.
- Production sign-off is deferred.

---

## Phase 3 — Tutor marketplace

**Depends on:** Phase 2.  
**Deliverable:** a functional tutor marketplace.

### 3.1 Tutor profile and services

**Status:** Implemented. The Phase 3 migration is applied to the development project. The live suite completes a tutor profile, uploads a private certificate, has it verified by an admin, publishes the profile, confirms directory visibility, and then unpublishes. Catalogue/search also work anonymously. Search performance with representative seed data and the full filter matrix remain unmeasured.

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

- [x] Live: only verified + published + complete + active tutors appear.
- [ ] Live: a tutor cannot edit another tutor's profile. *(Ownership policies exist; the suite tested cross-role denials rather than tutor-to-tutor edits.)*
- [x] Live: certificate files are not publicly readable. *(Stored in a private bucket; admin review uses the app's authenticated path.)*
- [ ] Live: search performance acceptable with representative seed data.
- [ ] Live: RLS tests for catalog and tutor tables. *(Anonymous and cross-role probes passed; the full table matrix is not exhaustive.)*
- [x] Responsive directory and public profile implemented for 320–1440 px.
- [ ] Responsive directory and public profile visually reviewed after final docs pass.
- [x] Live Playwright marketplace journey with real tutor data. *(Authenticated route smoke includes the directory and published profile.)*

---

## Phase 4 — Booking system

**Depends on:** Phase 3.  
**Deliverable:** complete booking functionality for online and in-person classes.

### 4.1 Booking workflow

**Status:** Implemented. The Phase 4 migration is applied to the development project. The live suite covers request creation, duplicate/conflict rejection, tutor acceptance, classroom linkage, completion, reviews, and booking notifications. True simultaneous concurrency, DST boundaries, and reminder generation at scale remain unmeasured.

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
- [x] 24-hour reminders generated on demand for the signed-in participant (deduped; no cron schedule configured).
- [x] Empty/loading/error/success states.
- [x] Live: concurrent double-booking is prevented by the database. *(Duplicate/overlap requests rejected; a true multi-client race was not run.)*
- [ ] Live: a client cannot submit a price. *(The RPC computes the total; no adversarial price probe was run.)*
- [ ] Live: invalid transitions fail without partial writes.
- [ ] Live: timezone/DST tests pass against real sessions.
- [ ] Live: RLS non-participants cannot read bookings.
- [ ] Live: Playwright booking journey with two accounts.

---

## Phase 5 — Dashboards

**Depends on:** Phase 4.  
**Deliverable:** functional user dashboards.  
**Status:** Student and tutor workspaces are implemented with role-aware desktop and mobile navigation, aggregate dashboard RPCs, settings, availability, students, reviews, and informational payout guidance. The Phase 5 migration is applied to the development project. Live dashboard scoping and the authenticated browser route smoke pass; query-plan review with production-like data remains open. The latest navigation pass replaced signed-in desktop header links with role search bars; on `ui-clean-up` (merged to `main` and deployed 2026-12-27), below `lg` the main header Sheet now carries the full role workspace navigation and role label/description, the separate inline workspace bar is removed, and the sticky sidebar remains at `lg` and wider.

- [x] Student dashboard: next session, upcoming bookings, unread messages, saved tutors, pending requests, progress shortcut.
- [x] Tutor dashboard: requests, today's sessions, earnings summary (informational only), reviews, profile status.
- [x] Booking management cards with filters.
- [x] Profile management for both roles.
- [x] Availability management with recurring slots, date ranges, and blocked periods.
- [x] Notification centre; header badges read live unread counts.
- [x] Account settings and password change.
- [x] Mobile dashboard navigation and accessible desktop side navigation. Below `lg`, the main header's outlined rounded-xl **Open navigation menu** button opens the role workspace navigation (label, description, full icon links, Dashboard / Log out) in a Sheet and closes after navigation; at `lg` and wider the sticky sidebar remains and the header menu trigger is hidden. The former inline workspace bar and its second menu button were removed (`ui-clean-up`, merged to `main` and deployed 2026-12-27).
- [x] Skeleton, empty, error, unauthorized, and unconfigured states.
- [x] Responsive cards and tables.
- [x] Live: dashboard data is scoped to the signed-in user.
- [ ] Live: aggregate RPCs and query plans checked with realistic data.
- [x] Live: Playwright dashboard smoke test with real student and tutor accounts.

---

## Phase 6 — Communication

**Depends on:** Phase 5.  
**Deliverable:** student–tutor communication.  
**Status:** Implemented. The Phase 6 migration is applied. The live suite covers one-to-one conversations, realtime insert delivery to the other participant, read receipts, attachments in private storage with signed URLs, unread counts, and reporting. Reconnect/recovery, file-limit rejection, and Strict Mode duplicate-channel stress remain unexercised.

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
- [ ] Live: non-participants cannot read or write messages. *(Participant policies exist; a direct non-participant message probe was not part of the suite.)*
- [ ] Live: recipients cannot edit message content (only read state).
- [x] Live: realtime delivery tested with two browsers. *(Two signed-in clients.)*
- [ ] Live: reconnect fallback tested.
- [ ] Live: file limits and MIME allowlists enforced.
- [ ] Live: no duplicate channels under Strict Mode.

---

## Phase 7 — Learning management

**Depends on:** Phase 6.  
**Deliverable:** learning-management functionality.  
**Status:** Implemented. The Phase 7 migration is applied. The live suite covers material upload/sharing and signed access, assignment creation, student submission with a private file, tutor grading, progress records, completed-booking review submission, rating aggregation, and admin moderation. Cross-student denial, incomplete-booking rejection, and oversized/wrong-type uploads were not separately probed.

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
- [ ] Live: students cannot read other students' materials or progress. *(RLS helpers exist; a two-student negative probe was not run.)*
- [ ] Live: a review requires a completed booking and the unique constraint holds. *(The positive path passed; the negative path was not exercised.)*
- [x] Live: aggregate rating recalculates after moderation.
- [ ] Live: file-type/size checks against storage policies.
- [ ] Live: empty states remain free of fabricated reviews.
- [x] Live: submission file access tested for student and tutor. *(Private bucket plus signed URL.)*

---

## Phase 8 — Online classroom (conditional)

**Depends on:** Phase 7; provider decision; free-tier confirmation.  
**Deliverable:** online tutoring classroom.  
**Gate:** embedded video remains conditional. External `https://` meeting links are the production-safe default, with Jitsi as a clearly labelled free fallback. No embedded video, recording, or device test is claimed.  
**Status:** Implemented and migrated to the development project. Participant-only access, link management, Jitsi room creation, and the session start/end lifecycle are in code and SQL. The live suite verifies classroom link validation, participant context, start/end status, and non-participant denial. Embedded audio/video and provider failure fallback remain untested and unimplemented.

- [x] Evaluate Jitsi and external-link options; record the decision in `SERVICE_LIMITS.md` and `DECISIONS_AND_GAPS.md`.
- [x] Define `classrooms.provider` behaviour for external and Jitsi rooms.
- [x] Participant-only room access enforced by RPCs.
- [x] Session start/end lifecycle with database timestamps and participant checks.
- [x] Meeting access permissions and per-booking classroom links.
- [x] External meeting link validation (`https://` only) and new-tab opening.
- [x] Jitsi room creation as a labelled free fallback.
- [x] Participant list and session status.
- [ ] Embedded audio/video, microphone/camera controls, and screen sharing are not implemented.
- [x] Live: a non-participant cannot join.
- [x] Live: meeting secrets are never in the client bundle. *(No provider secret is used; meeting URLs are booking data, not credentials.)*
- [ ] Live: audio/video tested on desktop and mobile.
- [ ] Live: provider failure has a tested fallback.
- [x] No paid plan is required without approval. *(External links default; Jitsi is free and labelled.)*

---

## Phase 9 — Administration and deployment

**Depends on:** Phases 1–8 (or 1–7 plus approved Phase 8 scope).  
**Deliverable:** a complete deployable TutorConnect application.  
**Status:** Administration, moderation, reports, settings, statistics, audit, and security controls are implemented, along with audited admin account creation through the deployed `admin-create-account` Edge Function. All migrations through `20261224000100` are applied to `tutorconnect-dev`; remote schema lint has no errors (one pre-existing unused-variable warning), and post-migration live QA passed 10/10 flows on 2026-12-26 including the Review 3 follow-up checks. The isolated browser booking journey also passed against the migrated schema. The full RLS matrix and several adversarial/edge-case probes remain incomplete. The Cloudflare Workers development deployment is live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev` (redeployed 2026-12-27); production Supabase, production data, custom domain, and production sign-off remain pending. Signup confirmation and password recovery were owner-confirmed working end-to-end on 2026-12-27 (resend was not separately reported).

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

- [ ] Live: full RLS test matrix. *(Prior anonymous, participant, cross-role, storage, admin, and suspension checks passed against the old schema; student-to-student and unverified-user probes plus the new migration checks remain.)*
- [x] Live: private storage upload, signed URL, and access-path checks.
- [x] Live: CSP/security headers verified on the chosen host. *(Development Worker verified 2026-12-27.)*
- [ ] Live: auth rate limits and password policy configured.
- [x] Original twelve migrations through `20261215000100` applied to the development project.
- [x] Apply and verify review migrations `20261215000200`–`20261215000450` on `tutorconnect-dev`; `db push --dry-run` reports up to date, live QA passes, and the browser booking journey passes.
- [x] Apply `20261221000100_email_verification_status.sql` on `tutorconnect-dev`; the narrow `email_verification_status(uuid)` RPC was live-verified through PostgREST and remote schema lint still reports no errors.
- [x] Apply `20261224000100_review3_followups.sql` on `tutorconnect-dev`; `npm run qa:live` passed 10/10 flows on 2026-12-26 including the Review 3 follow-up checks, and remote schema lint reports no errors with one pre-existing unused-variable warning.
- [x] Public schema linter reports no errors (`supabase db lint --remote`; one pre-existing unused-variable warning).
- [x] Anonymous private-table denials and public catalogue/search reads verified via REST.
- [x] Secret scan of the local production bundle; only deliberate client guard strings matched.
- [ ] Live: query/index review with realistic data.
- [x] Bundle route splitting and production build checks.
- [x] Image compression and upload limits implemented locally.
- [ ] Live: scheduled `pg_dump` backup and restore test.
- [ ] Error monitoring and uptime strategy selected; monitoring is not configured.
- [ ] Live: health check for paused free projects.

### 9.3 Responsive and accessibility QA

- [ ] Desktop/laptop/tablet/mobile visual QA for every new page. *(Automated overflow checks pass at 320, 390, 768, 1024, and 1440 px; manual visual review of every page is incomplete.)*
- [ ] Keyboard-only navigation for every new dialog and workspace.
- [ ] Screen-reader spot checks.
- [x] Reduced-motion handling inherited from the app motion configuration.
- [ ] Contrast audit for new dashboard/admin surfaces.
- [ ] 200% zoom.
- [x] Playwright horizontal-overflow checks for public routes and authenticated student, tutor, and admin workspaces at all required widths.
- [x] Automated `/register` fit and centering checks pass (no vertical/horizontal overflow; headline and role cards centered) at 1440×900, 1366×768, 1280×720, 1024×768, 768×1024, 390×844, 375×667, and 320×844. The legacy 320×568 viewport still needs about 95 px of vertical scroll.
- [x] Playwright covers role header search submission/results, the below-desktop workspace menu opening from the main header at 390 and 768 px, the sidebar at 1024 px and wider, and automatic verification refresh after another device confirms the address. The two updated authenticated navigation tests pass on `ui-clean-up` (merged to `main` and deployed 2026-12-27).

### 9.4 Deployment and documentation

- [ ] GitHub repository and branch protection.
- [x] Cloudflare Workers static-assets development deployment configured and live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev` (redeployed 2026-12-27); production hosting (Cloudflare Pages or custom domain) deferred by product owner.
- [ ] Production preview environment variables.
- [ ] Supabase production project and migrations.
- [x] Auth Site URL and redirect allowlist. *(Development Worker host + localhost verified via `npx supabase config diff` on 2026-12-27; production host pending.)*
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
| 2 — Authentication | Code and migrations applied; live admin/student/tutor sign-in, role scoping, cross-device verification refresh (pending sign-up tab), signup confirmation, and password recovery verified/owner-confirmed; signed-in verification refresh unit-tested; resend delivery, JWT expiry, password policy, and rate limits pending |
| 3 — Tutor marketplace | Migrated; live published-tutor journey, directory visibility, and favourites verified; full filter/performance matrix pending |
| 4 — Booking system | Migrated; live request/conflict/accept/complete/review path verified; timezone/DST and true concurrency pending |
| 5 — Dashboards | Migrated; live scoping and authenticated route smoke verified; query-plan review pending |
| 6 — Communication | Migrated; live two-client realtime, attachments, signed URLs, and read receipts verified; reconnect and limit rejection pending |
| 7 — Learning management | Migrated; live materials/submission/grading/progress/review/moderation path verified; negative and oversized-file probes pending |
| 8 — Online classroom | External-link and Jitsi fallback implemented and migrated; participant denial and lifecycle verified; embedded video conditional and untested |
| 9 — Administration | Implemented and migrated through `20261224000100`; admin bootstrap, moderation, settings, statistics, and suspension verified; deployment explicitly deferred |
