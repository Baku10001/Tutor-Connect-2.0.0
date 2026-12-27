# TutorConnect — Decisions, Conflicts, and Missing Requirements

**Status:** Working decision log for the master specification in `Plan.md`.  
**Purpose:** Preserve every requirement while making ambiguous or conflicting areas explicit. A decision marked **Proposed** is implemented only after the relevant phase begins; nothing here silently removes a feature.

---

## 1. How to use this document

- **Resolved for Phase 1** means the decision affects the foundation and has been applied.
- **Proposed** means a sensible default is documented, but the product owner should confirm before the affected phase.
- **Blocked** means implementation cannot continue safely without a decision, credential, or asset.
- No item is deleted from the master specification. Conditional or future items remain in the roadmap.

---

## 2. High-impact conflicts and gaps

### D-01 — Integrated online classroom vs. "not a prerequisite"

| | |
|---|---|
| **Spec references** | Section 15 (online classroom must not be a prerequisite for the initial release); Phase 8 (investigate and implement an online classroom). |
| **Conflict** | Phase 8 appears mandatory in the phase list, while Section 15 says the marketplace must not depend on it. |
| **Impact** | Video provider choice, meeting lifecycle, recording, permissions, and cost. |
| **Proposed resolution** | Ship the marketplace with external meeting links stored in `bookings.meeting_url` / `classrooms` (`provider = 'external'`). Keep the `classrooms` table and provider abstraction ready. Treat embedded video as a conditional Phase 8 deliverable after a free provider is approved. Do not claim an integrated classroom until it is implemented and tested. |
| **Status** | Applied in Phases 4 and 8: external `https://` meeting links are the default, Jitsi is a labelled free fallback, and the participant-only classroom/session lifecycle is migrated. The live suite verifies participant access, non-participant denial, link validation, and start/end status. Embedded audio/video, recording, device testing, and provider-failure fallback remain conditional and unimplemented. |

### D-02 — Admin role storage and first-admin bootstrap

| | |
|---|---|
| **Spec references** | Section 5.3 and Section 21: admin privileges must be enforced server-side; must not use a user-editable role field. |
| **Gap** | The spec does not define where roles live or how the first admin is created. |
| **Proposed resolution** | `public.user_roles` is the only source of truth, with no user write grants. `private.is_admin()` is a `security definer` helper used by RLS/RPCs. The first admin is created by a local secret-key script or a manual SQL action, then audited. Admin UI cannot grant the admin role. |
| **Status** | Applied in Phase 2: `public.user_roles` + `private.is_admin()` + local `npm run admin:create`. The development project is migrated through `20261224000100`, and the first administrator was created and signed in successfully; its live admin RPCs were exercised. The review migrations, verification-status migration, and Review 3 follow-up migration are applied, and `npm run qa:live` passed 10/10 flows on 2026-12-26. Production admin identity remains a launch decision. |

### D-03 — One account, multiple roles

| | |
|---|---|
| **Spec references** | Three primary roles; separate student and tutor registration flows. |
| **Ambiguity** | The spec does not say whether one account can be both a student and a tutor. |
| **Proposed resolution** | One primary role per account for the MVP (`user_roles.role`). A user who wants both experiences creates a separate account or requests an admin-controlled role change. Revisit only if the product owner explicitly requires dual roles; a join table would then replace the single role column. |
| **Status** | Applied in Phase 2 as a single `user_roles` row per account. Revisit only if the product owner explicitly requires dual roles. |

### D-04 — Group classes are conditional

| | |
|---|---|
| **Spec references** | Section 9.1: "Maximum students per session, if group classes are supported." |
| **Gap** | Group pricing, capacity, per-student booking, and attendance rules are undefined. |
| **Proposed resolution** | MVP is one student per booking. `teaching_modes.max_students_per_session` defaults to 1 and is stored for future use. Do not enable group booking until pricing and capacity semantics are specified. |
| **Status** | Proposed — group classes remain future scope. |

### D-05 — Rescheduling semantics

