# TutorConnect — Design System

**Version:** Phase 1 foundation through Phase 9 workspaces and administration  
**Source direction:** `Plan.md`, Section 4 (Design Direction and Visual Identity)  
**Implementation:** Tailwind CSS v4 CSS variables, shadcn/ui conventions, Radix primitives, Motion, Lucide React  
**Status:** Implemented across the public site, auth, dashboards, learning, messaging, classroom, and admin surfaces in `src/index.css` and `src/components/ui/*`

---

## 1. Brand idea

**Knowledge in motion.**

TutorConnect should feel like a premium learning company, not a school administration portal. The marketing surface is expressive: oversized type, deep gradients, floating learning objects, and confident motion. The working product is calm: clear hierarchy, predictable controls, readable tables, accessible forms, and no decoration that competes with a task.

The visual language reinterprets a bold sneaker-landing-page aesthetic for education:

- **Energy without noise:** large type and gradients, but a restrained number of colours.
- **Depth without skeuomorphism:** soft shadows, translucent surfaces, orbiting shapes.
- **Motion with purpose:** entrance, hover, and scroll reveals; nothing loops aggressively in the user's peripheral vision.
- **Education-specific objects:** books, caps, subject marks, calendars, maps, chat, and progress — never sneaker imagery or copied branding.

---

## 2. Colour system

### 2.1 Brand palette

| Token | Hex | Role |
|---|---|---|
| `--brand-purple` | `#4C1D95` | Primary action, deep brand surface |
| `--brand-violet` | `#6D28D9` | Gradient midpoint, interactive highlight |
| `--brand-lavender` | `#C4B5FD` | Soft accents, illustrations, tints |
| `--brand-lavender-soft` | `#F4EFFF` | Section backgrounds, selected states |
| `--brand-cyan` | `#06B6D4` | Electric accent, focus glow, highlights |
| `--brand-blue` | `#2563EB` | Secondary accent, informational states |
| `--brand-navy` | `#120B2E` | Dark surfaces, footer, tutor CTA |
| `--brand-navy-soft` | `#1D1440` | Cards on dark surfaces |
| `--brand-ink` | `#211B33` | Primary text |
| `--brand-ink-muted` | `#665E7A` | Secondary text |
| `--brand-paper` | `#FBF9FF` | Page background |
| `--brand-white` | `#FFFFFF` | Cards, inverse text |

### 2.2 Semantic tokens

| Token | Light value | Usage |
|---|---|---|
| `--background` | `#FBF9FF` | Application background |
| `--foreground` | `#211B33` | Primary text |
| `--card` | `#FFFFFF` | Cards and panels |
| `--card-foreground` | `#211B33` | Card text |
| `--popover` | `#FFFFFF` | Menus, popovers |
| `--primary` | `#4C1D95` | Primary buttons, links |
| `--primary-foreground` | `#FFFFFF` | Text on primary |
| `--secondary` | `#F4EFFF` | Soft lavender surfaces |
| `--secondary-foreground` | `#3B1D78` | Text on secondary |
| `--muted` | `#F3F0FA` | Muted surfaces |
| `--muted-foreground` | `#665E7A` | Secondary text |
| `--accent` | `#E9FDFF` | Cyan-tinted hover/selected |
| `--accent-foreground` | `#0E4E5C` | Text on accent |
| `--destructive` | `#DC2626` | Error/destructive |
| `--border` | `#E6DFF4` | Default borders |
| `--input` | `#E6DFF4` | Input borders |
| `--ring` | `#7C3AED` | Focus ring |
| `--success` | `#15803D` | Success text/icon |
| `--warning` | `#B45309` | Warning text/icon |
| `--info` | `#1D4ED8` | Informational text/icon |

### 2.3 Usage rules

- Purple is the brand anchor. Do not introduce orange, pink, or teal families outside the defined palette.
- Cyan is an accent, not a body-text colour on white (contrast is insufficient). Use cyan on navy or as a decorative fill.
- Success/warning/error colours are functional and always paired with text or an icon.
- Long-form marketing sections alternate between paper, light lavender, white, and navy. Do not stack more than two saturated surfaces without a neutral break.
- Gradients may use purple → violet → cyan. Do not create multi-hue rainbow gradients.
- Ensure 4.5:1 contrast for body text and 3:1 for large text and UI boundaries.

