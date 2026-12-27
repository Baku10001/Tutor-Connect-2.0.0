# TutorConnect — Technical Architecture

**Status (2026-12-26):** The application, review-fix migrations, and latest UI/UX pass are implemented; `tutorconnect-dev` is migrated through `20261224000100`, and the updated `admin-create-account` Edge Function is deployed. `npm run qa:live` passed 10/10 flows on 2026-12-26 (including the Review 3 follow-up checks), and the Playwright suite passed 66 tests with 10 intentional skips, including the isolated booking → accept → complete → review journey, role-search and workspace-menu checks, `/register` fit/centering, and cross-device verification auto-refresh. Signed-in desktop headers show a role-specific search bar (student → workspace tutor search, tutor → student search, admin → user search); below `lg`, workspace navigation opens from the main header Sheet and the dashboard sidebar returns at `lg`+. Student discovery remains at `/student/find-tutors` inside the workspace shell, with `/find-tutors` public. The Brevo SMTP IP-block issue is resolved, and signup confirmation and password recovery were owner-confirmed working end-to-end on 2026-12-27 (resend was not separately reported). The public Cloudflare Workers development deployment is live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev` (redeployed 2026-12-27 with this UI; Auth Site URL/redirect allowlist verified). Reconnect stress testing, load testing, backups, monitoring, production Supabase, and a custom domain remain pending. See [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md) for environment state. The `ui-clean-up` work (merged to `main` and deployed to the development Worker on 2026-12-27) consolidates below-desktop workspace navigation into the main header Sheet (the separate inline workspace bar and its second menu trigger are removed) and trims redundant marketing bullets, technical badges/subtitles, notice boxes, duplicate hints, and the tutor "After registration" checklist from `/forgot-password`, `/register`, `/register/student`, and `/register/tutor`; all forms, validation, error handling, and the desktop `lg`+ sidebar remain. See [`PROJECT_GUIDE.md`](PROJECT_GUIDE.md) for the detailed implementation and decision rationale.
**Source of truth:** `Plan.md` (Project Master Prompt)  
**Product:** Online and in-person tutoring marketplace  
**Frontend:** React + Vite + TypeScript + Tailwind CSS + Motion + shadcn/ui  
**Backend:** Supabase (Auth, PostgreSQL, Realtime, Storage, Edge Functions)  
**Hosting:** Cloudflare Workers static assets (`tutor-connect-2-0-0`) are live for development at `https://tutor-connect-2-0-0.dip-nep123.workers.dev` (redeployed 2026-12-27); production Supabase/domain pending  
**Constraint:** Free-tier first; no mandatory paid services during initial development

---

## 1. Product Boundary

TutorConnect is a three-sided marketplace:

| Role | Primary jobs |
|---|---|
| Student | Discover tutors, compare services, book online or in-person sessions, message tutors, access materials, track progress, review completed sessions |
| Tutor | Build a professional profile, choose teaching modes, set independent prices and availability, accept/manage bookings, share materials, record progress, manage reviews |
| Administrator | Verify tutors, manage users and subjects, monitor bookings, moderate reviews, handle reports, view statistics, manage platform settings |

### 1.1 In scope for the initial marketplace

- Email/password authentication with verification and password recovery.
- Student and tutor onboarding.
- Tutor profiles, qualifications, certificates, subjects, education levels, teaching methods, service areas.
- Independent online and in-person pricing and availability.
- Tutor discovery with database filtering, sorting, and pagination.
- Booking lifecycle with conflict prevention, cancellation, and rescheduling.
- Student and tutor dashboards.
- Real-time one-to-one messaging with unread state and file sharing.
- Learning materials, assignments, progress records.
- Reviews and ratings.
- In-app notifications.
- Admin verification, user management, moderation, reports, settings, statistics.
- Responsive layouts for desktop, laptop, tablet, and mobile.

### 1.2 Deliberately deferred or conditional

| Item | Master-spec position | Architecture decision |
|---|---|---|
| Integrated video classroom | Section 15 says it must not be a prerequisite for the initial release; Phase 8 asks for it | Build the data model and provider abstraction now; do not block the marketplace on embedded video. Phase 8 is conditional on a provider decision. |
| Recurring bookings | Explicitly a later feature | Schema leaves room; not implemented in MVP. |
| Payment processing | No payment gateway is specified; prices are recorded but no checkout is described | Offline/agreed payment only. No payment table or gateway. |
| Email/push notifications | In-app first; email/push later if free infrastructure is available | In-app notifications in MVP. Transactional auth emails via Supabase. Optional email later. |
| Group classes | “Maximum students per session, if group classes are supported” is conditional | Store the setting, but MVP enforces one student per booking. Group booking needs its own pricing/capacity rules before enabling. |
| Native mobile apps | Not required | Responsive web only. |

