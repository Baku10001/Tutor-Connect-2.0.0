# TutorConnect — Database Schema and Relationships

**Status (2026-12-26):** The linked development project `tutorconnect-dev` is migrated through `20261224000100`. An earlier `supabase db push --dry-run` reported the remote was up to date; a direct `migration list` command could not authenticate its temporary database role because `SUPABASE_DB_PASSWORD` is unavailable in this session. The Review 3 follow-up migration is applied and its checks pass in `npm run qa:live`. Remote schema lint (rerun 2026-12-26) reports no errors and one pre-existing unused-variable warning. `npm run qa:live` passed 10/10 flows on 2026-12-26. The full RLS matrix and production-like performance checks remain incomplete. Database types have not been regenerated after these migrations.
**Database:** Supabase PostgreSQL 17.12 (development project)  
**Conventions:** UUID primary keys, `timestamptz` in UTC, `numeric(10,2)` money, `text` for flexible content, enums for closed sets, RLS on every table.

**Executable migrations:** [`supabase/migrations`](../supabase/migrations)

| Migration | Scope |
|---|---|
| `20261213000100_phase2_auth.sql` | Identity, roles, profiles, catalogue, settings, signup trigger |
| `20261214000100_phase3_marketplace.sql` | Tutor verification, qualifications, certificates, teaching modes, availability, search, favourites, storage |
| `20261214000200_phase4_bookings.sql` | Bookings, participants, events, reschedules, notifications, booking RPCs |
| `20261214000300_phase5_dashboards.sql` | Student/tutor dashboard aggregate RPCs |
| `20261214000400_phase6_messaging.sql` | Conversations, messages, attachments, realtime publication |
| `20261214000500_phase7_learning.sql` | Materials, assignments, submissions, progress, reviews, learning storage |
| `20261214000600_phase8_classrooms.sql` | Classroom links, Jitsi rooms, session lifecycle |
| `20261214000700_phase9_admin.sql` | Admin RPCs, reports, certificate verification, settings, audit |
| `20261214000800_lint_fixes.sql` | Lint follow-up for reschedule and admin verification functions |
| `20261214000900_publish_completion_guard.sql` | Auto-unpublish below 80% completion; reject publishing incomplete profiles |
| `20261214001000_service_role_grants.sql` | Server-only privileges for bootstrap and maintenance scripts |
| `20261215000100_notifications_dashboard_fix.sql` | Safe dashboard notification reads and service defaults |
| `20261215000200_admin_verification_detail.sql` | Admin-only full tutor verification profile detail |
| `20261215000300_security_hardening.sql` | Certificate protections, rereview triggers, conversation/review privacy, active-account guards, settings validation |
| `20261215000350_storage_mutation_guards.sql` | Active-account checks on storage mutations |
| `20261215000400_booking_rules_fix.sql` | Lazy expiry, pending cap, timezone-aware availability, reschedule pricing, cancellation guards |
| `20261215000450_public_tutor_profile_role_gate.sql` | Require current tutor role for public tutor profile RPCs |
| `20261221000100_email_verification_status.sql` | Narrow `email_verification_status(uuid)` SECURITY DEFINER RPC for cross-device confirmation polling |
| `20261224000100_review3_followups.sql` | Reschedule-window enforcement, system-owned message timestamps, canonical message notification links |

---

## 1. Design Rules

1. **`auth.users` is the identity root.** Application data references `public.profiles.id`, which references `auth.users.id` with `ON DELETE CASCADE`.
2. **One role per account.** `public.user_roles` stores `student`, `tutor`, or `admin`. It is never user-writable.
3. **Separate public and private tutor data.** Public profile fields live in `tutor_profiles`; certificates, rejection reasons, and admin notes live in private tables.
4. **Prices are snapshots.** A booking stores the agreed mode, hourly rate, currency, total, subject name, and duration at creation time. Later tutor price changes never alter an existing booking.
5. **Availability is local-time based.** Recurring slots store `day_of_week`, `start_time`, `end_time`, and the tutor's IANA timezone. Bookings store absolute UTC instants.
6. **Conflicts are enforced by the database.** GiST exclusion constraints prevent overlapping active bookings for both tutor and student.
7. **Aggregates are derived.** Tutor rating, review count, completed sessions, and student count live in `tutor_stats` and are maintained by triggers.
8. **Every sensitive transition is auditable.** Bookings have `booking_events`; admin work has `admin_actions`; reports have a status history via timestamps and audit rows.

---

## 1.1 What the Phase 2 migration actually creates

The executable migration implements the identity and catalog foundation only:

| Area | Implemented now | Deliberately deferred |
|---|---|---|
| Identity | `profiles`, `user_roles`, `profile_contacts` | Profile editing UI, account settings |
| Role-specific | `student_profiles`, `tutor_profiles` (draft), `tutor_subjects` | Verification workflow, qualifications, certificates, stats |
| Catalog | `education_levels`, `subject_categories`, `subjects` | Admin CRUD UI |
| Platform | `platform_settings` seed rows | Admin editing |
| Security | Enums, grants, RLS, protected-field triggers, `auth.users` signup trigger | Live RLS verification |
| Search | Trigram indexes on names/headlines/bios | `search_tutors` RPC and public reads |

Important Phase 2 boundaries:

- Phase 2 intentionally added no anonymous profile read. Phase 3 adds a column-filtered anonymous grant plus a verified-tutor policy, so public profile reads never expose private contact data.
- `tutor_profiles` rows are created as drafts with `verification_status = 'draft'` and `is_published = false`.
- `tutor_subjects` is populated from validated signup metadata, but the browser has no write grant until Phase 3.
- Roles are inserted only by the security-definer signup trigger (student/tutor) or the local admin bootstrap. No user-writable role path exists.
- `profile_contacts` contains phone/alternate email and is never public.
- `platform_settings.support_email` is seeded as `null`; the product must not display an unmonitored address.
- A generated `src/types/database.types.ts` now mirrors the linked development schema; hand-written domain types remain the application contract.

The rest of this document is the target schema for Phases 3–9. The executable migrations are applied to the development project; live behaviour and policy coverage are verified only where `SUPABASE_SETUP.md` records it.

## 1.2 What the Phase 3–9 migrations add

| Area | Implemented tables / code |
|---|---|
| Tutor marketplace | `tutor_verification`, `tutor_stats`, `tutor_qualifications`, `tutor_certificates`, `tutor_subject_levels`, `teaching_modes`, `tutor_service_areas`, `tutor_availability`, `tutor_unavailability`, `favourites`, `search_tutors`, `get_tutor_profile` |
| Bookings | `bookings`, `booking_participants`, `booking_events`, `booking_reschedule_requests`, `notifications`, GiST exclusion constraints, booking lifecycle RPCs |
| Dashboards | `get_student_dashboard`, `get_tutor_dashboard` aggregates |
| Messaging | `conversations`, `conversation_participants`, `messages`, `get_or_create_conversation`, `get_conversation_list`, realtime publication |
| Learning | `learning_materials`, `student_materials`, `progress_records`, `assignments`, `assignment_submissions`, `reviews`, private storage buckets, submission-protection trigger |
| Classroom | `classrooms`, `set_classroom_link`, `create_jitsi_room`, `start_classroom`, `end_classroom` |
| Administration | `content_reports`, `admin_actions`, admin list/mutation RPCs, certificate verification, platform settings, audit |