| | |
|---|---|
| **Spec references** | Phase 4 requires rescheduling; `rescheduled` appears as a booking status. |
| **Gap** | The spec does not define request/approval, whether the original slot is released, or whether a new booking row is created. |
| **Proposed resolution** | `booking_reschedule_requests` stores a proposed time and status. The other participant accepts or rejects. Acceptance updates the existing booking's `starts_at`/`ends_at`, sets status `rescheduled`, writes a `booking_events` row containing the old and new times, and releases the old slot. Only one pending request per booking. Cancellation policy remains simple (no fees). |
| **Status** | Applied in Phase 4: `booking_reschedule_requests`, the one-pending-request guard, accept/reject RPCs, event history, and the `rescheduled` status are migrated. Live multi-user reschedule checks are pending. |

### D-06 — Timezones and availability matching

| | |
|---|---|
| **Spec references** | Availability by day/time; online and in-person booking. |
| **Gap** | The spec does not state whose timezone governs recurring availability, DST handling, or how students see slots. |
| **Proposed resolution** | Recurring availability is stored in the tutor's IANA timezone. Bookings are stored as UTC instants. The booking RPC validates the requested instant against the tutor's local weekday/time and blocked periods. The UI shows the student's local time with the tutor's timezone visible. DST is handled by `date-fns-tz` / PostgreSQL timezone conversion, not fixed offsets. |
| **Status** | Applied in Phase 4: availability keeps the tutor's IANA timezone, bookings are UTC instants, the booking RPC validates the tutor-local weekday/time and blocked periods, and the UI shows local times with the tutor timezone. Live DST and cross-timezone checks are pending. |

### D-07 — Price filtering across two teaching modes

| | |
|---|---|
| **Spec references** | Independent online/in-person pricing; students compare prices and filter by price. |
| **Ambiguity** | A tutor has two rates; one price filter cannot compare both without a rule. |
| **Proposed resolution** | When a mode filter is active, price filter/sort uses that mode's hourly rate. With no mode filter, use the lowest enabled rate and label it "from". Tutor cards show both rates when both modes are enabled. The UI must state which price is being compared. |
| **Status** | Applied in Phase 3: `search_tutors` uses the filtered mode's rate and the lowest enabled rate otherwise, and cards show both rates. Live filter checks with real tutors are pending. |

### D-08 — Location, distance, and maps

| | |
|---|---|
| **Spec references** | Service areas, maximum travel distance, face-to-face discovery, approximate location. |
| **Gap** | No geocoding/mapping provider is specified; paid maps conflict with the free-tier rule. |
| **Proposed resolution** | MVP uses city/area text and tutor service areas. `max_travel_km` and `travel_fee` are stored and displayed, but distance is not calculated until optional coordinates exist. No paid maps. If coordinates are added, use OpenStreetMap/Leaflet and Haversine locally. Never expose a tutor's residential address. |
| **Status** | Applied in Phase 3: city/area and tutor service-area text filters, `max_travel_km`, and `travel_fee`; no geocoding or maps. Distance calculation remains optional future work. |

### D-09 — Tutor visibility and verification

| | |
|---|---|
| **Spec references** | Tutors must complete profiles before appearing in search; admin verifies qualifications; certificates are sensitive. |
| **Gap** | "Complete", "verified", "published", and "active" are separate states but the spec does not define their precedence. |
| **Proposed resolution** | A tutor appears in search only when verification is `verified`, `is_published = true`, and the account is `active`. Verification submission requires the core professional fields, publishing requires at least 80% completion, and a published profile is automatically unpublished if its completion later falls below 80%. Certificates are private and readable only by the owner/admin. Rejection reasons are visible to the tutor; admin notes are private. |
| **Status** | Applied in Phases 3 and 9 and migrated to the development project, including the completion-to-publish guard. The live suite completes a tutor profile, obtains certificate and profile approval as admin, confirms directory visibility only after verification/publishing, and confirms suspension hides the profile. |

### D-10 — Payments are not specified

| | |
|---|---|
| **Spec references** | Prices and hourly rates are required; no payment gateway, checkout, refund, or payout flow is described. |
| **Gap** | It is unclear whether the platform must collect money. |
| **Proposed resolution** | No payment processing in scope. Prices are agreed and displayed; settlement happens offline between student and tutor. No "paid" flag, no card data, no payout tables. If payments become required, treat it as a separate phase with a server-side provider integration and webhook verification. |
| **Status** | Proposed — requires explicit confirmation before launch. |