---

## 2. Architecture Principles

1. **Supabase is the backend.** No custom ASP.NET/Node API server. Reads and simple writes use the Supabase JavaScript client + RLS. Multi-row workflows use PostgreSQL RPC functions.
2. **The database is the security boundary.** Frontend filtering is never trusted. Every table has RLS. Privileged workflows validate the caller, the role, and the data transition inside PostgreSQL.
3. **Transactions for booking, reviews, and admin actions.** Supabase JS cannot safely orchestrate multi-table transactions. These workflows are `security definer` RPCs with explicit `auth.uid()` checks and a locked `search_path`.
4. **Feature-oriented frontend.** Each domain owns its API calls, hooks, schemas, components, and types. Pages compose features; they do not contain business logic.
5. **Server state vs UI state.** TanStack Query owns all Supabase data. Zustand owns only ephemeral UI state (mobile navigation, compare tray, filter drawer). React Hook Form + Zod own forms.
6. **Free-tier first.** No service is introduced unless it has a viable free path. Paid triggers are documented in `docs/SERVICE_LIMITS.md`.
7. **No fabricated content.** No fake tutors, reviews, testimonials, or statistics. Empty states are designed honestly.
8. **Accessibility and performance are requirements.** Reduced motion, keyboard access, semantic structure, lazy routes, image discipline, and query discipline are part of “done.”

---

## 3. System Context

```mermaid
flowchart TB
  subgraph Browser["User's browser"]
    SPA["React SPA<br/>Vite + TypeScript<br/>Tailwind + shadcn/ui + Motion"]
  end

  subgraph Edge["Cloudflare Pages (free tier)"]
    CDN["Static asset CDN<br/>SPA fallback + security headers"]
  end

  subgraph Supabase["Supabase project"]
    AUTH["Supabase Auth<br/>email/password, verification, recovery"]
    API["PostgREST Data API<br/>RLS-enforced"]
    RT["Realtime<br/>messages + notifications"]
    STORAGE["Storage<br/>avatars, certificates, materials, attachments"]
    FUNC["Edge Functions<br/>privileged/3rd-party only"]
    DB[("PostgreSQL<br/>tables, views, RPCs, triggers")]
    AUTH --> DB
    API --> DB
    RT --> DB
    FUNC --> DB
  end

  subgraph External["Optional external services"]
    SMTP["Custom SMTP<br/>Resend / Brevo free tier"]
    VIDEO["Future video provider<br/>Jitsi / LiveKit abstraction"]
    EMAIL["Future email notifications"]
  end

  SPA -->|HTTPS| CDN
  SPA -->|Auth SDK| AUTH
  SPA -->|supabase-js| API
  SPA -->|WebSocket| RT
  SPA -->|signed URLs / uploads| STORAGE
  SPA -->|invoke| FUNC
  AUTH -.->|verification / recovery| SMTP
  FUNC -.->|transactional email| EMAIL
  FUNC -.->|meeting creation| VIDEO
  GitHub["GitHub repository"] -->|build & deploy| CDN
```

### 3.1 Trust boundaries

- **Public browser:** holds only the Supabase URL and publishable key. These are safe to expose because RLS governs access.
- **Authenticated browser:** carries a user JWT. The JWT identifies the user; it does not grant privileges beyond RLS and RPC checks.
- **Secret boundary:** Supabase secret key, SMTP API key, and future video-provider credentials exist only in Edge Function secrets, local admin scripts, or CI secret storage. They never enter a `VITE_*` variable.
- **Database boundary:** RLS and `security definer` functions are authoritative. Admin checks query a protected role table, not a user-editable profile field.

---

## 4. Frontend Architecture

### 4.1 Stack responsibilities

| Concern | Choice | Responsibility |
|---|---|---|
| Build | Vite | Fast dev server, code splitting, production bundle |
| UI | React 19 + TypeScript | Component model, type safety |
| Styling | Tailwind CSS v4 | Design tokens, responsive utilities |
| Components | shadcn/ui + Radix | Accessible primitives owned in-repo |
| Animation | Motion (`motion/react`) | Entrance, hover, page and hero motion |
| Routing | React Router | Public/protected routes, lazy loading |
| Server state | TanStack Query | Caching, retries, infinite queries, invalidation |
| UI state | Zustand | Mobile nav, filter drawer, compare tray |
| Forms | React Hook Form + Zod | Validation and accessible errors |
| Icons | Lucide React | Consistent icon set |
| Backend client | `@supabase/supabase-js` | Auth, PostgREST, Realtime, Storage, Functions |

### 4.2 Layers

```text
pages/          route-level composition only
  ↓
features/       domain logic: api, hooks, schemas, components, types
  ↓
components/     shared visual components (ui/, layout/, tutors/, booking/, feedback/)
  ↓
lib/            supabase client, formatting, validation, utilities
```

