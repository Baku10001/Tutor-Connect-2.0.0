# TutorConnect — Required Dependencies

**Rule:** Every dependency must be free/open-source or have a free tier sufficient for development and demo. No paid dependency is required for the MVP. Versions are resolved by `package-lock.json`; this document records intent, not a substitute for the lockfile.

---

## 1. Runtime Dependencies

### 1.1 Core UI

| Package | Purpose | Why this choice |
|---|---|---|
| `react`, `react-dom` | UI runtime | Required by the master spec |
| `react-router-dom` | Routing, nested layouts, lazy routes, guards | Declarative public/protected routing |
| `tailwindcss`, `@tailwindcss/vite` | Utility-first styling + design tokens | Fast, consistent responsive UI |
| `motion` | Animation (`motion/react`) | Spec requires Motion/Framer Motion ecosystem; `LazyMotion` keeps bundle lean |
| `lucide-react` | Icons | Spec requires Lucide; consistent, tree-shakeable |
| `class-variance-authority` | Component variants | shadcn/ui pattern |
| `clsx`, `tailwind-merge` | Conditional classes + conflict resolution | shadcn/ui `cn()` utility |
| `tw-animate-css` | Small CSS animation utilities | shadcn/ui compatibility; complements Motion |
| `sonner` | Toast notifications | Accessible, lightweight feedback |
| `@fontsource-variable/inter` | Body typeface, self-hosted | No Google Fonts request; privacy/performance |
| `@fontsource-variable/plus-jakarta-sans` | Display/heading typeface, self-hosted | Bold, modern marketplace identity |

### 1.2 shadcn/ui primitives

shadcn/ui is **not a runtime package**; its components are copied into `src/components/ui`. The underlying Radix primitives are installed as needed:

- `@radix-ui/react-slot`
- `@radix-ui/react-dialog`
- `@radix-ui/react-alert-dialog`
- `@radix-ui/react-dropdown-menu`
- `@radix-ui/react-avatar`
- `@radix-ui/react-separator`
- `@radix-ui/react-label`
- `@radix-ui/react-tabs`
- `@radix-ui/react-select`
- `@radix-ui/react-tooltip`
- `@radix-ui/react-scroll-area`
- `@radix-ui/react-switch`
- `@radix-ui/react-checkbox`
- `@radix-ui/react-popover`
- `@radix-ui/react-slider`
- `@radix-ui/react-progress`
- `@radix-ui/react-accordion`

Only install primitives used by a shipped component. The CLI adds them automatically.

### 1.3 State, data, and forms

| Package | Purpose |
|---|---|
| `@tanstack/react-query` | Server-state caching, retries, infinite queries, invalidation |
| `zustand` | Ephemeral UI state (nav, filter drawer, compare tray) |
| `react-hook-form` | Form state and validation |
| `zod` | Schema validation shared by forms and feature boundaries |
| `@hookform/resolvers` | Zod resolver for React Hook Form |
| `@supabase/supabase-js` | Auth, PostgREST, Realtime, Storage, Edge Functions |

### 1.4 Dates, money, and files

| Package | Purpose |
|---|---|
| `date-fns` | Date formatting/manipulation |
| `date-fns-tz` | IANA timezone conversion for availability/bookings |
| `browser-image-compression` | Client-side avatar compression before upload (free, avoids paid image transformations) |

`Intl.NumberFormat` handles NPR/currency formatting without a money library. Prices are stored as `numeric`, never floats.

### 1.5 Future/conditional dependencies

Do not install until the phase is approved:

| Feature | Candidate | Free path | Notes |
|---|---|---|---|
| Video classroom | Jitsi Meet iframe / external link | Public Jitsi is free but not production-grade; self-hosted Jitsi is free but needs a server | Keep provider abstraction in `classrooms` |
| Video classroom | LiveKit | Self-hosted open source; LiveKit Cloud free tier | Later |
| Maps/geocoding | Leaflet + OpenStreetMap tiles | Free, attribution required | No paid Maps API |
| Geocoding | Nominatim | Free with strict usage policy | Cache results; do not bulk geocode |
| Charts | Recharts | Free/open source | Only if admin needs charts; CSS bars may suffice |
| Rich text | Markdown + sanitizer | Free | Only if needed; plain text is safer |