Important boundaries:

- All nineteen migrations through `20261224000100` are applied to the development project; an earlier `db push --dry-run` reported up to date. Applied SQL alone does not prove exhaustive authenticated RLS or storage behaviour.
- `sync_upcoming_session_notifications()` generates 24-hour reminders on demand; no scheduled reminder job is configured.
- Review-fix migrations after `20261215000100` are applied and covered by the post-migration live QA suite; broader negative RLS and adversarial tests remain pending.
- `admin_set_certificate_verification()` is the only path for changing certificate verification; the applied security migration removes tutor write grants for verification columns.
- `src/types/database.types.ts` predates the review migration push and has not been regenerated from the current remote schema; review RPC additions are represented in the local type file, but regeneration remains a follow-up. Hand-written domain types remain the application contract until they are reconciled.

## 2. Enumerated Types

| Enum | Values | Used by |
|---|---|---|
| `app_role` | `student`, `tutor`, `admin` | `user_roles` |
| `account_status` | `active`, `suspended`, `deleted` | `profiles` |
| `teaching_mode` | `online`, `in_person` | `teaching_modes`, `bookings` |
| `verification_status` | `draft`, `pending`, `verified`, `rejected` | `tutor_profiles` |
| `booking_status` | `pending`, `accepted`, `rejected`, `cancelled`, `completed`, `rescheduled` | `bookings` |
| `booking_event_type` | `created`, `accepted`, `rejected`, `cancelled`, `rescheduled`, `completed`, `expired` | `booking_events` |
| `booking_participant_role` | `student`, `tutor`, `admin` | `booking_participants` |
| `location_type` | `online`, `student_place`, `tutor_place`, `external` | `bookings` |
| `reschedule_status` | `pending`, `accepted`, `rejected`, `cancelled` | `booking_reschedule_requests` |
| `message_type` | `text`, `image`, `file`, `system` | `messages` |
| `classroom_status` | `scheduled`, `live`, `ended`, `cancelled` | `classrooms` |
| `material_type` | `pdf`, `note`, `presentation`, `assignment`, `other` | `learning_materials` |
| `material_visibility` | `private`, `students`, `specific` | `learning_materials` |
| `assignment_status` | `draft`, `published`, `closed` | `assignments` |
| `submission_status` | `submitted`, `graded`, `returned` | `assignment_submissions` |
| `moderation_status` | `visible`, `hidden`, `flagged` | `reviews` |
| `notification_type` | `booking_request`, `booking_accepted`, `booking_rejected`, `booking_cancelled`, `booking_rescheduled`, `booking_completed`, `new_message`, `upcoming_session`, `new_review`, `review_moderated`, `account_status`, `system` | `notifications` |
| `report_status` | `open`, `reviewing`, `resolved`, `dismissed` | `content_reports` |
| `report_target_type` | `user`, `review`, `booking`, `message`, `profile` | `content_reports` |

---

## 3. Table Catalog

### 3.1 Identity and Profiles

#### `profiles`

Core identity for every account. In Phase 2 only the owner and administrators can read a profile; public, verified tutor discovery is a Phase 3 design.

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK, FK → `auth.users(id)` ON DELETE CASCADE |
| `full_name` | `text` | NOT NULL, length 2–120 |
| `avatar_url` | `text` | Nullable; public avatar URL |
| `preferred_language` | `text` | NOT NULL DEFAULT `'en'` |
| `timezone` | `text` | NOT NULL DEFAULT `'Asia/Kathmandu'`; validated IANA name |
| `city` | `text` | Nullable; approximate location |
| `area` | `text` | Nullable; approximate location |
| `account_status` | `account_status` | NOT NULL DEFAULT `'active'` |
| `onboarding_completed_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Indexes: `(account_status)`, `(created_at)`, trigram on `full_name`.

#### `user_roles`

Protected role assignment.

| Column | Type | Constraints / notes |
|---|---|---|
| `user_id` | `uuid` | PK, FK → `profiles(id)` ON DELETE CASCADE |
| `role` | `app_role` | NOT NULL |
| `granted_by` | `uuid` | Nullable FK → `profiles(id)` ON DELETE SET NULL |
| `granted_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(role)`. No user-facing INSERT/UPDATE/DELETE grants.

#### `profile_contacts`

Private contact details, kept out of the public profile table.

| Column | Type | Constraints / notes |
|---|---|---|
| `user_id` | `uuid` | PK, FK → `profiles(id)` ON DELETE CASCADE |
| `phone` | `text` | Nullable; E.164 or local format |
| `phone_verified` | `boolean` | NOT NULL DEFAULT `false` |
| `alternate_email` | `text` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

#### `student_profiles`

Student-only data.

| Column | Type | Constraints / notes |
|---|---|---|
| `user_id` | `uuid` | PK, FK → `profiles(id)` ON DELETE CASCADE |
| `education_level_id` | `uuid` | Nullable FK → `education_levels(id)` ON DELETE SET NULL |
| `learning_goals` | `text` | Nullable |
| `preferred_language` | `text` | Nullable |
| `school_name` | `text` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

#### `tutor_profiles`

Professional profile. Phase 2 creates a private draft at tutor signup (`verification_status = 'draft'`, `is_published = false`). Public reads are introduced with Phase 3 verification and publishing.

| Column | Type | Constraints / notes |
|---|---|---|
| `user_id` | `uuid` | PK, FK → `profiles(id)` ON DELETE CASCADE |
| `headline` | `text` | Nullable, max 160 chars |
| `bio` | `text` | Nullable, max 4,000 chars |
| `teaching_methodology` | `text` | Nullable, max 2,000 chars |
| `experience_years` | `integer` | NOT NULL DEFAULT 0, CHECK 0–60 |
| `intro_video_url` | `text` | Nullable; YouTube/Vimeo/external URL, not hosted video |
| `is_published` | `boolean` | NOT NULL DEFAULT `false` |
| `verification_status` | `verification_status` | NOT NULL DEFAULT `'draft'` |
| `profile_completion_pct` | `smallint` | NOT NULL DEFAULT 0, CHECK 0–100 |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Indexes: `(verification_status, is_published)`, `(experience_years)`, `(created_at)`, trigram on `headline` and `bio`.

#### `tutor_verification`

Private verification workflow metadata.

| Column | Type | Constraints / notes |
|---|---|---|
| `tutor_id` | `uuid` | PK, FK → `tutor_profiles(user_id)` ON DELETE CASCADE |
| `submitted_at` | `timestamptz` | Nullable |
| `verified_at` | `timestamptz` | Nullable |
| `verified_by` | `uuid` | Nullable FK → `profiles(id)` ON DELETE SET NULL |
| `rejection_reason` | `text` | Nullable; visible to tutor + admin |
| `admin_notes` | `text` | Nullable; admin only |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

#### `tutor_stats`

Derived public statistics.

| Column | Type | Constraints / notes |
|---|---|---|
| `tutor_id` | `uuid` | PK, FK → `tutor_profiles(user_id)` ON DELETE CASCADE |
| `average_rating` | `numeric(3,2)` | NOT NULL DEFAULT 0, CHECK 0–5 |
| `review_count` | `integer` | NOT NULL DEFAULT 0, CHECK ≥ 0 |
| `completed_sessions` | `integer` | NOT NULL DEFAULT 0, CHECK ≥ 0 |
| `total_students` | `integer` | NOT NULL DEFAULT 0, CHECK ≥ 0 |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

#### `tutor_qualifications`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `tutor_id` | `uuid` | NOT NULL FK → `tutor_profiles(user_id)` ON DELETE CASCADE |
| `institution` | `text` | NOT NULL |
| `qualification` | `text` | NOT NULL |
| `field_of_study` | `text` | Nullable |
| `start_year` | `integer` | Nullable, CHECK 1950–2100 |
| `end_year` | `integer` | Nullable, CHECK 1950–2100 |
| `description` | `text` | Nullable |
| `sort_order` | `integer` | NOT NULL DEFAULT 0 |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(tutor_id, sort_order)`.