### D-11 — Email and push notifications

| | |
|---|---|
| **Spec references** | Notifications required; in-app notifications are implied; email/push are not explicitly scoped. |
| **Gap** | Delivery channels, templates, and quotas are undefined. |
| **Proposed resolution** | In-app notifications are the MVP. Supabase Auth handles verification/recovery email. Optional transactional email uses a free SMTP provider (Resend/Brevo free tier). Push notifications are deferred until a free web-push implementation is approved. In-app rows are deduped and paginated. |
| **Status** | Partially applied: in-app notifications, dedupe, pagination, and reminder generation are migrated; Supabase Auth email is enabled with confirmation required. Brevo SMTP IP blocking is resolved; signup confirmation and password recovery were owner-confirmed working end-to-end on 2026-12-27. A domain-authenticated sender and resend-flow verification remain production-readiness items. |

### D-12 — Featured tutors and testimonials

| | |
|---|---|
| **Spec references** | Landing page requires featured tutor cards and genuine testimonials; do not fabricate. |
| **Gap** | No selection rule for "featured", and no testimonial source beyond reviews. |
| **Proposed resolution** | Featured tutors are admin-curated or top-rated verified tutors once real data exists. Until then, the landing page shows an honest verification-first empty state. Testimonials are genuine reviews from completed bookings, shown only with consent and moderation. The section is hidden or shows an honest empty state until such reviews exist. |
| **Status** | Resolved for Phase 1 (empty states); data rule for Phase 7. |

### D-13 — Reports, platform settings, and audit tables are referenced but not specified

| | |
|---|---|
| **Spec references** | Admin must manage reported users, platform settings, and monitor activity. |
| **Gap** | The spec does not define tables or workflows. |
| **Proposed resolution** | Add `reports`, `admin_actions`, and `platform_settings` (see `DATABASE.md`). Reports have a status lifecycle and admin resolution notes. Admin actions are append-only audit rows. Settings are key/value JSON with an `is_public` flag. |
| **Status** | Resolved in the proposed schema. |

### D-14 — "Compare qualifications" has no dedicated surface

| | |
|---|---|
| **Spec references** | Students should view and compare tutor qualifications/prices. |
| **Gap** | No comparison UI or limit is specified. |
| **Proposed resolution** | Tutor profiles show qualifications and both rates. A lightweight compare tray (up to 4 verified tutors) is optional in Phase 3. Do not build a separate comparison product before the directory works. |
| **Status** | Applied in Phase 3 with a four-tutor compare tray and localStorage persistence. |

### D-15 — Cancellation, no-show, and refund policy

| | |
|---|---|
| **Spec references** | Cancellation and rescheduling are required; no policy is defined. |
| **Gap** | Who can cancel, when, and with what consequence is unspecified. |
| **Proposed resolution** | Either participant can cancel pending/accepted/rescheduled bookings with a reason. No fees or refunds because no payments are collected. A no-show can be reported to admin. A future policy can add cut-off windows without changing the status machine. |
| **Status** | Applied in Phase 4 for cancellation: either participant can cancel pending/accepted/rescheduled bookings with a reason, with no fees or refunds. The Phase 9 report schema accepts `booking` targets, but no booking-specific no-show control is surfaced in the booking UI yet. |

### D-16 — Tutor verification requirements

| | |
|---|---|
| **Spec references** | Admin verifies qualifications and certificates. |
| **Gap** | Required documents and identity checks are not specified. |
| **Proposed resolution** | Minimum enforced at verification submission: full name, headline, bio, at least one year of experience, at least one qualification, at least one subject, and at least one enabled teaching mode with a rate and availability. Profile photo and certificate upload are implemented and reviewed by admin but are not hard requirements in the current submission RPC. Admin reviews manually. No automated background check. Certificates are private. Rejection requires a reason. |
| **Status** | Applied in Phases 3 and 9 for the enforced fields, certificate storage, and audited review. Confirm whether a profile photo and certificate upload should become mandatory before launch. |