Rules:

- A page may import multiple features. A feature must not import a page.
- A feature may import shared components and `lib`. A shared component must not import a feature.
- Supabase calls live in `features/*/api.ts` or `lib/supabase/*`, never directly in JSX.
- Query keys live beside the feature API; invalidation is explicit.
- Zod schemas are the single source of form types via `z.infer`.

### 4.3 Route map

| Route | Access | Phase |
|---|---|---|
| `/` | Public | 1 |
| `/find-tutors` | Public directory; signed-in students are redirected to their workspace directory | 3 |
| `/student/find-tutors` | Student; dashboard shell, sidebar, and header tutor search (`?q=`) | 3, 5 |
| `/tutor/students` | Tutor; optional `?q=` filters the tutor's students by name or city | 4–5 |
| `/tutors/:tutorId` | Public for verified tutors | 3 |
| `/how-it-works`, `/become-a-tutor`, `/about`, `/contact` | Public | 1 |
| `/terms`, `/privacy`, `/design-system` | Public | 1 |
| `/account` | Authenticated | 2 |
| `/login`, `/register`, `/register/student`, `/register/tutor` | Guest-only | 2 |
| `/forgot-password`, `/reset-password`, `/verify-email` | Public auth flows | 2 |
| `/student` | Student dashboard | 5 |
| `/student/onboarding` | Student | 2 |
| `/student/book/:tutorId` | Student | 4 |
| `/student/bookings`, `/student/favourites` | Student | 4–5 |
| `/student/materials`, `/student/assignments`, `/student/progress` | Student | 5–7 |
| `/tutor` | Tutor dashboard | 5 |
| `/tutor/onboarding`, `/tutor/profile` | Tutor | 2–3 |
| `/tutor/availability`, `/tutor/bookings`, `/tutor/students` | Tutor | 4–5 |
| `/tutor/materials`, `/tutor/assignments`, `/tutor/progress`, `/tutor/reviews` | Tutor | 6–7 |
| `/tutor/payments` | Tutor; informational payout guidance only | 5 |
| `/admin` | Admin dashboard | 9 |
| `/admin/verifications`, `/admin/users`, `/admin/subjects`, `/admin/bookings` | Admin | 9 |
| `/admin/reviews`, `/admin/reports`, `/admin/stats`, `/admin/settings`, `/admin/audit`, `/admin/security` | Admin | 9 |
| `/messages`, `/notifications`, `/settings` | Authenticated workspace | 5–6 |
| `/classroom/:bookingId` | Authenticated booking participant | 8 |
| `*` | Public 404 | 1 |

Workspace layout: `DashboardLayout` renders the role navigation in a sticky sidebar at `lg` (1024 px) and wider, alongside the role/profile card. Below `lg`, there is no separate inline workspace bar: the main header's **Open navigation menu** button (outlined rounded-xl Button) opens one adaptive right-hand Sheet. Guests see the public `Mobile navigation` links and Create account / Log in actions; signed-in users see the role label and description (from `config/workspace.ts`) plus the full role navigation from `components/layout/workspace-nav.tsx` (the same `DashboardNav` used by the sidebar, or `AdminNav` for admins) and Dashboard / Log out actions. Selecting a link calls `onNavigate` to close the Sheet; the route-change effect also closes it. `SiteHeader` shows the public marketing nav to signed-out desktop visitors; signed-in desktop visitors see a role-specific search form (student → tutor discovery, tutor → their students, admin → user accounts) plus Dashboard / Log out. Each search navigates to the role's route with a `?q=` query parameter that the destination filters on. The old `workspaceNav` config, the workspace-bar Sheet, and its open state were removed when the two small-screen navigation entry points were merged.

### 4.4 Authentication and route guards

- `AuthProvider` owns the Supabase session, the current profile, and the role.
- On mount, it calls `supabase.auth.getSession()` and subscribes to `onAuthStateChange`.
- The role comes from `public.user_roles`, never from `user_metadata`.
- `RequireAuth` redirects unauthenticated users to `/login?redirectTo=<encoded-path>` and sends unverified or inactive accounts to honest holding states.
- `GuestOnly` keeps signed-in users out of the login and registration pages.
- `RequireRole` protects role-specific dashboards, and onboarding routes guide incomplete accounts.
- Admin routes are protected in the UI **and** by RLS/RPC. UI guards are UX, not security.
- After email verification, the account shell shows real profile data and role-specific onboarding state.
- Cross-device verification: while a sign-up is awaiting confirmation, the original tab stores `{ email, userId }` in tab-scoped `sessionStorage` and polls `public.email_verification_status(userId)` every 5 seconds and on focus/visibility. A signed-in unconfirmed tab instead calls `supabase.auth.getUser()` via `refreshUser()`. When confirmation arrives, the tab clears pending state and offers **Continue to log in** with the email prefilled (or continues to the account when signed in), without a page reload.

