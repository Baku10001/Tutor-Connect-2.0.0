# TutorConnect — Paid Services, Free Tiers, and Alternatives

**Rule from the master spec:** Do not introduce paid services or mandatory subscriptions during initial development. Verify current free-tier restrictions before relying on a service.  
**Checked:** December 2026. Pricing and limits change; confirm on the provider’s pricing page before launch.

---

## 1. Summary

| Service | Paid trigger | Free path | MVP decision |
|---|---|---|---|
| Supabase | >500 MB DB, >1 GB storage, >5 GB egress, >200 realtime connections, no backups, paused projects | Free: 500 MB DB, 1 GB storage, 5 GB egress, 50k MAU, 200 realtime connections, 2M realtime messages, 500k Edge Function invocations, 2 projects | Use Free; enforce upload limits; schedule exports; keep project active |
| Cloudflare Pages | >500 builds/month, >20k files, >25 MiB per asset, advanced needs | Free: 500 builds/month, 20k files, 25 MiB asset, 100 custom domains, unlimited requests/bandwidth | Use Free |
| Custom domain | Domain registration | `*.pages.dev` subdomain | Use `pages.dev` for MVP; buy a domain only if required |
| Transactional email | Higher volume, branded/removal of Supabase branding, advanced deliverability | Supabase Auth email (rate-limited); Resend/Brevo free tiers; custom SMTP included in Supabase Free | Use Supabase Auth + free SMTP provider; verify limits |
| File storage >1 GB | Large PDFs/videos, many materials | Supabase 1 GB; Cloudflare R2 free 10 GB; Backblaze B2 10 GB; external links | Enforce 2/10/25/20 MB limits; use external links for large video |
| Video classroom | Production-grade embedded video, recording, large groups | Jitsi Meet public (not production), self-hosted Jitsi/LiveKit (server cost), free tiers of LiveKit/Daily | Defer Phase 8; use external meeting links in MVP |
| Maps/geocoding | Google Maps/Mapbox usage | OpenStreetMap + Leaflet/Nominatim (usage policy), browser geolocation, manual city/area | No paid maps; city/area filters first |
| Search | Algolia/Meilisearch Cloud | PostgreSQL `pg_trgm`/FTS | Use Postgres; revisit only if search quality demands |
| Realtime | >200 concurrent connections, >2M messages | Supabase Free; Ably/Pusher free tiers; self-host Soketi | Use Supabase Realtime |
| Error monitoring | Sentry paid volume | Sentry Free (limited events), GlitchTip self-host, Supabase logs | Optional Sentry Free; console + logs for MVP |
| Analytics | Plausible/paid analytics | Cloudflare Web Analytics, Umami self-host/cloud free, GA4 | Cloudflare Web Analytics or none |
| Uptime monitoring | Paid monitors | UptimeRobot Free, Better Stack Free | UptimeRobot Free |
| Backups | Supabase Pro daily backups | `pg_dump` via GitHub Actions to R2/B2/local encrypted storage | Implement scheduled export before launch |
| CI/CD | GitHub Actions over free minutes for private repos | GitHub Actions free (2,000 min/month private; unlimited public), Cloudflare builds | Use Cloudflare Pages builds + GitHub Actions for migrations/backups |
| Design assets | Stock illustrations/fonts | Lucide, Google Fonts (self-host via Fontsource), unDraw, CSS/SVG compositions | Use free assets; no stock photo subscription |
| Push notifications | OneSignal paid volume | Firebase Cloud Messaging (free), Web Push + VAPID (free) | Later; in-app first |
| Email inbox/support | Google Workspace/Zoho paid | Cloudflare Email Routing (forwarding), Zoho Mail free tier, Gmail | Free forwarding address |
| Database alternative | Supabase Pro if limits exceeded | Neon Free, self-hosted Postgres, Railway/Render free trials (short-lived) | Stay on Supabase Free; self-host only as a last resort |
| Auth alternative | Clerk/Auth0 paid MAU | Supabase Auth 50k MAU; Clerk/Auth0 free tiers | Supabase Auth |

---

## 2. Supabase Free Tier — Current Limits and Risks

Official pricing: https://supabase.com/pricing

| Resource | Free | Risk | Mitigation |
|---|---|---|---|
| Database | 500 MB | Materials metadata, messages, and indexes can grow | Paginate/archive messages; avoid storing files in DB; monitor size |
| Storage | 1 GB | PDFs/PPTX and avatars consume space | Limits: avatar 2 MB, certificate 10 MB, material 25 MB, attachment 10 MB; compress images; external links for large video |
| Egress | 5 GB | File downloads and API traffic | Signed URLs, caching, limits, avoid large images |
| MAU | 50,000 | Unlikely for a college MVP | Monitor |
| Realtime | 200 concurrent / 2M messages/month | Chat + notifications | One channel per feature, clean up subscriptions; fallback to refetch |
| Edge Functions | 500,000 invocations/month | Email/video/cron | Prefer SQL RPC/triggers; use cron sparingly |
| Projects | 2 active | Dev + prod | Keep demo active; pause unused |
| Backups | None | Data loss | Scheduled `pg_dump` export; document restore |
| Inactivity | Project paused after 1 week | Demo goes offline | Weekly health ping or manual unpause; keep a cron/CI ping |
| Logs | 1 day | Hard to debug | Sentry Free or local logs during development |
| Image transformations | Not included | Large avatars | Client-side compression; no transformation URLs |
| Max upload | 50 MB | Large materials | Stricter app limits |
| Custom SMTP | Included | Default email rate limits | Configure Resend/Brevo free SMTP |