### 2.4 Gradient recipes

```css
/* Brand action / hero accent */
linear-gradient(120deg, #4c1d95 0%, #7c3aed 48%, #06b6d4 100%)

/* Deep surface glow */
radial-gradient(circle at 25% 20%, rgba(124, 58, 237, 0.55), transparent 45%),
radial-gradient(circle at 80% 80%, rgba(6, 182, 212, 0.35), transparent 45%)

/* Soft page wash */
radial-gradient(circle at 15% 10%, rgba(196, 181, 253, 0.45), transparent 38%),
radial-gradient(circle at 85% 20%, rgba(6, 182, 212, 0.18), transparent 34%)
```

---

## 3. Typography

### 3.1 Families

| Role | Family | Fallback |
|---|---|---|
| Display / headings | Plus Jakarta Sans Variable | `ui-sans-serif`, `system-ui`, `sans-serif` |
| Body / UI | Inter Variable | `ui-sans-serif`, `system-ui`, `sans-serif` |

Both are self-hosted through `@fontsource-variable/*`; no Google Fonts request at runtime.

### 3.2 Scale

| Style | Size | Line height | Weight | Tracking |
|---|---|---|---|---|
| Display XL (hero) | `clamp(3.4rem, 7vw, 7rem)` | `0.88` | 800 | `-0.055em` |
| Display L | `clamp(2.6rem, 5vw, 4.5rem)` | `0.95` | 800 | `-0.045em` |
| Display M | `clamp(2.1rem, 3.6vw, 3.25rem)` | `1.02` | 800 | `-0.035em` |
| Heading 1 | `2.25rem` / 36 px | `1.1` | 750 | `-0.03em` |
| Heading 2 | `1.75rem` / 28 px | `1.2` | 700 | `-0.02em` |
| Heading 3 | `1.25rem` / 20 px | `1.3` | 650 | `-0.01em` |
| Body L | `1.125rem` / 18 px | `1.7` | 400 | `0` |
| Body | `1rem` / 16 px | `1.65` | 400 | `0` |
| Body S | `0.875rem` / 14 px | `1.55` | 400 | `0` |
| Label | `0.75rem` / 12 px | `1.4` | 650 | `0.08em`, uppercase |

### 3.3 Rules

- Marketing pages use display type aggressively; functional pages use Heading 1–3 and Body.
- Headings use `font-display`; body and controls use `font-sans`.
- Do not use more than three type sizes in one card.
- Avoid all-caps for paragraphs. All-caps is reserved for the hero, eyebrow labels, and compact badges.
- Numerals in tables and prices use tabular figures where supported.
- Maximum body line length: `65ch` for prose, narrower for cards.

---

## 4. Spacing, layout, and shape

### 4.1 Spacing scale

Use the Tailwind 4 px scale. Preferred section rhythm:

| Context | Padding |
|---|---|
| Marketing section | `py-20 sm:py-24 lg:py-32` |
| Compact page header | `pt-16 pb-12 sm:pt-20 lg:pt-24` |
| Container | `max-w-7xl`, `px-4 sm:px-6 lg:px-8` |
| Card interior | `p-6 sm:p-8` |
| Stack gap | `gap-3` (tight), `gap-6` (standard), `gap-10` (sections) |
| Grid gap | `gap-4 sm:gap-6 lg:gap-8` |

### 4.2 Container widths

- `max-w-7xl` (80 rem): default page container.
- `max-w-4xl` (56 rem): long-form prose and legal pages.
- `max-w-3xl` (48 rem): centered section intros.
- `max-w-xl` (36 rem): auth and compact forms.

### 4.3 Radii

| Token | Value | Usage |
|---|---|---|
| `--radius-sm` | `0.75rem` / 12 px | Inputs, small controls |
| `--radius-md` | `1rem` / 16 px | Buttons that are not pills, nested cards |
| `--radius-lg` | `1.5rem` / 24 px | Standard cards |
| `--radius-xl` | `2rem` / 32 px | Feature cards, panels |
| `--radius-2xl` | `2.75rem` / 44 px | Hero panels, large surfaces |
| Pill | `9999px` | Buttons, badges, nav shell |