#### `tutor_certificates`

Private certificate files and metadata.

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `tutor_id` | `uuid` | NOT NULL FK → `tutor_profiles(user_id)` ON DELETE CASCADE |
| `qualification_id` | `uuid` | Nullable FK → `tutor_qualifications(id)` ON DELETE SET NULL |
| `title` | `text` | NOT NULL |
| `issuer` | `text` | Nullable |
| `issued_at` | `date` | Nullable |
| `storage_path` | `text` | NOT NULL; path in private `certificates` bucket |
| `file_name` | `text` | NOT NULL |
| `mime_type` | `text` | NOT NULL; PDF/JPEG/PNG only |
| `size_bytes` | `bigint` | NOT NULL, CHECK ≤ 10 MB |
| `is_verified` | `boolean` | NOT NULL DEFAULT `false` |
| `verified_by` | `uuid` | Nullable FK → `profiles(id)` ON DELETE SET NULL |
| `verified_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(tutor_id)`.

---

### 3.2 Catalog

#### `subject_categories`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `name` | `text` | NOT NULL, UNIQUE |
| `slug` | `text` | NOT NULL, UNIQUE |
| `description` | `text` | Nullable |
| `sort_order` | `integer` | NOT NULL DEFAULT 0 |
| `is_active` | `boolean` | NOT NULL DEFAULT `true` |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

#### `subjects`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `category_id` | `uuid` | Nullable FK → `subject_categories(id)` ON DELETE SET NULL |
| `name` | `text` | NOT NULL |
| `slug` | `text` | NOT NULL, UNIQUE |
| `description` | `text` | Nullable |
| `icon` | `text` | Nullable; Lucide icon name |
| `is_active` | `boolean` | NOT NULL DEFAULT `true` |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Indexes: `(category_id)`, `(is_active)`, trigram on `name`.

#### `education_levels`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `name` | `text` | NOT NULL, UNIQUE |
| `slug` | `text` | NOT NULL, UNIQUE |
| `sort_order` | `integer` | NOT NULL DEFAULT 0 |
| `is_active` | `boolean` | NOT NULL DEFAULT `true` |

#### `tutor_subjects`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `tutor_id` | `uuid` | NOT NULL FK → `tutor_profiles(user_id)` ON DELETE CASCADE |
| `subject_id` | `uuid` | NOT NULL FK → `subjects(id)` ON DELETE RESTRICT |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

UNIQUE `(tutor_id, subject_id)`. Index `(subject_id)`.

#### `tutor_subject_levels`

| Column | Type | Constraints / notes |
|---|---|---|
| `tutor_subject_id` | `uuid` | PK, FK → `tutor_subjects(id)` ON DELETE CASCADE |
| `education_level_id` | `uuid` | PK, FK → `education_levels(id)` ON DELETE CASCADE |

---

### 3.3 Teaching Services

#### `teaching_modes`

One row per tutor per mode. A tutor may enable one or both modes.

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `tutor_id` | `uuid` | NOT NULL FK → `tutor_profiles(user_id)` ON DELETE CASCADE |
| `mode` | `teaching_mode` | NOT NULL |
| `is_enabled` | `boolean` | NOT NULL DEFAULT `false` |
| `hourly_rate` | `numeric(10,2)` | Nullable when disabled; CHECK > 0 when enabled |
| `currency` | `char(3)` | NOT NULL DEFAULT `'NPR'` |
| `default_duration_minutes` | `integer` | NOT NULL DEFAULT 60, CHECK 30–240 |
| `min_duration_minutes` | `integer` | NOT NULL DEFAULT 30, CHECK 30–240 |
| `max_duration_minutes` | `integer` | NOT NULL DEFAULT 120, CHECK 30–240 |
| `duration_step_minutes` | `integer` | NOT NULL DEFAULT 30, CHECK 15–120 |
| `online_description` | `text` | Nullable; online mode only |
| `max_students_per_session` | `integer` | NOT NULL DEFAULT 1, CHECK 1–20; group classes not enabled in MVP |
| `travel_available` | `boolean` | NOT NULL DEFAULT `false`; tutor visits student |
| `student_visits` | `boolean` | NOT NULL DEFAULT `false`; student visits tutor |
| `external_meeting_allowed` | `boolean` | NOT NULL DEFAULT `true` |
| `max_travel_km` | `numeric(6,2)` | Nullable |
| `travel_fee` | `numeric(10,2)` | NOT NULL DEFAULT 0 |
| `service_area_notes` | `text` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

UNIQUE `(tutor_id, mode)`. CHECK duration min ≤ default ≤ max and step divides the range.
Index: `(tutor_id, mode, is_enabled)`, `(hourly_rate)`.

#### `tutor_service_areas`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `tutor_id` | `uuid` | NOT NULL FK → `tutor_profiles(user_id)` ON DELETE CASCADE |
| `teaching_mode_id` | `uuid` | NOT NULL FK → `teaching_modes(id)` ON DELETE CASCADE |
| `city` | `text` | NOT NULL |
| `area` | `text` | Nullable |
| `radius_km` | `numeric(6,2)` | Nullable |
| `travel_fee` | `numeric(10,2)` | NOT NULL DEFAULT 0 |
| `is_active` | `boolean` | NOT NULL DEFAULT `true` |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

UNIQUE `(teaching_mode_id, city, area)` with `NULLS NOT DISTINCT` (Postgres 15+) or a unique index on `coalesce(area, '')`. Index `(city, area)`.

#### `tutor_availability`