**Paid trigger:** Pro starts at $25/month and includes 8 GB database, 100 GB storage, 250 GB egress, 100k MAU, daily backups, no pausing. Do not upgrade without approval. Free alternatives for a college MVP: stay under limits, export backups, use external file links.

---

## 3. Cloudflare Pages Free Tier

Official limits: https://developers.cloudflare.com/pages/platform/limits/

| Resource | Free |
|---|---|
| Builds | 500/month, 1 concurrent, 20-minute timeout |
| Files | 20,000 per site |
| Single asset | 25 MiB |
| Custom domains | 100 per project |
| Requests/bandwidth | No additional charge for static asset requests (Cloudflare’s standard Pages model) |
| Deployments | 100 most recent + current production; older than 30 days deleted |

**Paid trigger:** Pro/Business for more builds/concurrency/domains. The MVP does not need it.

**Free alternatives:** Vercel Hobby, Netlify Free, GitHub Pages (SPA fallback needs a workaround). Cloudflare Pages is the specified choice and is sufficient.

---

## 4. Transactional Email

Supabase Auth sends verification and password-recovery emails. The default service is rate-limited; custom SMTP is included on Free.

| Provider | Free path | Notes |
|---|---|---|
| Supabase default email | Included | Lowest setup; rate limits; Supabase branding; not ideal for production volume |
| Resend | Free tier (historically 3,000 emails/month, 100/day) | Verify current limits; good developer experience; custom SMTP |
| Brevo | Free plan (historically 300 emails/day) | Verify current limits; custom SMTP; EU-based |
| Mailtrap | Free testing | Not a production sender |
| Gmail SMTP | Free but not for bulk/transactional | Avoid for production; deliverability/terms risk |
| Cloudflare Email Routing | Free forwarding | Receiving only; not transactional sending |

**Current development path:** The owner reports using Brevo SMTP and resolving its SMTP-key IP-block issue. Verify signup, confirmation, resend, recovery, and sender authentication end-to-end before treating email as launch-ready. If limits are exceeded, email verification/recovery is the first feature to degrade. Do not add a paid email plan without approval.

---

## 5. Storage Beyond 1 GB

| Option | Free path | Trade-off |
|---|---|---|
| Supabase Storage | 1 GB included | Integrated RLS/signed URLs; small limit |
| Cloudflare R2 | 10 GB-month free storage; free egress via Workers; may require a payment method | Requires Workers/signed URL logic; not integrated with Supabase RLS |
| Backblaze B2 | 10 GB free | Egress limits; separate auth |
| Cloudinary | Free credits (image-focused) | Not ideal for PDFs/PPTX |
| ImageKit | Free bandwidth tier | Image-focused |
| YouTube/Vimeo unlisted | Free | For intro videos only; not private course materials |
| External links (Google Drive/OneDrive) | Free | No access control integration; use only for optional intro videos, not graded materials |

**Recommendation:** Keep materials on Supabase Storage with strict limits. Use YouTube/Vimeo for intro video URLs. If storage becomes the blocker, move only large materials to R2 with a signed-URL Edge Function; do not make the bucket public.

---

## 6. Video Classroom

The master spec says the integrated classroom must not block the initial marketplace release. Phase 8 is conditional.

| Option | Free path | Production risk |
|---|---|---|
| External meeting link (Google Meet/Zoom/Jitsi) | Free consumer plans | Link sharing/security depends on provider; no embedded UX |
| Jitsi Meet public | Free | Public infrastructure; not guaranteed; rooms can be insecure if not configured |
| Self-hosted Jitsi | Open source; server cost | Needs a VPS (paid) or institutional server; maintenance |
| LiveKit self-hosted | Open source; server cost | WebRTC/TURN infrastructure; maintenance |
| LiveKit Cloud | Free tier | Verify minutes/participants; paid beyond |
| Daily.co | Free tier | Verify minutes; paid beyond |
| Agora | Free minutes | Paid beyond; vendor lock-in |

**Recommendation for MVP:** Store a `classrooms` row with `provider = 'external'` and a participant-only `meeting_url`. Tutors can paste a Google Meet/Zoom/Jitsi link. Do not claim a secure embedded classroom until Phase 8 is implemented and tested. When Phase 8 is approved, abstract the provider behind `classrooms.provider` and an Edge Function.

---

## 7. Maps, Location, and Geocoding