### 4.4 Shadows

| Token | Value | Usage |
|---|---|---|
| `--shadow-soft` | `0 18px 45px -24px rgba(46, 16, 101, 0.28)` | Cards |
| `--shadow-lift` | `0 26px 70px -30px rgba(46, 16, 101, 0.38)` | Hover/elevated panels |
| `--shadow-glow` | `0 20px 60px -22px rgba(109, 40, 217, 0.55)` | Primary CTA/hero card |
| `--shadow-inset` | `inset 0 1px 0 rgba(255,255,255,0.18)` | Glass highlights |

Keep shadows soft and purple-tinted, never hard black drop shadows.

---

## 5. Components

### 5.1 Buttons

- Pill shape by default.
- Height: 44 px default, 36 px small, 52 px large; 44 px icon minimum.
- Variants: `default` (purple), `gradient` (brand gradient), `secondary` (lavender), `outline`, `ghost`, `dark`, `link`, `destructive`.
- Hover: slight darken/brighten, lift 1–2 px; active: press down 1 px.
- Focus: 3 px brand ring with offset.
- Pending: spinner + unchanged width where practical; disabled state must remain legible.
- Icons are 16–18 px and never the only label for a destructive action.

### 5.2 Badges

- Pill, 28–32 px tall, 12 px semibold label.
- Variants: neutral lavender, outline, cyan tint, success, warning, danger, inverse.
- Badges communicate status, not primary actions. Do not make a badge look like a button.

### 5.3 Cards

- White or lavender surface, 24–32 px radius, 1 px border, soft shadow.
- Interactive cards lift 4–6 px on hover and expose a visible focus ring.
- Cards never contain more than one primary action.
- Dark cards use navy with white text and a cyan/violet glow.

### 5.4 Navigation

- Desktop: floating glass pill, max-width container, logo left, links center, auth actions right.
- Signed in on desktop: the center links are replaced by a role-specific workspace search form (student tutors, tutor students, admin user accounts) that submits to the filtered destination via `?q=`; below `lg`, the main header menu Sheet carries the full role workspace links with icons and active states (plus role label/description and Dashboard / Log out actions).
- Workspace dashboards: sticky role sidebar at `lg` and wider; below `lg`, there is no separate workspace card or second menu button — the main header's outlined rounded-xl menu button opens the same role links in a right-hand Sheet that closes on navigation.
- Active link: subtle lavender fill plus a purple dot or underline.
- Mobile: logo + menu button; a Radix Dialog sheet from the right with large links and auth actions. Focus is trapped, Escape closes, and the trigger is restored.
- Header is sticky with `backdrop-blur` and a translucent paper background.
- Do not hide primary auth actions on mobile; place them in the sheet.

### 5.5 Forms

- Labels always visible; placeholders are examples, not labels.
- Input height 44–48 px, 12–16 px radius, 1 px border, clear focus ring.
- Help text above errors; error text is specific and announced.
- Required fields are marked; optional fields are labelled.
- Disabled and read-only states are visually distinct.
- Submit buttons show pending state and prevent double submission.
- Destructive actions use a confirmation dialog with an explicit action label.

### 5.6 Tabs and accordions

- Tabs use Radix; arrow keys move between triggers; the active trigger has a filled pill.
- Accordions use Radix; the whole header row is the trigger; chevron rotates.
- Content animates open/close; reduced motion disables the animation.

### 5.7 Feedback states

| State | Pattern |
|---|---|
| Loading | Layout-preserving skeletons or inline spinners; never a blank page |
| Empty | Icon/illustration + honest explanation + relevant next action |
| Error | Human-readable summary + retry + support path; no stack traces |
| Success | Inline confirmation and/or toast; do not rely on colour alone |
| Unauthorized | Explanation + sign-in/role-appropriate link |
| Offline | Retry and cached-data indication where possible |

### 5.8 Toasts