### 4.5 Server state

Suggested query keys:

```ts
["session"]
["profile", userId]
["tutor-search", filters]
["tutor", tutorId]
["tutor-reviews", tutorId, page]
["availability", tutorId, mode]
["bookings", role, filters]
["booking", bookingId]
["conversations"]
["messages", conversationId]
["notifications", userId]
["favourites", studentId]
["materials", tutorId]
["progress", studentId]
["admin", "users", filters]
["admin", "tutors", status]
```

Defaults:

- `staleTime`: 30s for lists, 5 minutes for catalog data.
- `retry`: 1 for reads, 0 for mutations.
- `refetchOnWindowFocus`: true for dashboards and messages; false for checkout-like booking mutations.
- Infinite queries for tutor search and message history.
- Optimistic updates only for favourites, notification read state, and message send. Roll back on error.

### 4.6 UI state

Zustand stores:

- `useUiStore`: mobile navigation open, active modal, reduced-motion preference (mirrors media query).
- `useCompareStore`: up to 3 tutor IDs for the optional comparison tray.
- `useFilterStore`: tutor directory filter draft, only if URL state is insufficient.

Filters and pagination should live in the URL (`useSearchParams`) so results are shareable and back/forward works.

### 4.7 Forms and validation

- React Hook Form with Zod resolver.
- Shared Zod primitives in `src/lib/validation/common.ts`:
  - email, password, phone, name, URL, money, duration, timezone, file metadata.
- Client validation improves UX. Database constraints and RPC checks are authoritative.
- Every form has: label, description where useful, inline error, disabled/pending state, success feedback, and server-error mapping.
- Destructive actions require an alert dialog with explicit confirmation.

### 4.8 Design system

The full token and component specification is in `docs/DESIGN_SYSTEM.md`. Summary:

- **Palette:** deep purple, lavender, electric cyan/blue, white/light lavender, deep navy, dark neutral text, green/amber/red status colors.
- **Type:** Plus Jakarta Sans for display/headings; Inter for body/UI.
- **Shape:** pill buttons; 20–28px cards; 12–16px inputs.
- **Motion:** purposeful entrance and hover motion; `prefers-reduced-motion` respected globally.
- **Layout:** marketing pages are expressive; dashboards, directory, booking, messaging, and admin are clean and practical.

### 4.9 Feedback states

Every async surface must implement:

- Loading: skeletons that match final layout, not spinners for whole pages.
- Empty: explanation + useful next action, never fabricated data.
- Error: human-readable message + retry.
- Success: toast/inline confirmation; no silent success.
- Unauthorized: clear explanation + sign-in or role-appropriate link.
- Offline/network: retry and cached-data indication where practical.

### 4.10 Accessibility

- Semantic landmarks, heading order, labels, and `aria-describedby` for errors.
- Keyboard-operable dialogs, sheets, menus, tabs, and custom controls from Radix.
- Visible focus ring using the brand ring token.
- Minimum 4.5:1 contrast for body text.
- `prefers-reduced-motion` disables non-essential transforms and parallax.
- Skip-to-content link.
- Touch targets ≥ 44px.
- No color-only status indicators; pair color with text/icon.

### 4.11 Performance

- Route-level lazy loading with a shared page fallback.
- `LazyMotion`/`m` where practical to keep Motion bundle lean.
- Optimise images: client-side compression for avatars, responsive `srcset` for static assets.
- Avoid loading all tutors: database pagination + infinite query.
- Avoid N+1 queries: aggregate tutor cards through an RPC/view.
- Keep the landing page static and fast; no blocking third-party scripts.
- Cloudflare Pages caching for immutable assets.

### 4.12 SEO and metadata

- SPA limitations acknowledged: social crawlers may not render client-side meta tags.
- Each page sets title/description through a small `useDocumentMeta` hook.
- Public tutor profiles can later be prerendered if SEO becomes a requirement.
- `robots.txt`, `sitemap.xml` (static for marketing pages), canonical URLs.

---

## 5. Backend Architecture

### 5.1 Supabase services

