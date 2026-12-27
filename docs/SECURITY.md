# TutorConnect — Supabase Configuration and Security Plan

**Scope:** Authentication configuration, API keys, database grants, Row Level Security, storage policies, RPC security, Edge Functions, admin protection, validation, and deployment checklist.  
**Rule:** Security is enforced in PostgreSQL and Storage, not by hiding UI controls.

**Implementation status (2026-12-26):** The linked development project `tutorconnect-dev` is migrated through `20261224000100`; the review security, booking, email-verification-status, and Review 3 follow-up migrations are applied. On 2026-12-26, `npm run qa:live` passed 10/10 flows, including anonymous private-data denials, role-scoped marketplace and booking workflows, and realtime messaging; `npm run e2e` passed 66 tests with 10 intentional skips, including the isolated browser booking → accept → complete → review journey, role-search and workspace-menu checks, `/register` fit/centering, and automatic verification refresh after another device confirms the address. Remote schema lint reports no errors and one pre-existing unused-variable warning. The full RLS negative-test matrix is still incomplete, so do not treat these results as exhaustive security certification. The public Cloudflare Workers development deployment is live at `https://tutor-connect-2-0-0.dip-nep123.workers.dev` (redeployed 2026-12-27) with Auth `site_url`/redirect allowlist verified for that host. Local `npm run check` passes with 89 unit tests across 23 files (lint warnings only); database verification is recorded separately below. The `admin-create-account` Edge Function is deployed, six confirmed demo accounts remain in development with credentials in git-ignored `.env.demo`, and the owner confirmed on 2026-12-27 that signup confirmation and password recovery work end-to-end (emails delivered and links worked); resend delivery, reconnect behavior, rate limits, backups, monitoring, production Supabase, and production hardening remain outstanding. The executable source is in [`supabase/migrations`](../supabase/migrations) and [`supabase/functions/admin-create-account`](../supabase/functions/admin-create-account); [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md) records the current applied migration boundary.

---

## 1. Supabase Project Setup

### 1.1 Projects

| Environment | Supabase project | Purpose |
|---|---|---|
| Development / demo | `tutorconnect-dev` (linked; migrations applied) | Local development, seed data, RLS tests, preview builds |
| Production | Not created (development only) | Real users, real data, restricted access |

Supabase Free permits two active projects. Free projects pause after one week of inactivity. Keep the demo project active during evaluation and document the restore step. This workspace has no production project, and no production data or production SLA is claimed.

### 1.2 Authentication settings

- Enable **Email** provider with email/password. *(Live: enabled.)*
- Enable **Confirm email** so unverified users cannot perform protected actions. *(Live: required; `mailer_autoconfirm = false`.)*
- Set **Site URL** to the production URL. *(The development Cloudflare Worker `https://tutor-connect-2-0-0.dip-nep123.workers.dev` is live and set as the remote `site_url`; `http://localhost:5173/**` is also in the allowlist. Verified via `npx supabase config diff` on 2026-12-27.)*
- Add redirect URLs:
  - `http://localhost:5173/**`
  - `https://tutor-connect-2-0-0.dip-nep123.workers.dev/**` (development Worker — live; allowlist verified 2026-12-27)
  - `https://<production-domain>/**`
- Set JWT expiry to a short, reasonable value (e.g. 1 hour) and enable refresh-token rotation. *(Not verified in the live project.)*
- Configure password policy: minimum 8 characters, reject common/leaked passwords where available. *(Not verified.)*
- Enable Auth rate limits. *(Not audited.)*
- Use a custom SMTP sender (Resend/Brevo free tier) for reliable verification and recovery emails. Supabase’s default email service is rate-limited and not intended for production volume. *(Brevo SMTP is configured; the owner confirmed signup confirmation and password recovery delivery end-to-end on 2026-12-27. A domain-authenticated sender and resend-flow test remain production-readiness items.)*
- Customize email templates with TutorConnect branding and clear expiry/security language. *(Templates are committed as references; confirmation and recovery delivery were owner-confirmed on 2026-12-27.)*
- Disable anonymous sign-ins unless a future requirement adds guest browsing. Public tutor browsing uses `anon` read policies, not anonymous auth. *(Live: disabled.)*
- Normal sign-out uses Supabase's `local` scope so other devices stay signed in. A completed password reset explicitly uses `global` scope to revoke other sessions; the reset UI only claims revocation when that call succeeds.
- After changing the password, sign in again and verify that a previously issued session no longer works.