- Sonner, top-center on desktop, top on mobile.
- Success 4 s, error 7 s, actionable messages include a link.
- Never use a toast as the only error message for a form field.

### 5.9 Empty states and honesty

The master specification forbids fabricated tutors, reviews, statistics, and testimonials. The design system therefore includes a first-class **honest empty state**:

- State what is not available and why.
- Offer a real next step (become a tutor, read how verification works, return home).
- Never use lorem ipsum, fake people, fake ratings, or invented counters in production.
- A "coming soon" notice is acceptable only during a named development phase and must be removed before launch.

---

## 6. Motion

### 6.1 Principles

1. Motion explains change: entrance, hierarchy, connection, or feedback.
2. Marketing may be expressive; dashboards are restrained.
3. Nothing essential depends on animation.
4. Respect `prefers-reduced-motion` globally and via `MotionConfig reducedMotion="user"`.

### 6.2 Tokens

| Motion | Duration | Easing |
|---|---|---|
| Micro feedback (hover, press) | 150–220 ms | `ease-out` |
| Standard entrance | 500–650 ms | `[0.22, 1, 0.36, 1]` |
| Page transition | 300–400 ms | `ease-out` |
| Hero stagger | 80–120 ms between items | `[0.22, 1, 0.36, 1]` |
| Ambient float | 6–10 s loop | `ease-in-out` |
| Background blob | 18–24 s loop | `ease-in-out` |

### 6.3 Patterns

- Hero: staggered fade/translate for eyebrow, heading, copy, CTAs, and proof row.
- Sections: `whileInView` fade/translate with `once: true`, 20% visibility.
- Cards: hover lift + shadow, 4–6 px maximum.
- Page change: fade + 8 px rise, 300 ms; no horizontal slide that hides content.
- Ambient floating cards: slow y-axis drift, 8–14 px.
- Background gradients: slow scale/translate, never distracting.
- Use `LazyMotion` with `domAnimation` and `m` components to keep the bundle lean.

### 6.4 Reduced motion

- Disable transforms, parallax, looping floats, and page slides.
- Keep opacity changes short or remove them.
- Ensure anchor scrolling is instant.
- Test with OS-level reduced motion enabled.

---

## 7. Iconography and illustration

- Lucide React only; 16 px for inline, 20 px for controls, 24–32 px for feature icons.
- Icons are decorative unless they carry meaning; pair with text or an accessible label.
- Custom illustrations are built from CSS/SVG: orbs, rings, grids, subject tiles, abstract book/cap forms.
- No stock photos of fake tutors. Real profile photos come from verified users in Phase 3.
- Subject icons: Mathematics (`Sigma`), Science (`FlaskConical`), Languages (`Languages`), Programming (`Code2`), Test Prep (`Target`), Music (`Music2`), Business (`BriefcaseBusiness`), Art (`Palette`).
- Illustration containers must scale without clipping at 320 px width.

---

## 8. Page patterns

### 8.1 Marketing pages

- Hero with oversized display type and a visual composition.
- Alternating paper/lavender/navy sections.
- One primary CTA per section; secondary actions are links or outline buttons.
- Generous whitespace, 65ch prose, bold section intros.
- Trust cues are factual: verification, privacy, online/in-person, real reviews only.

### 8.2 Workspace pages (Phases 3–9)

- Page header: title, one-line description, primary action.
- Filter/search bar in a bordered panel.
- Content in cards/tables with consistent 24 px radius and 16–24 px padding.
- Dashboards use a 12-column grid; side navigation collapses to a sheet on mobile.
- Booking, messaging, and admin screens prioritize density and legibility over gradients.
- No decorative blobs behind forms or tables.

### 8.3 Auth pages (Phase 2)

- Split layout on desktop: brand panel (navy/gradient) + form panel (white).
- Single column on mobile with the brand mark at the top.
- One task per screen; show role selection before the registration form.
- Clear verification and password-recovery messaging.

### 8.4 System states

- Lazy-route fallback: announced status, centered mark, and reduced-motion-safe spinner.
- Route error: focused heading, non-technical explanation, reload action, and a safe path home. Never expose stack traces or internal identifiers.
- Empty state: icon, honest title, what will appear later, and the next action available today.
- 404 remains a distinct page from a runtime error so support can tell them apart.