| Service | Use | Guardrail |
|---|---|---|
| Auth | Email/password, verification, recovery, session refresh | Enable email confirmation; configure Site URL + redirect allowlist; custom SMTP recommended |
| PostgreSQL | Source of truth | Migrations; RLS on every table; indexes; constraints |
| PostgREST | Simple reads and safe writes | RLS + column grants; no secret key in browser |
| Realtime | Messages, notifications, conversation updates | RLS on `realtime.messages` if using broadcast; filter subscriptions; clean up channels |
| Storage | Avatars, certificates, materials, attachments | Private buckets by default; size/MIME limits; path-scoped policies |
| Edge Functions | Secrets, email, future video, scheduled cleanup | Verify caller JWT; service key only inside function; never trust client input |
| On-demand RPCs | Lazy pending-booking expiry, upcoming-session reminders | Expired rows transition before booking mutations; reminders are generated for the signed-in user |
| pg_trgm / FTS | Tutor name/subject search | Indexed `ILIKE`/trigram; no external search service |

### 5.2 Data access strategy

| Operation | Approach |
|---|---|
| Public catalog reads (subjects, levels, verified tutor cards, reviews) | PostgREST select with RLS |
| Owner profile reads/writes | PostgREST with RLS + column grants |
| Tutor search with filters/pagination | `search_tutors(...)` RPC, `security invoker` |
| Booking create/respond/cancel/reschedule/complete | `security definer` RPC with explicit caller checks |
| Review submission | `submit_review(...)` RPC + unique booking constraint |
| Messaging send | PostgREST insert with participant RLS; trigger updates conversation metadata and notification |
| Conversation creation | `get_or_create_conversation(...)` RPC |
| Admin verification/status/moderation | `security definer` RPC + `admin_actions` audit |
| File access | Storage RLS + short-lived signed URLs |
| Notifications | DB triggers/RPC insert; Realtime subscription; recipient-only RLS |

### 5.3 Why RPCs are required

Supabase JS is a REST/WebSocket client; it does not expose multi-statement transactions. The following must be atomic:

- Booking + participant rows + event row + notification.
- Accept/reject/cancel/reschedule + status history + notification.
- Review + tutor aggregate update.
- Admin action + target update + audit row.

These are implemented as PostgreSQL functions. Each function:

1. Uses `security definer` only when it needs to write rows the caller cannot write directly.
2. Sets `search_path = ''` and schema-qualifies every object.
3. Checks `auth.uid()`, role, ownership, and state transition.
4. Relies on constraints (unique, exclusion, check) as a second line of defense.
5. Writes an audit/event row where required.
6. Returns only the data the caller needs.

### 5.4 Booking conflict prevention

The database uses a GiST exclusion constraint over `tstzrange(starts_at, ends_at, '[)')` for active statuses (`pending`, `accepted`, `rescheduled`), separately for the tutor and the student. This prevents double-booking even under concurrent requests. The RPC additionally validates:

- Tutor is verified, published, and active.
- Teaching mode is enabled and belongs to the tutor.
- Subject is offered by the tutor at the requested education level.
- Requested time is in the future and within the tutor's recurring availability in the tutor's timezone.
- The slot does not overlap `tutor_unavailability`.
- Duration is allowed by the mode.
- Price is calculated server-side from the current mode rate; the client cannot submit a price.
- The agreed rate, currency, mode, subject name snapshot, and total are stored on the booking.

### 5.5 Realtime model

- `messages`: subscribe to `postgres_changes` inserts filtered by `conversation_id`; RLS limits rows to participants.
- `conversations`: subscribe to updates for the participant's conversation list.
- `notifications`: subscribe to inserts for `user_id = auth.uid()`.
- Presence/typing is optional and not required for MVP.
- Each hook unsubscribes on unmount; no duplicate channels under React Strict Mode.
- Fallback: TanStack Query refetch on focus if a socket drops.

### 5.6 Storage buckets

| Bucket | Public | Max size | MIME allowlist | Access |
|---|---|---|---|---|
| `avatars` | Yes (read) | 2 MB | JPEG, PNG, WebP | Owner writes own folder; public read |
| `certificates` | No | 10 MB | PDF, JPEG, PNG | Owner uploads; owner + admin read |
| `materials` | No | 25 MB | PDF, DOCX, PPTX, TXT, JPEG, PNG | Tutor owner; students with explicit/shared access |
| `message-attachments` | No | 10 MB | JPEG, PNG, WebP, PDF | Conversation participants |
| `assignment-submissions` | No | 20 MB | PDF, DOCX, TXT, images | Student owner; tutor of assignment; admin |

Storage object paths are scoped by owner/entity, e.g. `avatars/{userId}/avatar.webp`, `materials/{tutorId}/{materialId}/{filename}`. RLS policies parse `storage.foldername(name)` and verify ownership or booking access.

### 5.7 Notifications

- `notifications` rows are created by triggers/RPCs for booking events, new messages, upcoming sessions, and reviews.
- A partial unique index on `(user_id, dedupe_key) WHERE dedupe_key IS NOT NULL AND read_at IS NULL` prevents notification spam.
- Realtime subscription updates the bell badge.
- Upcoming-session reminders are generated on demand for the signed-in participant and deduplicated; no scheduled reminder job is configured.
- Booking creation, rescheduling, and response paths lazily cancel expired pending requests before conflict checks, so stale requests stop blocking slots. `public.expire_pending_bookings()` remains a service-role-only maintenance RPC; no cron schedule is configured.