Recurring weekly availability, per teaching mode.

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `tutor_id` | `uuid` | NOT NULL FK → `tutor_profiles(user_id)` ON DELETE CASCADE |
| `teaching_mode_id` | `uuid` | NOT NULL FK → `teaching_modes(id)` ON DELETE CASCADE |
| `day_of_week` | `smallint` | NOT NULL, CHECK 0–6 (0 = Sunday) |
| `start_time` | `time` | NOT NULL |
| `end_time` | `time` | NOT NULL, CHECK `end_time > start_time` |
| `timezone` | `text` | NOT NULL DEFAULT `'Asia/Kathmandu'` |
| `valid_from` | `date` | Nullable |
| `valid_to` | `date` | Nullable, CHECK `valid_to >= valid_from` |
| `is_active` | `boolean` | NOT NULL DEFAULT `true` |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(tutor_id, teaching_mode_id, day_of_week)`, `(is_active)`.

#### `tutor_unavailability`

One-off blocked periods.

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `tutor_id` | `uuid` | NOT NULL FK → `tutor_profiles(user_id)` ON DELETE CASCADE |
| `teaching_mode_id` | `uuid` | Nullable FK → `teaching_modes(id)` ON DELETE CASCADE; NULL = all modes |
| `starts_at` | `timestamptz` | NOT NULL |
| `ends_at` | `timestamptz` | NOT NULL, CHECK `ends_at > starts_at` |
| `reason` | `text` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(tutor_id, starts_at, ends_at)`; optional GiST on `tstzrange(starts_at, ends_at, '[)')`.

---

### 3.4 Bookings

#### `bookings`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `student_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE RESTRICT |
| `tutor_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE RESTRICT |
| `teaching_mode_id` | `uuid` | Nullable FK → `teaching_modes(id)` ON DELETE SET NULL |
| `teaching_mode` | `teaching_mode` | NOT NULL; snapshot |
| `subject_id` | `uuid` | Nullable FK → `subjects(id)` ON DELETE SET NULL |
| `subject_name` | `text` | NOT NULL; snapshot |
| `education_level_id` | `uuid` | Nullable FK → `education_levels(id)` ON DELETE SET NULL |
| `starts_at` | `timestamptz` | NOT NULL |
| `ends_at` | `timestamptz` | NOT NULL, CHECK `ends_at > starts_at` |
| `duration_minutes` | `integer` | NOT NULL, CHECK > 0 |
| `timezone` | `text` | NOT NULL; requester's IANA timezone |
| `status` | `booking_status` | NOT NULL DEFAULT `'pending'` |
| `agreed_hourly_rate` | `numeric(10,2)` | NOT NULL, CHECK > 0 |
| `currency` | `char(3)` | NOT NULL DEFAULT `'NPR'` |
| `total_price` | `numeric(10,2)` | NOT NULL, CHECK ≥ 0 |
| `student_notes` | `text` | Nullable |
| `tutor_notes` | `text` | Nullable |
| `location_type` | `location_type` | NOT NULL DEFAULT `'online'` |
| `location_text` | `text` | Nullable; private address/external meeting point |
| `meeting_url` | `text` | Nullable; online room link |
| `cancellation_reason` | `text` | Nullable |
| `cancelled_by` | `uuid` | Nullable FK → `profiles(id)` ON DELETE SET NULL |
| `rescheduled_from_booking_id` | `uuid` | Nullable self-FK ON DELETE SET NULL |
| `expires_at` | `timestamptz` | Nullable; pending request expiry |
| `accepted_at` | `timestamptz` | Nullable |
| `completed_at` | `timestamptz` | Nullable |
| `cancelled_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Checks:

- `duration_minutes = extract(epoch from (ends_at - starts_at)) / 60`
- `teaching_mode = 'online' OR location_text IS NOT NULL`
- `status IN ('pending','accepted','rescheduled')` for active conflicts.

Exclusion constraints (require `btree_gist`):

```sql
ALTER TABLE bookings
  ADD CONSTRAINT bookings_tutor_no_overlap
  EXCLUDE USING gist (
    tutor_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  )
  WHERE (status IN ('pending', 'accepted', 'rescheduled'));

ALTER TABLE bookings
  ADD CONSTRAINT bookings_student_no_overlap
  EXCLUDE USING gist (
    student_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  )
  WHERE (status IN ('pending', 'accepted', 'rescheduled'));
```

Indexes: `(student_id, starts_at DESC)`, `(tutor_id, starts_at DESC)`, `(status, starts_at)`, `(expires_at) WHERE status = 'pending'`.

#### `booking_participants`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `booking_id` | `uuid` | NOT NULL FK → `bookings(id)` ON DELETE CASCADE |
| `user_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `role` | `booking_participant_role` | NOT NULL |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

UNIQUE `(booking_id, user_id)`. Index `(user_id)`.

#### `booking_events`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `booking_id` | `uuid` | NOT NULL FK → `bookings(id)` ON DELETE CASCADE |
| `actor_id` | `uuid` | Nullable FK → `profiles(id)` ON DELETE SET NULL |
| `event_type` | `booking_event_type` | NOT NULL |
| `from_status` | `booking_status` | Nullable |
| `to_status` | `booking_status` | Nullable |
| `metadata` | `jsonb` | NOT NULL DEFAULT `'{}'` |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(booking_id, created_at DESC)`.

#### `booking_reschedule_requests`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `booking_id` | `uuid` | NOT NULL FK → `bookings(id)` ON DELETE CASCADE |
| `requested_by` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `proposed_starts_at` | `timestamptz` | NOT NULL |
| `proposed_ends_at` | `timestamptz` | NOT NULL, CHECK `proposed_ends_at > proposed_starts_at` |
| `reason` | `text` | Nullable |
| `status` | `reschedule_status` | NOT NULL DEFAULT `'pending'` |
| `responded_by` | `uuid` | Nullable FK → `profiles(id)` ON DELETE SET NULL |
| `responded_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(booking_id, status)`. Only one pending reschedule per booking (partial unique index).

---

### 3.5 Messaging

#### `conversations`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `student_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `tutor_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `booking_id` | `uuid` | Nullable FK → `bookings(id)` ON DELETE SET NULL; latest context |
| `last_message_at` | `timestamptz` | Nullable |
| `last_message_preview` | `text` | Nullable, max 160 chars |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

UNIQUE `(student_id, tutor_id)`. CHECK `student_id <> tutor_id`. Index `(last_message_at DESC NULLS LAST)`.

#### `conversation_participants`

| Column | Type | Constraints / notes |
|---|---|---|
| `conversation_id` | `uuid` | PK, FK → `conversations(id)` ON DELETE CASCADE |
| `user_id` | `uuid` | PK, FK → `profiles(id)` ON DELETE CASCADE |
| `last_read_at` | `timestamptz` | Nullable |
| `joined_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(user_id)`. RLS uses this table for access.

#### `messages`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `conversation_id` | `uuid` | NOT NULL FK → `conversations(id)` ON DELETE CASCADE |
| `sender_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `content` | `text` | Nullable; required for text/system |
| `message_type` | `message_type` | NOT NULL DEFAULT `'text'` |
| `attachment_path` | `text` | Nullable; private bucket path |
| `attachment_name` | `text` | Nullable |
| `attachment_mime` | `text` | Nullable |
| `attachment_size_bytes` | `bigint` | Nullable, CHECK ≤ 10 MB |
| `read_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `edited_at` | `timestamptz` | Nullable |
| `deleted_at` | `timestamptz` | Nullable |

CHECK: `(content IS NOT NULL AND length(trim(content)) > 0) OR attachment_path IS NOT NULL OR message_type = 'system'`.
Indexes: `(conversation_id, created_at DESC)`, `(sender_id)`, `(read_at) WHERE read_at IS NULL`.