---

## 9. Content voice

- Confident, warm, direct. Short sentences. No corporate filler.
- Use "you" and "your"; avoid "users" in customer-facing copy.
- Explain what is true today. Do not imply a launched feature that is still a phase.
- Error copy: what happened, why, and how to fix it.
- Empty copy: what will appear, when, and what the user can do now.
- Never fabricate testimonials, ratings, tutor counts, or "trusted by" logos.

---

## 10. Accessibility requirements

- Semantic landmarks: one `header`, one `main`, one `footer`; skip link to `#main-content`.
- Heading order never skips levels for visual convenience.
- All interactive elements are keyboard reachable with a visible focus ring.
- Touch targets at least 44 × 44 px.
- Dialog/Sheet focus trap and Escape handling via Radix.
- Form errors linked with `aria-describedby`; required state exposed.
- Status is never conveyed by colour alone.
- Images have alt text; decorative illustrations are `aria-hidden`.
- Body text contrast ≥ 4.5:1; large text/UI ≥ 3:1.
- `prefers-reduced-motion` support is mandatory.
- Zoom to 200% must not cause horizontal scrolling for text content.
- Test at 320 px, 390 px, 768 px, 1024 px, 1440 px.

---

## 11. Responsive rules

| Breakpoint | Behaviour |
|---|---|
| `< 640px` | Single column, stacked hero, compact cards, sheet navigation, 16 px page padding |
| `640–1023px` | Two-column grids where content allows, larger type, 24 px gutters |
| `1024–1279px` | Desktop navigation, three-column feature grids, hero split |
| `≥ 1280px` | Full container, largest display type, generous whitespace |

- Never allow horizontal overflow. Use `min-w-0`, `break-words`, and responsive flex wrapping.
- Illustrations use aspect ratios and percentage positioning, not fixed pixel widths.
- Sticky headers must account for mobile safe areas.

---

## 12. Implementation notes

### 12.1 Tokens

- All colours, fonts, radii, and shadows are declared in `src/index.css`.
- Tailwind v4 maps tokens through `@theme inline` to utilities such as `bg-primary`, `text-muted-foreground`, `shadow-soft`, `font-display`.
- Components must use semantic tokens, not raw hex values, except inside documented gradient/illustration recipes.

### 12.2 shadcn/ui

- `components.json` follows the shadcn "new-york" style with CSS variables.
- Components live in `src/components/ui` and are owned by the project.
- Radix primitives provide behaviour; Tailwind provides styling.
- The CLI may be used to add components, but generated code is reviewed and adapted to the token system.

### 12.3 Motion

- `AppProviders` wraps the app in `LazyMotion` + `MotionConfig`.
- Use `m`, not `motion`, while `strict` is enabled.
- Shared motion helpers live in `src/components/common/motion.tsx`.

### 12.4 Phase 1 acceptance

- Tokens and fonts render correctly.
- Navigation is responsive and keyboard accessible.
- Landing page sections exist in the master-spec order.
- No fabricated tutors, reviews, or metrics.
- All routes resolve; no dead links or placeholder buttons.
- Build, typecheck, lint, and tests pass.
- Screenshots verified at desktop and mobile widths.

### 12.5 Phase 2 account surfaces

- Auth pages reuse `AuthShell` for the editorial intro and `AuthCard` for the working form; at narrow widths they stack into a single reading order.
- Fields, labels, hints, and errors use `AuthField`; server errors use `FormAlert`; submit actions use `SubmitButton` with a pending label.
- An unconfigured backend is always named in a visible notice, and credential controls stay disabled. There is no simulated success state.
- Account data is limited to real Supabase profile/role values: name, email, role, status, timezone, and member-since date.
- Verification, suspension, missing-profile, and callback-error states use deliberate holding cards rather than dead ends.
- Destructive or session-ending actions remain text actions with clear labels; the normal sign-out affects the current browser only.
- Auth pages were reviewed at 320, 390, 768, 1024, and 1440 px; no horizontal overflow or clipped controls.