### 1.3 API keys

Supabase is migrating from legacy `anon`/`service_role` JWT keys to publishable/secret keys. Use the new keys for a new project.

| Key | Where it lives | Exposure |
|---|---|---|
| `sb_publishable_...` | `VITE_SUPABASE_PUBLISHABLE_KEY` | Safe in browser; RLS controls access |
| `sb_secret_...` | `SUPABASE_SECRET_KEY` in local scripts/Edge Function secrets | Never in a `VITE_*` variable, browser bundle, URL, log, or git |
| Legacy `anon` | Older projects only | Same as publishable |
| Legacy `service_role` | Older projects only | Same as secret |

Rules:

- `.env` is git-ignored; `.env.example` contains placeholders only.
- Secret keys are never prefixed with `VITE_`.
- `src/lib/supabase/client.ts` treats missing values, insecure remote URLs, `sb_secret_` keys, and legacy `service_role` JWTs as **unconfigured**, so the app disables account forms instead of shipping a privileged key.
- Separate secret keys per backend component so one leak can be rotated independently.
- Rotate any leaked key immediately and review logs.
- The publishable key is not a security control; RLS and grants are.

---

## 2. Database Roles and Grants

Supabase exposes `anon`, `authenticated`, and `service_role` Postgres roles. RLS is evaluated **after** table/column grants. A missing grant produces a permission error; a policy mismatch produces zero rows.

### 2.1 Default-deny posture

1. `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` on every table in `public`.
2. `REVOKE ALL ON ... FROM anon, authenticated;` for tables that should not be broadly accessible.
3. Grant only the operations needed by each role.
4. Use column-level grants for tables with protected columns.
5. `service_role` bypasses RLS; it is used only in trusted scripts/Edge Functions.

### 2.2 Grants applied through Phase 9

`anon`:

- `SELECT` on active `education_levels`, active `subject_categories`, active `subjects`, and public `platform_settings`.
- Column-filtered `SELECT` on `profiles` (`id`, `full_name`, `avatar_url`, `preferred_language`, `timezone`, `city`, `area`, `account_status`, `onboarding_completed_at`, `created_at`, `updated_at`). RLS further limits rows to verified tutors, so private contact data is never exposed.
- `SELECT` on `tutor_profiles`, `tutor_stats`, `tutor_qualifications`, `tutor_certificates` metadata, `tutor_subjects`, `tutor_subject_levels`, `teaching_modes`, `tutor_service_areas`, and availability tables only through the verified/public policies. Certificate **files** remain private.
- No table grant on `user_roles`, `profile_contacts`, `student_profiles`, `bookings`, `conversations`, `messages`, `notifications`, reports, audit, or other admin tables.
- `EXECUTE` on `search_tutors` and `get_tutor_profile`; both return only verified, published, complete, active tutors.

`authenticated`:

- The Phase 2 identity subset: safe profile columns, own role, own contact/student/tutor rows, and safe self-updates. RLS still limits rows.
- Later migrations add scoped grants for the tutor workspace, participant booking reads, messaging, learning materials/assignments/submissions, progress, classroom, reviews, favourites, notifications, and reports. Writes that change lifecycle state go through `SECURITY DEFINER` RPCs.
- No direct writes to roles, verification/publication columns, completion/account-status fields, or admin-only tables.

`service_role` bypasses RLS and is used only by the local admin bootstrap/trusted operators. It is never shipped to the browser.

Live checks on 2026-12-14 and 2026-12-15:

| Request | Result |
|---|---|
| Anonymous `GET /subjects`, `/education_levels` | `200`, seeded rows |
| Anonymous `POST /rpc/search_tutors` | `200`; empty until a tutor is verified and published |
| Anonymous `GET /profiles` | `200 []` (column grant + verified-tutor policy) |
| Anonymous `GET /bookings`, `/messages` | `401`, SQLSTATE `42501`, permission denied |
| Student inserting a learning material as a tutor | Denied by RLS |
| Non-participant opening a classroom | Denied |
| Student editing grade fields on a submission | Denied by trigger |
| Suspended tutor appearing in the directory | Hidden until restored |
| Realtime insert delivered to the other conversation participant | Passed |
| Private certificate/material/message/submission upload and signed URL | Passed |