### D-17 — Admin access to private messages and certificates

| | |
|---|---|
| **Spec references** | Admin moderates reported users/reviews; privacy of messages is implied. |
| **Conflict** | Moderation may require reading reported content, but blanket admin access violates privacy. |
| **Proposed resolution** | Admins do not get default SELECT on private messages. Reported message content is attached to the report by the reporter (or reviewed through an explicit, audited moderation path). Certificate access is read-only and audited. |
| **Status** | Applied in Phases 3 and 9: admins have no default `SELECT` on messages; reported content is attached to the report by the reporter; certificate admin reads use the RLS admin policy and certificate verification changes go through the audited `admin_set_certificate_verification()` RPC. Live certificate verification and report moderation passed; direct inspection of the resulting audit rows was not part of the suite. |

### D-18 — SPA SEO and social previews

| | |
|---|---|
| **Spec references** | Public marketing pages, tutor profiles, Cloudflare Pages hosting. |
| **Gap** | A client-rendered SPA cannot guarantee social crawler metadata for dynamic tutor pages. |
| **Proposed resolution** | Set title/description client-side for users. Add static `robots.txt` and a marketing sitemap. If public tutor SEO becomes a requirement, prerender public routes or add a Cloudflare Pages Function for metadata. Do not promise rich social previews for dynamic profiles in Phase 1. |
| **Status** | Resolved for Phase 1; revisit before launch. |

### D-19 — Storage/egress limits and large learning materials

| | |
|---|---|
| **Spec references** | Materials, certificates, avatars, message attachments; free-tier constraint. |
| **Gap** | No upload limits are specified. |
| **Proposed resolution** | Avatar 2 MB; certificate 10 MB; material 25 MB; message attachment 10 MB; assignment submission 20 MB. No video hosting; intro videos are external URLs. Client-side image compression. Monitor the 1 GB storage / 5 GB egress free limits. Scheduled `pg_dump` exports because Free has no backups. |
| **Status** | Resolved in `SERVICE_LIMITS.md` and `SECURITY.md`. |

### D-20 — Design reference assets are absent

| | |
|---|---|
| **Spec references** | Visual direction inspired by a supplied sneaker landing-page video. |
| **Gap** | No video/screenshots are present in the workspace. |
| **Proposed resolution** | Interpret the written direction (bold typography, gradient backgrounds, floating elements, pill buttons, premium tech-startup feel) as a premium educational identity. If exact fidelity is required, supply the reference video/screenshots for a later visual pass. |
| **Status** | Resolved for Phase 1 — interpretation documented in `DESIGN_SYSTEM.md`. |

### D-21 — Account deletion and data retention

| | |
|---|---|
| **Spec references** | Not specified. |
| **Gap** | Privacy law and user expectations require a deletion path. |
| **Proposed resolution** | Soft-delete (`account_status = 'deleted'`) disables access and hides public presence; hard deletion/anonymization is an admin action with a documented retention rule. Export personal data on request through an admin script. |
| **Status** | Proposed — confirm before launch. |

### D-22 — Browser support and accessibility target

| | |
|---|---|
| **Spec references** | Responsive design, reduced motion, accessible forms. |
| **Gap** | No formal target is stated. |
| **Proposed resolution** | Support current Chrome, Edge, Firefox, and Safari; responsive from 320 px to large desktop. Target WCAG 2.2 AA for contrast, keyboard access, focus, labels, and reduced motion. |
| **Status** | Resolved for Phase 1. |

### D-23 — No custom domain, support inbox, or social accounts yet

| | |
|---|---|
| **Spec references** | Footer social links; contact; free-tier rule. |
| **Gap** | Creating dead social links or a fake support email would violate the no-fabrication rule. |
| **Proposed resolution** | Use the `*.pages.dev` URL until a domain is approved. The footer shows a clearly labelled "social channels coming soon" row rather than dead links. The contact page explains that support channels are being prepared and does not provide a fake address. Replace both when real accounts exist. |
| **Status** | Resolved for Phase 1. |