#### `classrooms`

Future-facing video/meeting abstraction.

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `booking_id` | `uuid` | NOT NULL UNIQUE FK → `bookings(id)` ON DELETE CASCADE |
| `provider` | `text` | NOT NULL DEFAULT `'external'`; CHECK `jitsi`, `external`, `livekit` |
| `room_name` | `text` | Nullable |
| `room_url` | `text` | Nullable |
| `status` | `classroom_status` | NOT NULL DEFAULT `'scheduled'` |
| `started_at` | `timestamptz` | Nullable |
| `ended_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

---

### 3.6 Learning Management

#### `learning_materials`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `tutor_id` | `uuid` | NOT NULL FK → `tutor_profiles(user_id)` ON DELETE CASCADE |
| `booking_id` | `uuid` | Nullable FK → `bookings(id)` ON DELETE SET NULL |
| `subject_id` | `uuid` | Nullable FK → `subjects(id)` ON DELETE SET NULL |
| `title` | `text` | NOT NULL |
| `description` | `text` | Nullable |
| `material_type` | `material_type` | NOT NULL |
| `storage_path` | `text` | NOT NULL; private `materials` bucket |
| `file_name` | `text` | NOT NULL |
| `mime_type` | `text` | NOT NULL |
| `size_bytes` | `bigint` | NOT NULL, CHECK ≤ 25 MB |
| `visibility` | `material_visibility` | NOT NULL DEFAULT `'specific'` |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(tutor_id, subject_id)`, `(booking_id)`.

#### `student_materials`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `material_id` | `uuid` | NOT NULL FK → `learning_materials(id)` ON DELETE CASCADE |
| `student_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `shared_by` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `shared_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

UNIQUE `(material_id, student_id)`. Index `(student_id)`.

#### `progress_records`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `student_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `tutor_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `booking_id` | `uuid` | Nullable FK → `bookings(id)` ON DELETE SET NULL |
| `subject_id` | `uuid` | Nullable FK → `subjects(id)` ON DELETE SET NULL |
| `recorded_on` | `date` | NOT NULL DEFAULT `current_date` |
| `topics_covered` | `text` | Nullable |
| `lesson_summary` | `text` | Nullable |
| `strengths` | `text` | Nullable |
| `areas_for_improvement` | `text` | Nullable |
| `homework` | `text` | Nullable |
| `assessment_results` | `jsonb` | Nullable |
| `tutor_comments` | `text` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(student_id, recorded_on DESC)`, `(tutor_id, recorded_on DESC)`.

#### `assignments`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `tutor_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `student_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `booking_id` | `uuid` | Nullable FK → `bookings(id)` ON DELETE SET NULL |
| `subject_id` | `uuid` | Nullable FK → `subjects(id)` ON DELETE SET NULL |
| `title` | `text` | NOT NULL |
| `description` | `text` | Nullable |
| `instructions` | `text` | Nullable |
| `due_at` | `timestamptz` | Nullable |
| `attachment_path` | `text` | Nullable; private `materials` bucket |
| `status` | `assignment_status` | NOT NULL DEFAULT `'draft'` |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(student_id, due_at)`, `(tutor_id)`.

#### `assignment_submissions`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `assignment_id` | `uuid` | NOT NULL FK → `assignments(id)` ON DELETE CASCADE |
| `student_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `content` | `text` | Nullable |
| `attachment_path` | `text` | Nullable |
| `submitted_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `score` | `numeric(5,2)` | Nullable |
| `feedback` | `text` | Nullable |
| `status` | `submission_status` | NOT NULL DEFAULT `'submitted'` |
| `graded_by` | `uuid` | Nullable FK → `profiles(id)` ON DELETE SET NULL |
| `graded_at` | `timestamptz` | Nullable |

UNIQUE `(assignment_id, student_id)`.

---

### 3.7 Reviews, Notifications, Favourites

#### `reviews`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `booking_id` | `uuid` | NOT NULL UNIQUE FK → `bookings(id)` ON DELETE CASCADE |
| `student_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `tutor_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `rating` | `smallint` | NOT NULL, CHECK 1–5 |
| `review_text` | `text` | Nullable, max 2,000 chars |
| `is_featured` | `boolean` | NOT NULL DEFAULT `false` |
| `moderation_status` | `moderation_status` | NOT NULL DEFAULT `'visible'` |
| `moderated_by` | `uuid` | Nullable FK → `profiles(id)` ON DELETE SET NULL |
| `moderated_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Indexes: `(tutor_id, moderation_status, created_at DESC)`, `(rating)`, `(is_featured) WHERE is_featured`.

#### `notifications`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `user_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `type` | `notification_type` | NOT NULL |
| `title` | `text` | NOT NULL |
| `body` | `text` | Nullable |
| `href` | `text` | Nullable; in-app route |
| `entity_type` | `text` | Nullable |
| `entity_id` | `uuid` | Nullable |
| `dedupe_key` | `text` | Nullable |
| `read_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(user_id, read_at, created_at DESC)`. Partial unique index:

```sql
CREATE UNIQUE INDEX notifications_unread_dedupe
  ON notifications (user_id, dedupe_key)
  WHERE dedupe_key IS NOT NULL AND read_at IS NULL;
```

#### `favourites`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `student_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `tutor_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

UNIQUE `(student_id, tutor_id)`. Index `(tutor_id)`.

---

### 3.8 Administration

#### `content_reports`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `reporter_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE CASCADE |
| `reported_user_id` | `uuid` | Nullable FK → `profiles(id)` ON DELETE SET NULL |
| `entity_type` | `report_entity_type` | NOT NULL |
| `entity_id` | `uuid` | Nullable |
| `reason` | `text` | NOT NULL |
| `details` | `text` | Nullable |
| `status` | `report_status` | NOT NULL DEFAULT `'open'` |
| `reviewed_by` | `uuid` | Nullable FK → `profiles(id)` ON DELETE SET NULL |
| `reviewed_at` | `timestamptz` | Nullable |
| `resolution_notes` | `text` | Nullable |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(status, created_at)`, `(reported_user_id)`.

#### `admin_actions`

| Column | Type | Constraints / notes |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `admin_id` | `uuid` | NOT NULL FK → `profiles(id)` ON DELETE RESTRICT |
| `action` | `text` | NOT NULL |
| `target_type` | `text` | Nullable |
| `target_id` | `uuid` | Nullable |
| `metadata` | `jsonb` | NOT NULL DEFAULT `'{}'` |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(admin_id, created_at DESC)`, `(target_type, target_id)`.

#### `platform_settings`

| Column | Type | Constraints / notes |
|---|---|---|
| `key` | `text` | PK |
| `value` | `jsonb` | NOT NULL |
| `description` | `text` | Nullable |
| `is_public` | `boolean` | NOT NULL DEFAULT `false` |
| `updated_by` | `uuid` | Nullable FK → `profiles(id)` ON DELETE SET NULL |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

---

## 4. Relationship Diagram