The authenticated rows were exercised through the app's service layer with real confirmed accounts. The suite resets its own fixtures, uses the service role only for cleanup and one past-booking fixture, and does not assume an empty directory. Reconnect/recovery under network loss was not exercised.

### 2.3 Target grant matrix (all phases)

| Table | `anon` | `authenticated` | Notes |
|---|---|---|---|
| `profiles` | SELECT safe columns for verified, published tutors | SELECT own row + verified tutors; UPDATE safe columns for own row | Column grants exclude `account_status`, `onboarding_completed_at`, timestamps |
| `user_roles` | — | SELECT own role | No write grants |
| `profile_contacts` | — | SELECT/UPDATE own | Private |
| `student_profiles` | — | SELECT/UPDATE own | Private |
| `tutor_profiles` | SELECT verified/published | SELECT verified/published; UPDATE own safe columns | `verification_status`, `is_published`, completion are protected |
| `tutor_verification` | — | SELECT own | Admin via RPC |
| `tutor_stats` | SELECT | SELECT | Trigger/admin writes only |
| `tutor_qualifications` | SELECT for verified/published | SELECT + CRUD own | Certificates private |
| `tutor_certificates` | — | SELECT/INSERT/UPDATE own | Admin SELECT via policy |
| catalog tables | SELECT active | SELECT active | Admin writes via RPC |
| `tutor_subjects`, levels | SELECT for verified | CRUD own | — |
| `teaching_modes`, service areas, availability | SELECT for verified | CRUD own | — |
| `tutor_unavailability` | — | CRUD own | Booking RPC reads via definer |
| `bookings` and children | — | SELECT participant/admin | INSERT/UPDATE/DELETE revoked; RPC only |
| `conversations`, participants | — | SELECT participant | INSERT via RPC/trigger |
| `messages` | — | SELECT participant; INSERT sender; UPDATE read_at recipient | No hard delete |
| `classrooms` | — | SELECT participant/admin | RPC/admin writes |
| `learning_materials` | — | SELECT if `can_access_material`; CRUD owner | — |
| `student_materials` | — | SELECT student/owner; INSERT owner | — |
| `progress_records` | — | SELECT student/tutor/admin; INSERT/UPDATE tutor | — |
| `assignments` | — | SELECT assigned student/tutor; CRUD tutor | — |
| `assignment_submissions` | — | SELECT student/tutor/admin; INSERT student; UPDATE tutor grade | — |
| `reviews` | SELECT visible | SELECT visible; INSERT via RPC | Admin moderation via RPC |
| `notifications` | — | SELECT/UPDATE own | INSERT via trigger/RPC |
| `favourites` | — | CRUD own | — |
| `reports` | — | INSERT/SELECT own; admin SELECT/UPDATE | — |
| `admin_actions` | — | SELECT admin | INSERT via RPC/trigger |
| `platform_settings` | SELECT `is_public` | SELECT `is_public`; admin all | Admin write via RPC |

### 2.4 Protected columns

Column-level grants and/or triggers protect:

- `profiles.account_status`, `onboarding_completed_at`, `created_at`
- `tutor_profiles.verification_status`, `is_published`, `profile_completion_pct`, timestamps
- `tutor_stats.*`
- `bookings.status`, prices, timestamps, cancellation fields
- `reviews.moderation_status`, `is_featured`, `moderated_by`
- `notifications` insert fields
- `user_roles.*`
- `admin_actions.*`

A trigger may additionally raise an exception if a non-admin attempts to change a protected field, providing defense in depth beyond grants.

---

## 3. Helper Functions

Helper functions live in a private schema and are used by RLS policies. They are `security definer` so they can read protected tables without recursive RLS, and they set an empty `search_path`.