### 5.8 Search architecture

`search_tutors` is a `security invoker` SQL function returning a paginated set of tutor cards. It:

- Joins `tutor_profiles`, `profiles`, `tutor_stats`, `teaching_modes`, `tutor_subjects`, `subjects`, `education_levels`, and `tutor_availability`.
- Filters to active, verified, published tutors.
- Uses `pg_trgm` indexes on tutor name, headline, and bio; subject name matching uses the same index.
- Applies subject, level, mode, price, experience, rating, location, and availability filters.
- Sorts by rating, price, experience, or newest with a stable tie-breaker.
- Returns `total_count` via a window function and a page of cards.
- Returns only safe public fields (no phone, no address, no admin notes).

Price semantics (proposed, needs confirmation): when a mode filter is selected, price filters/sorts use that mode's rate; when no mode is selected, the minimum enabled rate is used. The UI states which price is being compared.

Availability semantics (proposed): filter by weekday and optional local time window; matching is performed in the tutor's timezone. The student sees slots converted to their own timezone.

### 5.9 Admin architecture

- Admin identity is a row in `public.user_roles` with `role = 'admin'`.
- `private.is_admin()` is a `security definer` function used by RLS and RPCs.
- No user can insert/update/delete `user_roles`; admin bootstrap is a local script using the Supabase secret key, or a manual SQL/dashboard action.
- Admin actions are written to `admin_actions` (actor, action, target, metadata, timestamp).
- Admin RPCs validate the target state and prevent self-lockout (cannot remove the last admin, cannot suspend self).
- Admin cannot read private messages by default. Reported-message content is attached by the reporter or reviewed through an explicit, audited moderation path.

---

## 6. Domain Modules

| Module | Frontend feature | Core tables | Key RPCs | Phase |
|---|---|---|---|---|
| Auth | `src/components/auth`, `src/providers/auth-provider.tsx`, `src/lib/supabase` | `profiles`, `user_roles`, `profile_contacts` | trigger on `auth.users`; onboarding RPC in Phase 3 | 2 |
| Student profile | `features/profiles` | `student_profiles`, `education_levels` | — | 2 / 5 |
| Tutor profile | `features/tutors` | `tutor_profiles`, `tutor_qualifications`, `tutor_certificates` | `submit_tutor_verification`, `publish_tutor_profile` | 3 |
| Catalog | `features/catalog` | `subject_categories`, `subjects`, `education_levels` | admin CRUD | 3 / 9 |
| Teaching modes | `features/teaching-modes` | `teaching_modes`, `tutor_service_areas` | — | 3 |
| Availability | `features/availability` | `tutor_availability`, `tutor_unavailability` | — | 4 |
| Discovery | `features/discovery` | search RPC, `tutor_stats`, `favourites` | `search_tutors` | 3 |
| Bookings | `features/bookings` | `bookings`, `booking_participants`, `booking_events`, `booking_reschedule_requests` | `create_booking`, `respond_to_booking`, `cancel_booking`, `reschedule_booking`, `complete_booking` | 4 |
| Messaging | `features/messaging` | `conversations`, `conversation_participants`, `messages` | `get_or_create_conversation`, `mark_conversation_read` | 6 |
| Classroom | `features/classrooms` | `classrooms` | `create_classroom` (future) | 8 |
| Materials | `features/materials` | `learning_materials`, `student_materials` | — | 7 |
| Progress | `features/progress` | `progress_records`, `assignments`, `assignment_submissions` | — | 7 |
| Reviews | `features/reviews` | `reviews`, `tutor_stats` | `submit_review` | 7 |
| Notifications | `features/notifications` | `notifications` | `mark_notification_read` | 5 |
| Admin | `features/admin` | all + `reports`, `admin_actions`, `platform_settings` | `admin_*` RPCs | 9 |

---

## 7. Critical Workflows

### 7.1 Registration and onboarding

1. User chooses Student or Tutor registration.
2. `supabase.auth.signUp` with email/password and `options.data.requested_role` limited to `student` or `tutor`. The value is only a request; the database trigger clamps anything else to `student`, and admin is never accepted from metadata.
3. A database trigger creates `profiles`, `user_roles`, `profile_contacts`, and the matching `student_profiles` or `tutor_profiles` row.
4. Email confirmation is required before protected actions.
5. Student onboarding collects education level and learning goals.
6. Tutor onboarding collects headline, bio, qualifications, subjects, levels, teaching modes, prices, service areas, and availability.
7. Tutor submits for verification. Admin verifies/rejects. Only verified + published tutors appear in search.