### 4.1 Core, Catalog, and Teaching Services

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "identity"
  PROFILES ||--o| USER_ROLES : "has role"
  PROFILES ||--o| PROFILE_CONTACTS : "private contact"
  PROFILES ||--o| STUDENT_PROFILES : "student data"
  PROFILES ||--o| TUTOR_PROFILES : "tutor data"

  TUTOR_PROFILES ||--o| TUTOR_VERIFICATION : "verification"
  TUTOR_PROFILES ||--|| TUTOR_STATS : "derived stats"
  TUTOR_PROFILES ||--o{ TUTOR_QUALIFICATIONS : "qualifications"
  TUTOR_QUALIFICATIONS ||--o{ TUTOR_CERTIFICATES : "certificates"

  SUBJECT_CATEGORIES ||--o{ SUBJECTS : "groups"
  EDUCATION_LEVELS ||--o{ STUDENT_PROFILES : "student level"
  TUTOR_PROFILES ||--o{ TUTOR_SUBJECTS : "teaches"
  SUBJECTS ||--o{ TUTOR_SUBJECTS : "offered as"
  TUTOR_SUBJECTS ||--o{ TUTOR_SUBJECT_LEVELS : "at levels"
  EDUCATION_LEVELS ||--o{ TUTOR_SUBJECT_LEVELS : "level"

  TUTOR_PROFILES ||--o{ TEACHING_MODES : "offers"
  TEACHING_MODES ||--o{ TUTOR_SERVICE_AREAS : "in-person areas"
  TEACHING_MODES ||--o{ TUTOR_AVAILABILITY : "weekly slots"
  TUTOR_PROFILES ||--o{ TUTOR_UNAVAILABILITY : "blocked periods"
```

### 4.2 Bookings, Messaging, Learning, and Admin

```mermaid
erDiagram
  PROFILES ||--o{ BOOKINGS : "student or tutor"
  TEACHING_MODES ||--o{ BOOKINGS : "mode snapshot"
  SUBJECTS ||--o{ BOOKINGS : "subject snapshot"
  EDUCATION_LEVELS ||--o{ BOOKINGS : "level snapshot"

  BOOKINGS ||--o{ BOOKING_PARTICIPANTS : "participants"
  BOOKINGS ||--o{ BOOKING_EVENTS : "history"
  BOOKINGS ||--o{ BOOKING_RESCHEDULE_REQUESTS : "reschedule flow"
  BOOKINGS ||--o| CLASSROOMS : "future room"

  PROFILES ||--o{ CONVERSATIONS : "student"
  PROFILES ||--o{ CONVERSATIONS : "tutor"
  BOOKINGS ||--o{ CONVERSATIONS : "context"
  CONVERSATIONS ||--o{ CONVERSATION_PARTICIPANTS : "participants"
  CONVERSATIONS ||--o{ MESSAGES : "messages"

  TUTOR_PROFILES ||--o{ LEARNING_MATERIALS : "uploads"
  LEARNING_MATERIALS ||--o{ STUDENT_MATERIALS : "shared with"
  PROFILES ||--o{ STUDENT_MATERIALS : "receives"
  BOOKINGS ||--o{ LEARNING_MATERIALS : "session context"
  PROFILES ||--o{ PROGRESS_RECORDS : "student or tutor"
  PROFILES ||--o{ ASSIGNMENTS : "student or tutor"
  ASSIGNMENTS ||--o{ ASSIGNMENT_SUBMISSIONS : "submissions"

  BOOKINGS ||--o| REVIEWS : "reviewed by"
  PROFILES ||--o{ REVIEWS : "writes or receives"
  TUTOR_STATS ||--|| TUTOR_PROFILES : "aggregates"

  PROFILES ||--o{ FAVOURITES : "saves"
  PROFILES ||--o{ NOTIFICATIONS : "receives"
  PROFILES ||--o{ REPORTS : "files"
  PROFILES ||--o{ ADMIN_ACTIONS : "performs"
  PROFILES ||--o{ PLATFORM_SETTINGS : "updates"
```

### 4.3 Relationship Matrix

| Parent | Child | Cardinality | Delete behavior |
|---|---|---|---|
| `auth.users` | `profiles` | 1:1 | CASCADE |
| `profiles` | `user_roles` | 1:1 | CASCADE |
| `profiles` | `profile_contacts` | 1:1 | CASCADE |
| `profiles` | `student_profiles` | 1:0..1 | CASCADE |
| `profiles` | `tutor_profiles` | 1:0..1 | CASCADE |
| `tutor_profiles` | `tutor_verification` | 1:0..1 | CASCADE |
| `tutor_profiles` | `tutor_stats` | 1:1 | CASCADE |
| `tutor_profiles` | `tutor_qualifications` | 1:N | CASCADE |
| `tutor_qualifications` | `tutor_certificates` | 1:N | SET NULL |
| `subject_categories` | `subjects` | 1:N | SET NULL |
| `subjects` | `tutor_subjects` | 1:N | RESTRICT |
| `tutor_profiles` | `tutor_subjects` | 1:N | CASCADE |
| `tutor_subjects` | `tutor_subject_levels` | 1:N | CASCADE |
| `education_levels` | `tutor_subject_levels` | 1:N | CASCADE |
| `tutor_profiles` | `teaching_modes` | 1:N (one per mode) | CASCADE |
| `teaching_modes` | `tutor_service_areas` | 1:N | CASCADE |
| `teaching_modes` | `tutor_availability` | 1:N | CASCADE |
| `tutor_profiles` | `tutor_unavailability` | 1:N | CASCADE |
| `profiles` | `bookings` (student) | 1:N | RESTRICT |
| `profiles` | `bookings` (tutor) | 1:N | RESTRICT |
| `bookings` | `booking_participants` | 1:N | CASCADE |
| `bookings` | `booking_events` | 1:N | CASCADE |
| `bookings` | `booking_reschedule_requests` | 1:N | CASCADE |
| `bookings` | `classrooms` | 1:0..1 | CASCADE |
| `bookings` | `reviews` | 1:0..1 | CASCADE |
| `profiles` | `conversations` | 1:N (student/tutor) | CASCADE |
| `conversations` | `conversation_participants` | 1:N | CASCADE |
| `conversations` | `messages` | 1:N | CASCADE |
| `tutor_profiles` | `learning_materials` | 1:N | CASCADE |
| `learning_materials` | `student_materials` | 1:N | CASCADE |
| `profiles` | `student_materials` | 1:N | CASCADE |
| `profiles` | `progress_records` | 1:N (student/tutor) | CASCADE |
| `profiles` | `assignments` | 1:N (student/tutor) | CASCADE |
| `assignments` | `assignment_submissions` | 1:N | CASCADE |
| `profiles` | `favourites` | 1:N | CASCADE |
| `profiles` | `notifications` | 1:N | CASCADE |
| `profiles` | `reports` | 1:N | CASCADE |
| `profiles` | `admin_actions` | 1:N | RESTRICT |

---

## 5. Booking State Machine

```mermaid
stateDiagram-v2
  [*] --> pending: student creates
  pending --> accepted: tutor accepts
  pending --> rejected: tutor rejects
  pending --> cancelled: student cancels / request expires
  accepted --> cancelled: student or tutor cancels
  accepted --> completed: tutor completes after session
  accepted --> rescheduled: reschedule request accepted
  rescheduled --> cancelled: either party cancels
  rescheduled --> completed: tutor completes after session
  rejected --> [*]
  cancelled --> [*]
  completed --> [*]
```

Rules:

- Only the tutor can accept, reject, reschedule, or complete.
- Only the student can create a booking request for themselves.
- Student and tutor can cancel pending/accepted/rescheduled.
- A reschedule request must be accepted by the other participant. Accepting updates the booking time, writes `booking_events`, and notifies both parties.
- A booking can have at most one visible review, and only after `completed`.
- Booking creation, rescheduling, and tutor response lazily cancel expired pending bookings before conflict checks; the exclusion constraint then releases the slot. There is no configured cron schedule.
- Direct `UPDATE` on `bookings` is revoked from `authenticated`; only RPCs mutate status.

---

## 6. Index Plan

| Table | Index | Reason |
|---|---|---|
| `profiles` | `(account_status)`, trigram `full_name` | active users, name search |
| `user_roles` | `(role)` | admin checks |
| `tutor_profiles` | `(verification_status, is_published)`, `(experience_years)`, trigram `headline/bio` | discovery |
| `tutor_stats` | `(average_rating DESC)`, `(review_count DESC)` | sort by rating |
| `subjects` | trigram `name`, `(category_id, is_active)` | subject search/filter |
| `tutor_subjects` | `(subject_id)`, `(tutor_id)` | subject filter |
| `teaching_modes` | `(tutor_id, mode, is_enabled)`, `(hourly_rate)` | price filter/sort |
| `tutor_availability` | `(tutor_id, teaching_mode_id, day_of_week)` | availability filter |
| `bookings` | `(student_id, starts_at DESC)`, `(tutor_id, starts_at DESC)`, `(status, starts_at)`, `(expires_at) WHERE pending` | dashboards, expiry |
| `messages` | `(conversation_id, created_at DESC)`, `(read_at) WHERE read_at IS NULL` | chat, unread |
| `conversations` | `(student_id)`, `(tutor_id)`, `(last_message_at DESC)` | list |
| `reviews` | `(tutor_id, moderation_status, created_at DESC)`, `(rating)` | profile reviews |
| `notifications` | `(user_id, read_at, created_at DESC)`, partial unique dedupe | bell |
| `favourites` | `(student_id, tutor_id)` unique | my tutors |
| `reports` | `(status, created_at)` | admin queue |
| `learning_materials` | `(tutor_id, subject_id)` | materials library |
| `progress_records` | `(student_id, recorded_on DESC)` | progress timeline |
| `assignments` | `(student_id, due_at)`, `(tutor_id)` | assignments |

Search uses `pg_trgm` GIN indexes:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX profiles_full_name_trgm ON profiles USING gin (full_name gin_trgm_ops);
CREATE INDEX tutor_profiles_headline_trgm ON tutor_profiles USING gin (headline gin_trgm_ops);
CREATE INDEX tutor_profiles_bio_trgm ON tutor_profiles USING gin (bio gin_trgm_ops);
CREATE INDEX subjects_name_trgm ON subjects USING gin (name gin_trgm_ops);
```

Database size is 500 MB on Free. Trigram indexes on long bios can grow; monitor size. If needed, search only headline and subject names, not full bio.

---

## 7. Database Functions and Triggers

### 7.1 Helper functions (`private` schema)

The original Phase 2 migration defines `set_updated_at`, `is_admin`, `is_active`, `is_student`, `is_tutor`, `is_email_verified`, `protect_profile_fields`, `protect_tutor_fields`, and `handle_new_user`. Later migration files add the marketplace, booking, messaging, learning, classroom, and administration helpers listed below.

| Function | Purpose |
|---|---|
| `private.is_admin()` | Checks `user_roles` for the current user; `security definer`, fixed `search_path` |
| `private.is_active()` | Checks `profiles.account_status = 'active'` |
| `private.is_tutor()` / `private.is_student()` | Role checks |
| `private.is_verified_tutor(tutor_id)` | Verified + published + active |
| `private.is_booking_participant(booking_id)` | Exists in `booking_participants` |
| `private.can_access_conversation(conversation_id)` | Exists in `conversation_participants` |
| `private.can_access_material(material_id)` | Owner, admin, explicit share, or shared-with-booked-student |
| `private.set_updated_at()` | Generic `updated_at` trigger |
| `private.handle_new_user()` | Creates profile, role, contact, and student/tutor profile |
| `private.protect_profile_fields()` | Prevents non-admin changes to protected columns |
| `private.recalc_tutor_stats()` | Recalculates average rating, review count, sessions, students |
| `private.handle_new_message()` | Checks sender participation, updates last message/preview, and creates a deduped notification |
| `private.notify_user(...)` | Creates deduplicated notification rows for booking, messaging, and review events |
| `private.protect_submission_fields()` | Resets student-controlled submission/grade fields on insert or update |
| `public.expire_pending_bookings()` | Service-role-only maintenance RPC; no cron schedule is configured. Booking RPCs also lazily expire affected users' stale requests. |
| `public.sync_upcoming_session_notifications()` | Generates deduplicated 24-hour reminders on demand for the signed-in user |

### 7.2 Public RPCs

| RPC | Caller | Purpose |
|---|---|---|
| `search_tutors(...)` | `anon`, `authenticated` | Paginated, filtered discovery |
| `create_booking(...)` | Student | Validate, price, insert booking + participants + event + notification |
| `respond_to_booking(booking_id, action, reason)` | Tutor | Accept/reject |
| `cancel_booking(booking_id, reason)` | Student/tutor | Cancel with reason |
| `reschedule_booking(booking_id, new_start, new_end, reason)` | Student/tutor | Create reschedule request |
| `respond_to_reschedule(request_id, action)` | Other participant | Accept/reject reschedule |
| `complete_booking(booking_id)` | Tutor | Mark completed after session |
| `submit_review(booking_id, rating, text)` | Student | Validate completed + unique; insert |
| `get_or_create_conversation(tutor_id, booking_id)` | Student | One conversation per pair |
| `mark_conversation_read(conversation_id)` | Participant | Update `last_read_at` |
| `mark_notification_read(notification_id)` | Recipient | Set `read_at` |
| `mark_all_notifications_read()` | Recipient | Clear all unread |
| `sync_upcoming_session_notifications()` | Participant | Create deduped 24-hour reminders on demand |
| `submit_tutor_verification()` | Tutor | Validate completeness; set pending |
| `publish_tutor_profile(is_published)` | Tutor | Requires verified status |
| `get_student_dashboard()` | Student | Aggregate counts, next session, recent notifications |
| `get_tutor_dashboard()` | Tutor | Aggregate counts, today's sessions, reviews, profile status |
| `get_conversation_list()` | Authenticated participant | Last message, unread count, booking link |
| `get_unread_message_count()` | Authenticated | Header badge count |
| `set_classroom_link(booking_id, url)` | Participant | Validate `https://` and save the shared link |
| `create_jitsi_room(booking_id)` | Participant | Create a labelled free Jitsi room |
| `start_classroom(booking_id)` / `end_classroom(booking_id)` | Participant | Enforce session lifecycle |
| `admin_review_tutor(tutor_id, decision, reason)` | Admin | Verify/reject/reset + audit + notification |
| `admin_set_certificate_verification(certificate_id, verified)` | Admin | Verify/unverify a private certificate + audit + notification |
| `admin_set_user_status(user_id, status, reason)` | Admin | Suspend/reactivate + audit |
| `admin_moderate_review(review_id, status, is_featured)` | Admin | Hide/restore/flag + recalc + audit |
| `create_report(target_type, target_id, reason, details)` | Authenticated | Create a deduplicated open report + notify admins |
| `admin_resolve_report(report_id, status, notes)` | Admin | Resolve/dismiss + audit |
| `admin_save_subject(...)` | Admin | Subject management |
| `admin_dashboard_stats()` | Admin | Counts and queues |
| `email_verification_status(user_id)` | `anon`, `authenticated` | Returns only whether the given auth user ID has a non-null `email_confirmed_at`; reads `auth.users` under `security definer` with empty `search_path` and exposes no profile or credential data. Used by the original pending sign-up tab to auto-refresh after another device confirms the address. |

Other public RPCs are granted only to the appropriate role. `SECURITY DEFINER` functions revoke execute from `public`, grant to the roles that need them (`anon` for this confirmation-status boolean, `authenticated` for the rest), and check `auth.uid()` internally unless the capability is intentionally limited to a boolean as above.

---

## 8. RLS Summary

The table below is the implemented policy intent across Phases 2–9. The policies exist in the migrations and have been exercised by the live QA allow/deny probes recorded in `docs/SUPABASE_SETUP.md`; exhaustive negative coverage of every table and role remains incomplete. Detailed grants and policy patterns are in `docs/SECURITY.md`; the executable source is the migration set.

| Table group | Read | Write |
|---|---|---|
| `profiles` | Active profiles are publicly readable (safe columns only); owner/admin full | Owner updates safe columns; admin status changes via RPC |
| `user_roles` | Own role + admin | No user writes; bootstrap/script only |
| `profile_contacts` | Owner/admin | Owner |
| `student_profiles` | Owner/admin | Owner |
| `tutor_profiles` | Verified + published public; owner/admin all | Owner safe fields; verification/publication via RPC |
| `tutor_verification` | Owner/admin | RPC/admin |
| `tutor_stats` | Public | Triggers/admin only |
| `tutor_qualifications` | Public for verified/published; owner/admin | Owner/admin |
| `tutor_certificates` | Owner/admin | Owner uploads; admin verifies |
| Catalog | Public active | Admin |
| `tutor_subjects`, `tutor_subject_levels` | Public for verified; owner/admin | Owner |
| `teaching_modes`, `tutor_service_areas`, `tutor_availability` | Public for verified; owner/admin | Owner |
| `tutor_unavailability` | Owner/admin | Owner |
| `bookings` + participant/event/reschedule tables | Participants/admin | RPC/triggers only |
| `conversations` + participants | Participants | RPC/trigger |
| `messages` | Participants | Participant sender; recipient read receipt |
| `classrooms` | Booking participants/admin | RPC/admin |
| `learning_materials` | `can_access_material()` | Tutor owner/admin |
| `student_materials` | Material owner, student, admin | Material owner |
| `progress_records` | Student/tutor/admin | Tutor for own students |
| `assignments` | Assigned student/tutor/admin | Tutor owner |
| `assignment_submissions` | Student/tutor/admin | Student owner; tutor grading |
| `reviews` | Visible public | Student via RPC; admin moderation |
| `notifications` | Recipient | Trigger/RPC; recipient read state |
| `favourites` | Student owner | Student owner |
| `reports` | Reporter/admin | Reporter create; admin resolve |
| `admin_actions` | Admin | RPC/triggers only |
| `platform_settings` | Public if `is_public`; admin all | Admin |

---

## 9. Seed Plan

Production seed (safe, non-fabricated catalog data):

- `subject_categories`: Academic, STEM, Languages, Test Preparation, Technology, Arts & Music.
- `subjects`: Mathematics, Science, English, Programming, Languages, Exam Preparation, Physics, Chemistry, Biology, Nepali, Social Studies, Computer Science.
- `education_levels`: Primary, Secondary, High School, Undergraduate, Graduate, Professional.
- `platform_settings`: `site_name`, `support_email`, `booking_window_days`, `pending_booking_expiry_hours`, `max_material_mb`, `max_avatar_mb`, `featured_tutor_limit`.

Demo seed (development only, clearly marked and never loaded in production):

- 2 students, 4 verified tutors, 1 pending tutor.
- 1 admin (created by script, not SQL seed).
- Sample bookings/reviews/messages only after the relevant RPCs exist, so RLS and triggers are exercised.

No fake testimonials. Featured reviews are genuine rows from completed bookings; the landing page hides the section when none exist.

---

## 10. Migration Order

**Applied status:** all nineteen migrations through `20261224000100` are applied to the development project; an earlier `db push --dry-run` reported up to date. A direct migration-list query could not authenticate the CLI temporary database role in this session. Remote `db lint` (rerun 2026-12-26) found no errors and one pre-existing unused-variable warning. Catalog seeds and the six development demo accounts are present; `btree_gist`, booking tables/RPCs, storage buckets, the realtime publication, and `email_verification_status` are in the applied schema. `npm run qa:live` passed 10/10 flows on 2026-12-26 including the Review 3 follow-up checks, and the Playwright suite passed 66 tests with 10 intentional skips. The full RLS matrix, resend-flow verification, reconnect stress behavior, and true concurrency/DST remain unverified. Brevo SMTP IP blocking is resolved; signup confirmation and password recovery were owner-confirmed working end-to-end on 2026-12-27.

1. Extensions: `pgcrypto`, `btree_gist`, `pg_trgm`.
2. Enums.
3. `private` schema + helper functions (stubs).
4. `profiles`, `user_roles`, `profile_contacts`.
5. Catalog: `subject_categories`, `subjects`, `education_levels`.
6. Tutor: `tutor_profiles`, `student_profiles`, `tutor_verification`, `tutor_stats`, `tutor_qualifications`, `tutor_certificates`, `tutor_subjects`, `tutor_subject_levels`, `teaching_modes`, `tutor_service_areas`, `tutor_availability`, `tutor_unavailability`.
7. Bookings: `bookings`, `booking_participants`, `booking_events`, `booking_reschedule_requests`.
8. Messaging: `conversations`, `conversation_participants`, `messages`, `classrooms`.
9. Learning: `learning_materials`, `student_materials`, `progress_records`, `assignments`, `assignment_submissions`.
10. Reviews/notifications/favourites.
11. Admin: `content_reports`, `admin_actions`, `platform_settings`.
12. Indexes and exclusion constraints.
13. RLS enablement + policies.
14. Grants/revokes.
15. Triggers.
16. RPCs.
17. Seed data.
18. Storage buckets/policies (dashboard or migration-supported SQL).
19. Realtime publication for `messages`, `conversations`, `notifications`.

Every migration must be applied to a development project first. RLS tests must pass before production.