```sql
create schema if not exists private;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

create or replace function private.is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and account_status = 'active'
  );
$$;

create or replace function private.is_tutor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'tutor'
  );
$$;

create or replace function private.is_student()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'student'
  );
$$;

create or replace function private.is_booking_participant(p_booking_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.booking_participants
    where booking_id = p_booking_id
      and user_id = (select auth.uid())
  );
$$;

create or replace function private.can_access_conversation(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_participants
    where conversation_id = p_conversation_id
      and user_id = (select auth.uid())
  );
$$;

create or replace function private.is_verified_tutor(p_tutor_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tutor_profiles tp
    join public.profiles p on p.id = tp.user_id
    where tp.user_id = p_tutor_id
      and tp.verification_status = 'verified'
      and tp.is_published = true
      and p.account_status = 'active'
  );
$$;
```

`private.can_access_material(p_material_id)` checks owner, admin, explicit share, or a shared material for a student with an accepted/completed booking with the tutor.

Execute privileges:

```sql
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;
```

Repeat for every helper used by policies. The `anon` role only needs helpers used in public read policies; avoid granting admin helpers to `anon`.

---

## 4. Row Level Security Policies

### 4.1 Policy patterns

Use `TO authenticated` or `TO anon` explicitly, and always add `USING` plus `WITH CHECK` for writes. Avoid policies that call a table recursively; use security-definer helpers.

#### Profiles

The Phase 2 migration is intentionally stricter than this long-term example: only the owner and admins can select a profile until public tutor discovery is designed in Phase 3. The public-read policy below is the target for that later phase, not current behaviour.

```sql
alter table public.profiles enable row level security;

create policy "profiles public read active"
  on public.profiles for select
  to anon, authenticated
  using (account_status = 'active' or id = (select auth.uid()) or private.is_admin());

create policy "profiles self update"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) and private.is_active())
  with check (id = (select auth.uid()));
```

Column grants prevent changing `account_status`, so the update policy does not need a column list. A trigger also rejects protected-field changes.

#### User roles

```sql
alter table public.user_roles enable row level security;

create policy "roles self read"
  on public.user_roles for select
  to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

-- No INSERT, UPDATE, or DELETE policies for authenticated.
```

#### Tutor profiles

```sql
alter table public.tutor_profiles enable row level security;

create policy "tutor profiles public read verified"
  on public.tutor_profiles for select
  to anon, authenticated
  using (
    (verification_status = 'verified' and is_published = true)
    or user_id = (select auth.uid())
    or private.is_admin()
  );

create policy "tutor profiles self update"
  on public.tutor_profiles for update
  to authenticated
  using (user_id = (select auth.uid()) and private.is_tutor() and private.is_active())
  with check (user_id = (select auth.uid()));
```

`verification_status`, `is_published`, and `profile_completion_pct` are excluded from the `authenticated` update grant. Publication goes through `publish_tutor_profile()`, which checks verification.

#### Bookings

```sql
alter table public.bookings enable row level security;

create policy "bookings participant read"
  on public.bookings for select
  to authenticated
  using (private.is_booking_participant(id) or private.is_admin());

-- Direct writes revoked:
revoke insert, update, delete on public.bookings from authenticated;
```

All mutations are RPCs. The RPCs are granted to `authenticated` and perform their own role/participant checks.

#### Messages

```sql
alter table public.messages enable row level security;

create policy "messages participant read"
  on public.messages for select
  to authenticated
  using (private.can_access_conversation(conversation_id));

create policy "messages participant send"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and private.can_access_conversation(conversation_id)
  );

create policy "messages recipient read receipt"
  on public.messages for update
  to authenticated
  using (
    private.can_access_conversation(conversation_id)
    and sender_id <> (select auth.uid())
  )
  with check (
    private.can_access_conversation(conversation_id)
    and sender_id <> (select auth.uid())
  );
```

Grant only `UPDATE (read_at)` to `authenticated` so recipients cannot edit message content.

#### Reviews

```sql
alter table public.reviews enable row level security;

create policy "reviews visible read"
  on public.reviews for select
  to anon, authenticated
  using (moderation_status = 'visible' or student_id = (select auth.uid()) or private.is_admin());

-- No insert policy: reviews are created by submit_review().
revoke insert, update, delete on public.reviews from authenticated;
```

#### Notifications

```sql
alter table public.notifications enable row level security;

create policy "notifications own read"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "notifications own update"
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke insert, delete on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
```

#### Admin tables