### 7.2 Tutor publishing

1. Tutor completes required profile fields; `profile_completion_pct` is recalculated by trigger.
2. Tutor submits verification (`tutor_verification.status = pending`).
3. Admin reviews qualifications/certificates and approves or rejects with a reason.
4. Tutor publishes the profile (`is_published = true`). Publishing requires `verification_status = verified`.
5. Search RPC only returns `verified + published + active` tutors.

### 7.3 Search and tutor detail

1. Student enters query/filters; state is written to URL.
2. `search_tutors` returns paginated cards with subjects, modes, prices, rating, experience, and availability summary.
3. Student opens a public tutor detail page.
4. Detail page shows bio, qualifications (certificate files are private), subjects/levels, modes, prices, service areas, availability, visible reviews, and booking CTA.
5. Booking CTA prompts login if needed.

### 7.4 Booking creation

1. Student selects mode, subject, education level, date, time, duration, and location arrangement.
2. UI calls `create_booking(...)` with IDs and requested times; never with a price.
3. RPC validates role, tutor state, mode, subject/level, availability, unavailability, duration, and conflicts.
4. RPC calculates the price and inserts booking + participants + event + notification.
5. Exclusion constraints guarantee no overlapping active booking.
6. Tutor receives an in-app notification and sees the request in the dashboard.
7. Student sees `pending`.

### 7.5 Booking lifecycle

```text
pending ──accept──> accepted ──complete──> completed
   │                   │
   ├──reject──> rejected
   ├──cancel──> cancelled
   └──reschedule request──> accepted/rescheduled
```

- Student can cancel pending/accepted.
- Tutor can accept/reject pending.
- Tutor can mark accepted/rescheduled as completed after the session.
- Reschedule is a request/response flow; accepted reschedule updates the booking time and writes history.
- Only the tutor can complete.
- Only completed bookings can be reviewed.
- All transitions write `booking_events` and notify the other participant.

### 7.6 Messaging

1. Student starts a conversation from a tutor profile or accepted booking.
2. `get_or_create_conversation` creates one conversation per student-tutor pair.
3. Messages insert through RLS (participant only). A trigger updates `last_message_at`, preview, and creates a deduped notification.
4. Realtime delivers inserts; unread count is computed from `conversation_participants.last_read_at`.
5. Opening a conversation calls `mark_conversation_read`.
6. Attachments upload to the private bucket; a signed URL is generated for display.

### 7.7 Reviews

1. Student opens a completed booking.
2. `submit_review` verifies participant, completed status, and no existing review.
3. Review insert triggers `tutor_stats` recalculation (average + count, excluding hidden reviews).
4. Reviews display publicly when `moderation_status = 'visible'`.
5. Admin can hide/restore reviews; aggregate recalculates.

### 7.8 Materials and progress

1. Tutor uploads material to `materials` bucket and creates `learning_materials`.
2. Material visibility is `private` (tutor only), `students` (students with an accepted/completed booking), or `specific` (rows in `student_materials`).
3. Student sees materials they can access; signed URLs expire.
4. Tutor records progress and assignments for their students.
5. Student reads own progress/submissions.

### 7.9 Admin

1. Admin dashboard reads counts and queues via RPCs/views.
2. Tutor verification updates `tutor_profiles.verification_status`, `tutor_verification`, and `admin_actions`.
3. User suspension sets `profiles.account_status`; RLS policies and booking/classroom mutation guards check `private.is_active()`. There is no Supabase Auth ban Edge Function; suspension enforcement is database-side.
4. Reports are queued, reviewed, resolved, or dismissed; admin actions are audited.
5. Subject/category/level management uses CRUD RPCs with validation.

---

## 8. Security Architecture

Full detail is in `docs/SECURITY.md`. Summary:

- RLS enabled on every table in `public`.
- Default deny; explicit policies for `anon`, `authenticated`, and admin.
- `user_roles` is the only source of role truth; no user writes.
- Column-level grants protect fields such as `account_status`, `verification_status`, `is_published`, `average_rating`, and `review_count`.
- All booking/review/admin transitions go through RPCs.
- Zod on the client; CHECK constraints, unique indexes, foreign keys, and exclusion constraints in the database.
- Storage buckets are private by default; public only for avatars.
- Secret keys exist only in Edge Functions/local scripts; `.env.example` contains no secrets.
- CSP, HSTS, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy via Cloudflare `_headers`.
- User-generated text is rendered as text, not HTML. If Markdown is added later, sanitize it.

---

## 9. Environments and Deployment

### 9.1 Environments