| Option | Free path | Trade-off |
|---|---|---|
| City/area text filters | Free | No distance calculation; matches the “approximate location” requirement |
| Browser geolocation + Haversine | Free | Requires user consent; tutor coordinates needed |
| OpenStreetMap tiles + Leaflet | Free, attribution required | Tile usage policy; no geocoding |
| Nominatim | Free, strict usage policy | Rate-limited; cache; no bulk geocoding |
| Google Maps/Mapbox | Paid beyond free credits | Requires billing account; avoid |

**Recommendation:** Use city/area/service-area text for MVP. If coordinates are added, store optional `latitude`/`longitude` on tutor service areas and use Haversine for “nearby” sorting; do not integrate a paid map. Never display a tutor’s residential address publicly.

---

## 8. Search

| Option | Free path | Trade-off |
|---|---|---|
| PostgreSQL `pg_trgm` + FTS | Included in Supabase | Good enough for MVP; indexes consume DB size |
| Meilisearch self-hosted | Open source; server cost | Extra infrastructure |
| Meilisearch Cloud | Free trial/tier | Paid beyond; another service |
| Algolia | Free starter tier | Paid beyond; vendor lock-in |
| Typesense Cloud | Free trial | Paid |

**Recommendation:** PostgreSQL only. Use trigram indexes on name/headline/subject; avoid indexing full bios if DB size is tight.

---

## 9. Realtime

| Option | Free path | Trade-off |
|---|---|---|
| Supabase Realtime | 200 concurrent, 2M messages/month | Included; RLS |
| Ably | Free tier | Another SDK/service |
| Pusher | Free tier | Another SDK/service |
| Self-hosted Soketi | Open source | Server/maintenance |

**Recommendation:** Supabase Realtime. Keep one channel per conversation/notification scope; unsubscribe on unmount; fallback to query refetch.

---

## 10. Monitoring, Analytics, and Backups

| Need | Free option | Notes |
|---|---|---|
| Error tracking | Sentry Free; GlitchTip self-host | Sentry free event limit; verify |
| Uptime | UptimeRobot Free; Better Stack Free | 5-minute checks may be enough |
| Analytics | Cloudflare Web Analytics; Umami self-host/cloud free; GA4 | Privacy-friendly preferred |
| Logs | Supabase 1-day logs; browser console | Not enough for production; add Sentry Free |
| Backups | `pg_dump` via GitHub Actions to Cloudflare R2/Backblaze B2/local encrypted drive | Supabase Free has no automatic backups |
| CI/CD | GitHub Actions free; Cloudflare Pages builds | Use GitHub secrets for DB URL/keys |
| Project management | GitHub Projects, Trello Free, Notion Free | Keep task checklist in repo |

**Backup recipe:** A weekly GitHub Action runs `pg_dump --format=custom`, encrypts with `gpg`/age, uploads to a private R2/B2 bucket, and records the object key. Test a restore into a disposable project before relying on it.

---

## 11. Domains and Support Inbox

| Need | Paid | Free alternative |
|---|---|---|
| Custom domain | ~$10–15/year | `*.pages.dev` subdomain |
| DNS/TLS | Free on Cloudflare | Cloudflare DNS + Universal SSL |
| Support inbox | Google Workspace/Zoho paid | Cloudflare Email Routing to a personal inbox; Zoho Mail free tier (verify) |
| Social accounts | Free | Create only when the project has real accounts; do not ship dead social links |

**Recommendation:** Launch on `pages.dev`. Buy a domain only if the institution requires it. Use a `mailto:` support link until a support inbox exists.

---

## 12. Free-Tier Guardrails for This Project

1. **Upload limits:** avatar 2 MB, certificate 10 MB, material 25 MB, message attachment 10 MB, assignment submission 20 MB.
2. **No video hosting:** intro video is an external URL; classroom is an external link until Phase 8.
3. **Message pagination:** load 30 messages per page; do not fetch entire history.
4. **Tutor search pagination:** 12 cards per page; count query bounded by filters.
5. **Image compression:** client-side before avatar upload.
6. **No image transformations:** do not rely on Supabase transformation URLs.
7. **Backups:** scheduled export; document restore.
8. **Project activity:** weekly ping or manual unpause during evaluation.
9. **Email:** custom SMTP free tier; monitor quota.
10. **No paid upgrade without approval.** If a limit is reached, document the blocker and choose a free alternative before spending.

---

## 13. Cost Decision Log

| Date | Decision | Reason | Approved by |
|---|---|---|---|
| 2026-12-12 | Supabase Free + Cloudflare Pages Free | Master spec free-tier rule | Pending |
| 2026-12-12 | No paid maps; city/area filters | No geocoding requirement; avoid billing | Pending |
| 2026-12-12 | External meeting links for MVP | Classroom explicitly non-blocking | Pending |
| 2026-12-16 | Brevo SMTP for development auth; IP-block issue reported resolved, delivery still unverified | Use configured free-tier sender; confirm inbox delivery and domain authentication before launch | Product owner (development) |
| 2026-12-12 | Scheduled `pg_dump` exports | Free tier has no backups | Pending |

Update this log whenever a paid service is proposed.