---

## 2. Development Dependencies

| Package | Purpose |
|---|---|
| `vite` | Build/dev server |
| `@vitejs/plugin-react` | React fast refresh/JSX |
| `typescript` | Type checking |
| `@types/node`, `@types/react`, `@types/react-dom` | Type definitions |
| `oxlint` | Fast linting (Vite template default) |
| `prettier` | Formatting |
| `prettier-plugin-tailwindcss` | Class sorting |
| `vitest` | Unit/integration test runner |
| `jsdom` | DOM environment for component tests |
| `@testing-library/react` | Component testing |
| `@testing-library/jest-dom` | DOM matchers |
| `@testing-library/user-event` | Realistic user interactions |
| `@playwright/test` | End-to-end browser tests |
| `supabase` (via `npx`) | CLI for migrations, types, local stack when Docker is available |

### 2.1 Tooling notes

- Docker is **not installed** on the current Windows machine. Use a hosted Supabase development project and `npx supabase db push`; the local stack (`supabase start`) is optional and requires Docker Desktop/WSL2.
- `supabase` can be invoked with `npx supabase@latest` without a global install.
- TypeScript is the Vite template version; do not downgrade without checking shadcn/Motion compatibility.
- No ESLint config is required by the master spec; oxlint is used for speed. If the team prefers ESLint, add it without removing oxlint.

---

## 3. Backend Dependencies (Supabase)

Supabase provides managed services; no npm backend framework is required.

| Capability | Supabase service | Free-tier notes |
|---|---|---|
| Auth | Supabase Auth | 50,000 MAU; custom SMTP included; email rate limits apply |
| Database | PostgreSQL | 500 MB; 2 active free projects; paused after 1 week inactivity |
| API | PostgREST | Unlimited API requests; RLS required |
| Realtime | Supabase Realtime | 200 concurrent connections; 2M messages/month |
| Files | Supabase Storage | 1 GB; 50 MB max upload; no image transformations |
| Server logic | Edge Functions | 500,000 invocations/month |
| Scheduling | None currently configured | Booking RPCs lazily expire stale requests; optional scheduled maintenance may be added after operational review |
| Search | PostgreSQL `pg_trgm`/FTS | Included; no external search service |
| Backups | None on Free | Scheduled `pg_dump` to free object storage |

See `docs/SERVICE_LIMITS.md` for paid triggers and alternatives.

---

## 4. Dependency Rules

1. **No paid runtime dependency.** If a package requires a license, use an open-source alternative or ask for approval.
2. **No duplicate state libraries.** TanStack Query for server state, Zustand for local UI state. Do not add Redux, MobX, Jotai, or Recoil.
3. **No second form library.** React Hook Form + Zod only.
4. **No second router.** React Router only.
5. **No UI kit that fights the design system.** shadcn/ui + Radix only; do not add MUI, Chakra, Ant, or Bootstrap.
6. **No icon pack beyond Lucide** unless a specific icon is missing; add an inline SVG instead of a second pack.
7. **No moment.js.** Use `date-fns`/`date-fns-tz` and `Intl`.
8. **No jQuery or lodash-by-default.** Use native APIs; add a focused utility only if justified.
9. **Audit before adding.** Check bundle size, license, maintenance, and free-tier implications.
10. **Lockfile is committed.** `npm ci` is the reproducible install command.

---

## 5. Install Commands

```bash
# install runtime + dev dependencies
npm install

# add a shadcn component (example)
npx shadcn@latest add button card input label sheet dropdown-menu avatar badge separator skeleton tooltip tabs

# Supabase CLI (no global install required)
npx supabase@latest --version

# type generation (after linking a project)
npx supabase gen types typescript --linked > src/types/database.types.ts

# quality gates
npm run typecheck
npm run lint
npm run test
npm run build
```

---

## 6. Version Policy

- Use the versions resolved in `package-lock.json` for reproducibility.
- Upgrade in small batches; run typecheck, tests, and build after each upgrade.
- Pin major versions in `package.json`; allow patch/minor updates through the lockfile.
- Re-check shadcn/ui compatibility before upgrading Tailwind or React major versions.
- Do not upgrade to a canary/RC build for the MVP.