| Environment | Frontend | Backend | Data |
|---|---|---|---|
| Local | `npm run dev` (`localhost:5173`) | Hosted Supabase dev project (Docker unavailable on this machine) | Seed/demo data only |
| Preview | Cloudflare Pages preview | Same Supabase dev project | Isolated test accounts; avoid destructive tests |
| Production | Cloudflare Pages production | Supabase production project | Real data; migrations applied via CLI |

Supabase Free allows two active projects: use one for development/demo and one for production if needed. Free projects pause after one week of inactivity; schedule a weekly health ping or keep the project active during evaluation.

### 9.2 Environment variables

```bash
# Browser-safe
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
VITE_APP_URL=http://localhost:5173

# Local admin scripts only (never VITE_*, never committed)
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
```

Legacy projects may use `VITE_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`; new projects should use publishable/secret keys. Supabase is deprecating the legacy keys in early 2027.

### 9.3 Migrations

- `supabase/migrations/*.sql` are the schema history.
- Apply with `npx supabase db push` against a linked project.
- Generate TypeScript types with `npx supabase gen types typescript --linked > src/types/database.types.ts`.
- Never edit production schema in the dashboard without a matching migration.
- Migration order: extensions → enums → helper schemas/functions → core tables → catalogs → marketplace → bookings → messaging → learning → admin → indexes/constraints → RLS → grants → triggers → seed.

### 9.4 Cloudflare Pages

- Build command: `npm run build`
- Output directory: `dist`
- SPA fallback: `public/_redirects` with `/* /index.html 200`
- Security headers: `public/_headers`
- Environment variables set in Cloudflare dashboard for production and preview.
- Supabase Auth Site URL: production Pages URL; redirect allowlist includes localhost, preview wildcard, and production domain.

### 9.5 Rollback

- Frontend: Cloudflare deployment rollback to the previous build.
- Database: forward-only migrations; destructive changes require a backup/export first.
- Free tier has no automatic backups; run a scheduled `pg_dump` to a free object store or local encrypted storage.

---

## 10. Observability and Testing

### 10.1 Observability

- Supabase logs (1 day on Free; 7 days on Pro).
- Browser error boundary reports to console in development; Sentry free tier optional.
- Web Vitals via Cloudflare Analytics or a lightweight client beacon.
- Database health: `pg_stat_statements` if enabled; slow query review.
- Auth events: Supabase Auth logs; admin action audit table.

### 10.2 Testing strategy

| Layer | Tool | Scope |
|---|---|---|
| Unit | Vitest | formatters, Zod schemas, state transitions, utility functions |
| Component | Vitest + React Testing Library | forms, empty/error/loading states, navigation |
| Integration | Vitest + Supabase test project | RPCs, RLS allow/deny, booking conflicts |
| E2E | Playwright | register → onboard → verify → search → book → accept → message → complete → review |
| Security | SQL test scripts / pgTAP | every table: anon/student/tutor/admin/owner/non-owner |
| Manual | Browser matrix | desktop, tablet, mobile, keyboard, reduced motion |

Definition of done for every phase: build passes, typecheck passes, lint passes, relevant tests pass, RLS tests pass, responsive check passes, no unhandled errors, and docs/task list updated.

---

## 11. Conflicts and Missing Requirements

See `docs/DECISIONS_AND_GAPS.md` for the full list and proposed resolutions. The highest-impact items:

1. **Classroom scope conflict:** Section 15 says no embedded classroom is required for the initial release; Phase 8 asks for one. Proposed: external meeting links + provider abstraction in MVP; Phase 8 conditional.
2. **Free-tier limits vs feature depth:** 1 GB storage, 500 MB database, 200 realtime connections, no free backups, and paused projects. Proposed: strict file limits, external links for large files, scheduled exports, Resend/Brevo SMTP.
3. **Tutor visibility:** verification status, publication, and profile completeness are separate concepts. Proposed: search requires verified + published + complete + active.
4. **Group classes:** conditional in the spec; proposed 1:1 MVP with schema room for groups.
5. **Payments:** no gateway specified; proposed offline settlement, no payment module.
6. **Location:** no geocoding provider specified; proposed city/area text + optional coordinates; no paid maps.
7. **Rescheduling:** `rescheduled` is a status but the request/response model is unspecified. Proposed dedicated request table + history.
8. **Testimonials:** spec forbids fabrication but does not define a testimonial source. Proposed featured genuine reviews, hidden until available.
9. **Compare feature:** “compare qualifications” has no dedicated UI/table. Proposed optional compare tray in Phase 3.
10. **Admin bootstrap:** no first-admin workflow. Proposed local secret-key script + audited role table.

---

## 12. Requirement Traceability

Every section of `Plan.md` is mapped to a phase and acceptance criteria in `docs/IMPLEMENTATION_PLAN.md`. No master-spec feature is intentionally removed. Conditional/future items are explicitly marked rather than silently dropped.