### D-24 — Booking price rounding and travel fees

| | |
|---|---|
| **Spec references** | Hourly rates, session duration, optional travel charges. |
| **Gap** | Rounding and travel-fee stacking are unspecified. |
| **Proposed resolution** | Base total = hourly rate × duration / 60, rounded half-up to 2 decimals. Travel fee is added once per in-person booking when applicable. The booking stores the agreed base rate, travel fee, currency, and total. No client-supplied price is accepted. |
| **Status** | Applied in Phase 4: server-side price calculation with `round(..., 2)`, one travel fee for in-person bookings, and stored agreed rate/currency/total. |

### D-25 — Request expiry

| | |
|---|---|
| **Spec references** | Booking requests need a response, but no expiry is specified. |
| **Gap** | Pending requests can block tutor slots indefinitely. |
| **Proposed resolution** | Pending requests expire after 48 hours (stored in `platform_settings`), then move to `cancelled` with an `expired` event and release the slot. Tutors can still respond before expiry. |
| **Status** | The linked development schema stores `expires_at` and has a service-role-only maintenance RPC. Applied review migrations now lazily expire stale pending rows before booking mutations and exclude them from busy-slot reads. The post-migration live booking flow passed; no scheduled cron job is configured. |

---

## 3. Phase 1 decisions applied

| Decision | Applied value |
|---|---|
| Display typeface | Plus Jakarta Sans Variable (self-hosted via Fontsource) |
| Body typeface | Inter Variable (self-hosted via Fontsource) |
| Primary | Deep purple `#4C1D95` / violet `#6D28D9` |
| Accent | Electric cyan `#06B6D4` and electric blue `#2563EB` |
| Background | White and very light lavender `#FBF9FF` / `#F4EFFF` |
| Dark surface | Deep navy `#120B2E` |
| Text | Dark neutral `#211B33` |
| Shape language | Pill buttons, 20–32 px cards, 12–16 px inputs |
| Motion | Motion (`motion/react`) with `LazyMotion`, reduced-motion respected |
| Component base | shadcn/ui conventions with Radix primitives owned in-repo |
| Data foundation | TanStack Query provider, Zustand UI store, Supabase client factory, Zod primitives |
| Content honesty | No fabricated tutors, reviews, statistics, contact details, or social links |

---

## 3.1 Phase 2 decisions applied

| Decision | Applied value |
|---|---|
| Auth provider | Supabase Auth email/password with PKCE and persisted sessions |
| Roles | Server-side `public.user_roles`; self-service signup can request only `student` or `tutor` |
| Admin bootstrap | Local `npm run admin:create` using `.env.admin` and the secret key; never browser metadata |
| Signup side effects | `auth.users` trigger creates profile, role, private contact, and student/tutor draft rows |
| Student fields | Full name, email, password, optional phone, education level |
| Tutor fields | Full name, email, password, phone, teaching summary, seeded subjects |
| Profile visibility | Owner/admin in Phase 2; Phase 3 adds verified, published public profiles with column-filtered anonymous grants |
| Logout | Local browser session by default; password reset explicitly revokes global sessions |
| Unconfigured backend | Forms disabled with an explicit notice; no simulated auth or fabricated account data |
| Cross-device verification refresh | Pending sign-up tab stores `{ email, userId }` in tab-scoped `sessionStorage` and polls `public.email_verification_status(uuid)` every 5 s and on focus/visibility; signed-in unconfirmed tabs refresh via `supabase.auth.getUser()`. The RPC is a narrow SECURITY DEFINER boolean capability (no profile/credential data) because unconfirmed sign-ups have no session. Verified live in the browser for the pending tab; signed-in branch unit-tested. |
| Register layout | `/register` is a compact centered role chooser that fits without scrolling at standard desktop/tablet/mobile viewports; compact spacing applies on short phones. The legacy 320×568 viewport still scrolls about 95 px. |

---

## 3.2 Phase 3–9 decisions applied