```sql
alter table public.admin_actions enable row level security;

create policy "admin actions admin read"
  on public.admin_actions for select
  to authenticated
  using (private.is_admin());

revoke insert, update, delete on public.admin_actions from authenticated;
```

`reports` allows a reporter to insert/select their own report; admins can select/update all. Resolution goes through an RPC that writes `admin_actions`.

### 4.2 Important anti-patterns

- Do not use `user_metadata.role` for authorization. Users can edit metadata.
- Do not put admin checks only in React Router.
- Do not use `USING (true)` on private tables.
- Do not let tutors update verification or rating columns.
- Do not let students insert bookings directly; use the RPC so price and conflicts are validated.
- Do not expose `profile_contacts` through a public view.
- Do not allow `DELETE` on audit tables.
- Do not rely on client-side file type validation; enforce bucket MIME/size limits.

---

## 5. RPC Security

### 5.1 Function template

```sql
create or replace function public.create_booking(
  p_tutor_id uuid,
  p_teaching_mode_id uuid,
  p_subject_id uuid,
  p_education_level_id uuid,
  p_starts_at timestamptz,
  p_duration_minutes integer,
  p_location_type public.location_type,
  p_location_text text,
  p_student_notes text
)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_student public.profiles;
  v_tutor public.tutor_profiles;
  v_mode public.teaching_modes;
  v_booking public.bookings;
  v_total numeric(10,2);
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not private.is_student() or not private.is_active() then
    raise exception 'Student account required' using errcode = '42501';
  end if;

  -- validate tutor, mode, subject, availability, duration, conflicts...
  -- calculate total from v_mode.hourly_rate (never trust a client price)
  -- insert booking, participants, event, notification in one transaction
  return v_booking;
end;
$$;

revoke all on function public.create_booking(...) from public;
grant execute on function public.create_booking(...) to authenticated;
```

Rules for every privileged RPC:

1. `auth.uid()` is the only identity source.
2. Check role with `private.is_student()`, `private.is_tutor()`, or `private.is_admin()`.
3. Check `private.is_active()`.
4. Re-check ownership and participant relationships.
5. Validate current state before transition.
6. Use `FOR UPDATE` on the booking row when changing status.
7. Rely on exclusion/unique constraints.
8. Write `booking_events`/`admin_actions`.
9. Never accept prices, totals, role, verification, or status from the client.
10. Return only fields the caller may see.

#### Narrow anonymous capability: `public.email_verification_status(p_user_id uuid)`

Added by `20261221000100_email_verification_status.sql`. A user who has just signed up but not confirmed has **no session**, so the original sign-up tab cannot call `auth.getUser()`; Supabase also does not send an email for the original tab to observe. To let that tab learn when confirmation happens on another device, this `security definer` SQL function:

- sets `search_path = ''` and reads only `auth.users.email_confirmed_at` for the supplied UUID;
- returns a single boolean (`true` if `email_confirmed_at is not null`, `false` otherwise) and no profile, email, role, or credential data;
- has `execute` revoked from `public` and granted to `anon` and `authenticated` (PostgREST always runs the RPC as one of those roles), and is used only by `VerifyEmailPanel`;
- deliberately does not call `auth.uid()` because the caller is unauthenticated by design; the UUID comes from the pending sign-up response and is treated as a confirmation-status capability, not authentication. Knowing a UUID does not grant access to any account or data, and the boolean leaks only whether that UUID exists and is confirmed.

### 5.2 Booking creation checks

- `p_duration_minutes` is allowed by the mode and matches `ends_at - starts_at`.
- `starts_at` is in the future and within the booking window.
- Tutor is verified, published, active, and offers the subject/level.
- Mode is enabled and belongs to the tutor.
- The requested local time matches a recurring availability slot in the tutor's timezone.
- The slot does not overlap `tutor_unavailability`.
- No overlapping active booking exists for tutor or student (exclusion constraint is the final guard).
- In-person location arrangement is valid for the mode (travel/visit/external).
- Price = `hourly_rate * duration_minutes / 60`, rounded to 2 decimals; currency from the mode.
- Booking stores snapshots: mode, subject name, hourly rate, currency, total.

### 5.3 Status transition checks

| Action | Caller | From | To |
|---|---|---|---|
| accept | tutor | pending | accepted |
| reject | tutor | pending | rejected |
| cancel | student/tutor | pending, accepted, rescheduled | cancelled |
| request reschedule | student/tutor | accepted, rescheduled | accepted (pending request) |
| accept reschedule | other participant | accepted, rescheduled | rescheduled |
| reject reschedule | other participant | accepted, rescheduled | accepted |
| complete | tutor | accepted, rescheduled | completed |

Invalid transitions raise an exception and do not write.

---

## 6. Storage Security

### 6.1 Buckets

| Bucket | Public | Size limit | MIME types | Policy summary |
|---|---|---|---|---|
| `avatars` | Public read | 2 MB | `image/jpeg`, `image/png`, `image/webp` | Owner writes path `{uid}/*`; public read |
| `certificates` | Private | 10 MB | `application/pdf`, `image/jpeg`, `image/png` | Owner writes `{uid}/*`; owner + admin read |
| `materials` | Private | 25 MB | PDF, DOCX, PPTX, TXT, JPEG, PNG | Tutor writes `{uid}/*`; access via RLS/signed URL |
| `message-attachments` | Private | 10 MB | JPEG, PNG, WebP, PDF | Conversation participant writes/reads |
| `assignment-submissions` | Private | 20 MB | PDF, DOCX, TXT, images | Student writes own; tutor/admin read |

Configure size and MIME restrictions in the Supabase Storage bucket settings. Client validation is UX only.

### 6.2 Policy pattern for avatars

```sql
-- storage.objects is already RLS-enabled.
create policy "avatars public read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'avatars');

create policy "avatars owner insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars owner update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars owner delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
```

### 6.3 Private file access

- Private buckets require a `SELECT` policy for signed URL creation.
- Use short expiry (60–300 seconds) for certificates/materials/attachments.
- Do not store signed URLs in the database; store object paths.
- Verify material access with `private.can_access_material()` before signing.
- Admin certificate access is read-only and audited.
- Do not make `certificates` or `materials` public to simplify previews.

### 6.4 File validation

- Allowlist MIME types at the bucket.
- Enforce max size at the bucket and in the metadata table.
- Reject executables, HTML, SVG (unless sanitized), and archives.
- Generate safe object names; never trust the original filename for path construction.
- Store original filename only as metadata and render it as text.
- For images, re-encode/compress client-side before upload where practical.
- Do not render user-uploaded HTML. PDFs open in the browser’s PDF viewer or download; images use `<img>`.

---

## 7. Admin Security

1. Admin role is a row in `public.user_roles`. No user-editable field grants admin.
2. Users cannot insert/update/delete `user_roles`. Admin bootstrap uses a local script with the secret key or a manual dashboard SQL action.
3. `private.is_admin()` is used in RLS and RPCs.
4. Admin RPCs check the target and prevent self-lockout:
   - Cannot remove/suspend the last active admin.
   - Cannot suspend/delete self.
   - Cannot elevate a user to admin through the UI.
5. Every admin action writes `admin_actions` with actor, action, target, and metadata.
6. Suspension:
   - Set `profiles.account_status = 'suspended'`.
   - RLS policies and mutation guards use `private.is_active()` to block inactive accounts.
   - No Supabase Auth ban Edge Function is implemented; do not claim an Auth ban is applied.
   - Notify the user.
7. Admin cannot read private messages or certificates by default through table SELECT. Certificate access is audited; reported-message content is supplied by the reporter or reviewed through a defined moderation path.
8. Admin dashboard statistics are computed by an admin-only RPC, not by exposing aggregate views publicly.

### 7.1 Admin bootstrap script

`scripts/create-admin.mjs` (local only, never deployed):