| Decision | Applied value |
|---|---|
| Public tutor discovery | `search_tutors` returns only verified, published, active tutors; incomplete profiles are auto-unpublished below 80% completion |
| Public profile privacy | Column-filtered `profiles` grant plus verified-tutor RLS; certificates and contact data stay private |
| Compare tray | Up to 4 tutors, persisted in localStorage |
| Price comparison | Mode-specific rate when a mode filter is active; lowest enabled rate otherwise, labelled "from" |
| Location | City/area and tutor service-area text filters; no geocoding, maps, or distance calculation |
| Booking pricing | Server-calculated base total with 2-decimal rounding plus one travel fee for in-person bookings |
| Booking conflicts | Exclusion constraints plus RPC slot validation; reschedule requests are one-pending-per-booking |
| Pending expiry | `expires_at` from `pending_booking_expiry_hours` (default 48); local pending migration lazily expires affected users' stale requests before mutations; service-role maintenance RPC remains available; no cron schedule |
| Notifications | In-app rows with dedupe and 24-hour reminder generation; no push/optional notification-email provider; Supabase Auth signup confirmation and password recovery were owner-confirmed working on 2026-12-27 |
| Messaging | One-to-one conversations, participant-only RLS, realtime inserts, read receipts, private attachments, report path |
| Learning | Materials, assignments, submissions, grading, progress, and moderated reviews with private storage |
| Classroom | External `https://` meeting links by default; Jitsi as a labelled free fallback; embedded video conditional |
| Admin | Server-side roles, audited RPCs, certificate verification, moderation, reports, settings, statistics, audit log |
| Signed-in workspace navigation | Desktop header shows only a role-specific search bar (student tutor search, tutor student search, admin user search) with `?q=` filtering on the destination; the role sidebar stays at `lg`+ and below `lg` the main header Sheet opens the full role workspace navigation (role label/description + `DashboardNav`) with Dashboard / Log out actions. Signed-in footers replace account links with Workspace links; signed-out public navigation is unchanged. |
| Hosting | Development Cloudflare Workers deployment (`tutor-connect-2-0-0`) is live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev` (redeployed 2026-12-27) with Auth redirects verified; production Supabase, custom domain, and production sign-off pending |

---

## 4. Open questions requiring product-owner confirmation

1. **Payments:** Is the platform expected to collect money, or is payment settled directly between student and tutor? (D-10 — current implementation assumes offline settlement.)
2. **Dual roles:** Can one person be both a student and a tutor on one account? (D-03 — current implementation is one role per account.)
3. **Classroom:** Is Phase 8 mandatory for the final submission, or is an external meeting link acceptable? (D-01 — external links and Jitsi fallback are implemented; embedded video is not.)
4. **First admin:** Which identity should own the production admin role? (D-02 — the development admin exists; production bootstrap is still required.)
5. **Domain/contact:** Will a custom domain and support email be available, or should the launch use `pages.dev` and a documented contact placeholder? (D-23)
6. **Group classes:** Are group classes required in the final product? (D-04 — current implementation is one student per booking.)
7. **Booking policy:** Should pending requests expire, and after how long? (D-25 — 48 hours is the current default; confirm whether to change it. Lazy expiry is applied and live booking checks pass; no cron schedule is configured.)
8. **Design reference:** Can the sneaker reference video/screenshots be supplied for a fidelity pass? (D-20)
9. **Verification evidence:** Should a profile photo and at least one certificate become mandatory before verification submission? (D-16 — implemented but not currently required.)
10. **Email sender:** Which domain-authenticated sender should be used for production confirmation and recovery email? Brevo SMTP IP blocking is resolved and signup confirmation/password recovery are owner-confirmed working (2026-12-27), but a production sender address needs an owned domain. (D-11)

Until these are answered, the implementation follows the applied defaults above. The linked development project is migrated through `20261224000100`; `npm run qa:live` passed 10/10 flows on 2026-12-26, and the Playwright suite passed 66 tests with 10 intentional skips, including the isolated booking browser journey, role search, main-header workspace menu, `/register` fit/centering, and cross-device verification refresh (the two navigation tests were updated and rerun on `ui-clean-up`, merged to `main` and deployed 2026-12-27). The full RLS matrix, resend-flow verification, true concurrency/DST, reconnect stress behavior, and production hardening remain open.