- Reads `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optional `ADMIN_FULL_NAME` from `.env.admin` or the process environment.
- Rejects missing values, non-HTTPS project URLs, invalid emails, passwords shorter than 12 characters, and publishable keys.
- Creates a confirmed auth user or finds the existing one.
- Repairs a missing profile for users that predate the migration.
- Upserts the single `user_roles` row to `admin` and re-reads it to verify.
- Prints only the email, user ID, and role. It never prints the password or secret key.

Run it with a local `.env.admin` that is git-ignored:

```bash
cp .env.admin.example .env.admin
npm run admin:create
```

Do not run it from the browser, in CI, or as part of a deploy. Admin is never granted from signup metadata. `.env.admin`, `.env.admin.*`, `.env.local`, and every `VITE_*` variable must stay free of secret keys.

---

## 8. Input Validation

### 8.1 Client (Zod)

- Email, password, full name, phone, URL, currency, money, duration, timezone, date/time, file metadata.
- Trim strings; reject empty; enforce max lengths.
- Validate that a booking start is in the future and duration is allowed.
- Validate that a review rating is an integer 1–5.
- Validate that a message has text or an attachment, not both empty.
- Map Supabase errors to human-readable messages without leaking internals.

### 8.2 Database

- `NOT NULL`, `CHECK`, `UNIQUE`, foreign keys, exclusion constraints.
- Enum types for closed sets.
- RPC validation for cross-table rules (availability, price, state).
- Triggers for derived data and protected fields.
- `length()` checks on text fields.
- `citext` or lowercase normalization for email? Auth owns email; don’t duplicate.
- Use `timezone` validation via `pg_timezone_names` or app-level allowlist.

### 8.3 Content safety

- Render user text as text (`whitespace-pre-wrap`), not HTML.
- If Markdown is added, sanitize with a strict allowlist.
- Escape filenames when displaying.
- Validate URLs (`http`/`https` only) for intro videos and meeting links.
- Do not allow `javascript:` or `data:` URLs in user-provided links.

---

## 9. Application Security Headers

Cloudflare Pages `public/_headers`:

```text
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(self)
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.supabase.co; font-src 'self'; connect-src 'self' https://*.supabase.co wss://*.supabase.co; frame-src 'self' https://*.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

Notes:

- `style-src 'unsafe-inline'` may be required by Motion/shadcn inline styles. If possible, move to nonces via a Pages Function in a later hardening pass.
- Add the future video provider domain to `frame-src`/`connect-src` only when Phase 8 is enabled.
- Do not add `unsafe-eval`.
- Test CSP in report-only mode before enforcing.

Additional:

- `X-XSS-Protection` is obsolete; rely on CSP and output encoding.
- Set `Cache-Control: no-store` for authenticated API responses (Supabase handles this).
- Use HTTPS everywhere; Cloudflare provides TLS.

---

## 10. Secrets and Environment Hygiene

- `.gitignore`: `.env`, `.env.*`, `!.env.example`, `node_modules`, `dist`, `.supabase`, `*.local`.
- `.env.example` contains only placeholder keys.
- Cloudflare Pages environment variables are scoped to production/preview.
- GitHub Actions secrets are used for migrations/backups; never echo them.
- Supabase secret key is never used in a Vite build.
- Rotate keys after any suspected exposure; review Supabase logs.
- Do not log JWTs, session cookies, service keys, or full user records.
- Admin script output must not print the secret key.

---

## 11. Booking and Payment Security

- No payment gateway is in scope. Prices are informational and stored for agreement.
- If a payment gateway is added later, use a server-side Edge Function and webhooks; never trust a client “paid” flag.
- The booking RPC is the only way to create a booking. It ignores any client-sent price.
- The exclusion constraint is the final defense against race-condition double-booking.
- Cancellation and reschedule require participant identity and current status.
- Private addresses and meeting links are visible only to booking participants/admin.
- Do not display tutor residential addresses publicly; use city/area/service areas.

---

## 12. Privacy and Data Handling

- Collect only what the spec requires.
- Phone numbers live in `profile_contacts`, not public profile tables.
- Student profiles are private.
- Certificates are private and viewable only by owner/admin.
- Messages are participant-only; admin access is not a default feature.
- Account deletion is a soft delete (`account_status = 'deleted'`) with a documented retention/anonymization policy; hard deletion requires admin action and cascades.
- Export personal data on request through an admin script.
- Backups: Free tier has no automatic backups. Run a scheduled `pg_dump` to encrypted storage; document restore steps.
- Do not use production data in development.

---

## 13. Security Testing Checklist

### Authentication

- [ ] Unverified email cannot access protected routes or RPCs.
- [ ] Password reset link works and expires.
- [x] Session refresh works; logout clears session.
- [x] Pending sign-up tab auto-refreshes to “Email confirmed” without reload after another device confirms the address (Playwright live probe); signed-in `getUser()` refresh branch is unit-tested. *(The RPC exposes only a confirmation boolean for the supplied auth user ID.)*
- [ ] Unverified email cannot access protected routes or RPCs. *(Auth uses `mailer_autoconfirm = false`; QA accounts were pre-confirmed via the admin API, so the unverified-user protected-action path has not been exercised in a live browser session.)*
- [ ] Role is read from `user_roles`, not metadata.
- [ ] Admin cannot self-register.

### RLS

Checked items were exercised by `npm run qa:live` with real sessions on the development project.

- [ ] Unverified email cannot access protected routes or RPCs. *(Auth uses `mailer_autoconfirm = false`; QA accounts were pre-confirmed via the admin API, so the unverified-user path has not been exercised.)*
- [x] `anon` cannot read private tables.
- [ ] Student A cannot read Student B’s profile/bookings/messages. *(Participant-scoped policies exist; the live suite tested non-participant denial rather than two students in the same conversation.)*
- [x] Tutor A cannot modify Tutor B’s profile. *(Cross-role/ownership writes denied in the live RLS probes.)*
- [x] Tutor cannot change verification, rating, or review count. *(Protected columns/triggers; admin verification is the only path.)*
- [x] Student cannot insert a booking directly.
- [x] Student cannot insert a review for an incomplete booking. *(Review submission is RPC-only and requires a completed booking.)*
- [x] Non-participant cannot read a conversation/message.
- [x] Admin can verify/suspend/moderate; non-admin cannot.
- [x] Suspended user cannot mutate data / suspended tutor is hidden.
- [x] Every table has RLS enabled. *(Verified by migration review and `supabase db lint`.)*
- [x] Every `security definer` function has a fixed `search_path` and caller check. *(Verified by migration review and lint. `public.email_verification_status(uuid)` is the one deliberate anonymous capability: it takes no `auth.uid()`, returns only a boolean confirmation status, and exposes no account details.)*

### Storage

- [x] Avatar upload limited to own folder and image MIME. *(Bucket policy plus live QA upload path.)*
- [x] Certificate/material private read requires permission. *(Owner/participant/admin policies; signed URLs.)*
- [x] Signed URLs expire. *(Short expiry used by the service layer.)*
- [ ] Oversized/wrong-type uploads rejected. *(Bucket limits are configured; the live suite did not attempt oversized or wrong-type files.)*
- [x] Filenames cannot traverse paths. *(Storage paths are generated with UUID prefixes and safe names.)*

### Application

- [ ] CSP enforced; no unexpected inline scripts.
- [ ] User text is escaped; no XSS in reviews/messages/materials.
- [ ] External links use `rel="noopener noreferrer"`.
- [ ] Error messages do not leak database details.
- [ ] Rate limits enabled for auth and sensitive RPCs.
- [ ] No secret key in the built bundle.
- [ ] `npm run build` output scanned for `sb_secret_` and `service_role`; the only matches are the client guard's rejection checks, never a credential.

---

## 14. Incident Response

1. Revoke/rotate the exposed Supabase secret key or SMTP key.
2. Review Supabase Auth/API logs and `admin_actions`.
3. Suspend compromised accounts.
4. Patch the vulnerability and add a regression test.
5. If personal data was exposed, follow the institution’s notification policy.
6. Document the incident and remediation in the project log.

---

## 15. Go-Live Security Gate

- [x] Email confirmation and SMTP configured; signup confirmation and password recovery owner-confirmed working end-to-end on 2026-12-27. *(Production domain-authenticated sender and resend test pending.)*
- [x] Site URL and redirect allowlist set for development. *(Worker host and localhost verified 2026-12-27; production host pending.)*
- [ ] All migrations applied; RLS enabled on every table.
- [ ] RLS test suite passes for anon/student/tutor/admin/owner/non-owner.
- [ ] Storage buckets and policies configured.
- [ ] Admin bootstrap completed; no test admin credentials in production.
- [ ] Secret keys absent from client bundle and git history.
- [ ] Backups/exports scheduled.
- [ ] CSP/security headers verified.
- [ ] Rate limits and password policy enabled.
- [ ] Privacy/terms pages published.
- [ ] Incident contacts and restore procedure documented.
