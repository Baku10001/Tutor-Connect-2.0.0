# TutorConnect Design System

**Direction:** Study desk, not SaaS launch

**Logo source:** `public/NewLogo.png` — deep navy cap/tau structure with a cyan ribbon accent

**Implementation:** Tailwind CSS v4 tokens in `src/index.css`, shadcn/ui conventions, Radix primitives, Lucide React

**Reference page:** `/design-system` (`src/pages/design-system.tsx`)

---

## 1. Brand idea

TutorConnect should feel like a calm, trustworthy place to study and teach. The interface is mostly quiet neutral slate and white so real content, schedules, and people stay in front. Deep navy carries structure and authority. Cyan from the ribbon is a focal accent, not a coat of paint: it appears on primary actions, active states, focus rings, and key figures.

The system deliberately avoids generic AI-UI defaults:

- No purple/indigo gradients, gradient text, glow blobs, or glassmorphism.
- No cream plus terracotta palette, neon dark-mode clichés, or oversized pill clusters.
- No nested `rounded-2xl` cards, decorative hairline grids, all-caps eyebrows, or monospace micro-labels.
- No fade-up-on-scroll animation on every section and no decorative `→` on ordinary links.
- No invented metrics, fake tutors, fake reviews, or filler copy.

---

## 2. Colour system

### 2.1 Logo-derived brand tokens

Extracted from the logo: the cap and tau are deep navy, and the ribbon/tassel is cyan. The exact ribbon tone is used for fills; a slightly deeper accessible tone is used for small accent text and icons on light surfaces.

| Token | Hex | Role |
|---|---|---|
| `--brand-navy` | `#112657` | Primary structural ink: dark panels, footer, tutor CTA bands, dark cards |
| `--brand-navy-soft` | `#1C3A68` | Secondary navy for cards and borders on dark surfaces |
| `--brand-ink` | `#112657` | Headings and primary body text on light surfaces |
| `--brand-ink-muted` | `#596879` | Reference muted ink value; components use `--muted-foreground` |
| `--brand-aqua` | `#007BAB` | Logo ribbon accent: primary CTAs, active nav/filters, focus rings, key data figures |
| `--brand-ocean` | `#0076A3` | Accessible accent for text links and icons on light surfaces (`4.78:1` on paper) |
| `--brand-deep` | `#005E7D` | Hover, pressed, and emphasis states for the cyan accent |
| `--brand-mist` | `#B9DAEA` | Accent tint, borders, and icons on navy surfaces |
| `--brand-sky` | `#E9F4F9` | Quiet selected, informational, and icon-tile surfaces |
| `--brand-paper` | `#F5F8FA` | Low-noise page background |
| `--brand-white` | `#FFFFFF` | Raised cards, inputs, and inverse text |

### 2.2 Semantic tokens

| Token | Light | Usage |
|---|---|---|
| `--background` | `#F5F8FA` | Application background |
| `--foreground` | `#112657` | Primary text |
| `--card` | `#FFFFFF` | Cards and panels |
| `--popover` | `#FFFFFF` | Menus, sheets, popovers |
| `--primary` | `#007BAB` | Primary buttons, active navigation/filters, key accents |
| `--primary-foreground` | `#FFFFFF` | Text/icons on primary (`4.75:1`) |
| `--secondary` | `#E9F4F9` | Soft cyan-tinted surfaces |
| `--secondary-foreground` | `#005E7D` | Text on secondary surfaces |
| `--muted` | `#EEF3F6` | Muted panels and hover fills |
| `--muted-foreground` | `#596879` | Secondary text and helper copy |
| `--accent` | `#E9F4F9` | Selected and soft interactive surfaces |
| `--accent-foreground` | `#005E7D` | Text on accent surfaces |
| `--destructive` | `#B42318` | Errors and destructive actions |
| `--success` | `#1D6B47` | Success text and icons |
| `--warning` | `#8A5300` | Warning text and icons |
| `--info` | `#0076A3` | Informational text and icons |
| `--border` | `#D4DEE5` | Default borders and dividers |
| `--input` | `#C8D4DD` | Input borders |
| `--ring` | `#007BAB` | Focus rings and text selection |

Dark theme overrides exist in `src/index.css` under `.dark`, using deeper navy surfaces with lifted cyan tones for contrast.

### 2.3 Usage rules

- Keep roughly 85–90% of a viewport low-noise: paper, white, navy text, slate borders, and muted secondary copy.
- Use cyan (`primary` / `brand-aqua`) where it earns attention:
  - primary buttons and the main action in a section or form;
  - active navigation links, tabs, status filters, and selected date/slot controls;
  - focus rings and selection highlights;
  - primary data figures such as dashboard counts, booking summaries, average rating, and completion.
- Use navy for structure: footer, dark marketing bands, dark feature cards, comparison tray, and own-message bubbles. Do not turn every surface cyan.
- Success, warning, error, and informational states stay functional and are always paired with text or an icon.
- No gradients are defined or used. No additional hue families beyond navy, cyan, neutral slate, and semantic status colors.

---

## 3. Typography

### 3.1 Families

| Role | Family | Fallback |
|---|---|---|
| Display / headings | Bricolage Grotesque Variable | `ui-sans-serif`, `system-ui`, `sans-serif` |
| Body / UI | Source Sans 3 Variable | `ui-sans-serif`, `system-ui`, `sans-serif` |

Both are self-hosted through `@fontsource-variable/*`; no Google Fonts request is made at runtime.

### 3.2 Scale

| Style | Typical classes | Usage |
|---|---|---|
| Display | `font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.04em]` | Marketing hero and section titles |
| Page heading | `font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em]` | Workspace and dashboard pages |
| Card heading | `font-display text-lg font-bold` | Card and panel titles |
| Body | `text-sm sm:text-base leading-relaxed` | Reading copy, descriptions |
| Support | `text-xs sm:text-sm text-muted-foreground` | Helper text and metadata |
| Label | `text-sm font-semibold text-brand-ocean` | Section qualifiers and field labels |

### 3.3 Rules

- Headings use `font-display`; body, controls, tables, and forms use `font-sans`.
- Do not use all-caps eyebrows or wide tracking on labels.
- Avoid micro-labels: body copy stays at 14px or larger on mobile where practical.
- Numerals in tables and prices use tabular figures where supported.
- Keep prose near `65ch`; cards stay narrower.
- Use text-balance on headings and text-pretty on paragraphs, as set in the base layer.

---

## 4. Spacing, layout, and shape

### 4.1 Layout

| Context | Pattern |
|---|---|
| Container | `max-w-7xl`, `px-4 sm:px-6 lg:px-8` |
| Marketing section | `py-16 sm:py-20 lg:py-24` |
| Compact page header | `py-8 sm:py-12` |
| Card interior | `p-4 sm:p-6` to `p-6 sm:p-8` |
| Stack gap | `gap-3` tight, `gap-5` standard, `gap-10` sections |
| Grid gap | `gap-3` to `gap-5`, wider on marketing two-column layouts |

Container widths: `max-w-7xl` default, `max-w-4xl` long-form prose, `max-w-3xl` centered intros, `max-w-xl` compact forms.

### 4.2 Radii

| Token | Value | Usage |
|---|---|---|
| `--radius-sm` | `0.375rem` / 6px | Small chips and controls |
| `--radius-md` | `0.5rem` / 8px | Inputs and compact controls |
| `--radius-lg` | `0.625rem` / 10px | Buttons and tabs |
| `--radius-xl` | `0.875rem` / 14px | Cards, panels, sheets, dialogs |
| `--radius-2xl` | `1.125rem` / 18px | Reserved for large surfaces |
| `--radius-3xl` | `1.375rem` / 22px | Reserved for large surfaces |

Use `rounded-lg` for controls and `rounded-xl` for panels/cards. Avoid nested boxes with the same radius and shadow, and avoid pill-shaped buttons.

### 4.3 Depth

| Token | Value | Usage |
|---|---|---|
| `--shadow-soft` | `0 1px 2px rgba(17,38,87,.05), 0 6px 16px -12px rgba(17,38,87,.16)` | Cards and raised panels |
| `--shadow-lift` | `0 2px 4px rgba(17,38,87,.06), 0 18px 36px -20px rgba(17,38,87,.24)` | Sticky/floating bars and elevated panels |
| `--shadow-inset` | `inset 0 1px 2px rgba(17,38,87,.05)` | Inputs |

Shadows are quiet and navy-tinted. Interaction changes color, not lift or scale.

---

## 5. Components

### 5.1 Buttons

- Shape: `rounded-lg`, height 40px default, 36px small, 48px large, 40px icon.
- Variants: `default` (cyan ribbon fill, white text, deep hover), `secondary` (sky tint), `outline` (white with slate border), `ghost`, `dark` (navy), `destructive`, `link`.
- Hover darkens or tints color only; no hover lift, scale, or gradient.
- Focus: 3px cyan ring (`ring-ring/30`) plus visible outline.
- Pending: spinner plus unchanged label where practical; disabled state remains legible.
- Icons are 16–20px and never the only label for a destructive action.

### 5.2 Badges

- Compact rounded rectangles, 12px semibold text.
- Variants: primary, secondary (sky), outline, cyan (sky/mist tint), success, warning, destructive, inverse.
- Badges communicate status and never look like primary buttons.

### 5.3 Cards and data

- White surface, 1px slate border, `rounded-xl`, `shadow-soft` only on primary panels.
- Cards do not contain nested identical shadow/radius boxes or more than one primary action.
- Primary KPI numbers use `text-primary`; supporting totals and labels stay ink/muted.
- Dark cards use navy with white text and mist accents.
- Progress rings and primary selections use the cyan accent.

### 5.4 Navigation

- Header: sticky, solid `bg-brand-paper` with a bottom border; no backdrop blur or floating glass pill.
- Desktop links: active item is a cyan primary pill with white text; inactive links are muted with a soft sky hover.
- Signed-in desktop header: role-specific workspace search replaces public nav links and submits via `?q=`.
- Workspace/admin sidebar: sticky role navigation; active item uses the cyan primary fill with white text and icon.
- Mobile: logo plus outlined menu button opening a right-hand Sheet. Public links show a cyan active text/border treatment; workspace links reuse the sidebar nav. Focus is trapped, Escape closes, and focus returns to the trigger.
- Skip links focus to navy with white text and remain the first tab stop.

### 5.5 Forms

- Labels are always visible; placeholders are examples, not labels.
- Inputs: 44px height, `rounded-md`, 1px slate border, inset shadow, cyan focus ring.
- Help text appears above errors; errors are specific and announced.
- Required fields are marked; optional fields are labelled.
- Disabled and read-only states are distinct.
- Submit buttons show pending state and prevent double submission.
- Destructive actions use a confirmation dialog with an explicit action label.

### 5.6 Tabs and accordions

- Radix tabs with arrow-key navigation; the active trigger uses the cyan primary fill.
- Radix accordions: the full header row is the trigger and the chevron rotates.
- Reduced motion disables open/close animation.

### 5.7 Feedback states

| State | Pattern |
|---|---|
| Loading | Layout-preserving skeletons or inline spinners; never a blank page |
| Empty | Honest explanation plus a relevant next action |
| Error | Human-readable summary, retry, and support path; no stack traces |
| Success | Inline confirmation and/or toast; never color alone |
| Unauthorized | Explanation plus a sign-in or role-appropriate link |
| Offline | Retry and cached-data indication where available |

### 5.8 Toasts

- Sonner, top-center on desktop and top on mobile.
- Success 4s, error 7s; actionable messages include a link.
- A toast is never the only error message for a form field.

### 5.9 Empty states and honesty

- State what is not available and why.
- Offer a real next step.
- Never use lorem ipsum, fake people, fake ratings, or invented counters.
- "Coming soon" notices are allowed only for genuinely pending features and must reflect real status.

---

## 6. Motion

- Motion explains state change; nothing loops or decorates the background.
- Scroll-reveal animation has been removed; `Reveal` renders content immediately.
- Hover and press feedback use color transitions of roughly 150ms.
- Accordions, dialogs, sheets, and menus use short Radix/Tailwind state animations.
- `prefers-reduced-motion` globally reduces animation and transition durations to near zero and disables smooth scrolling.

---

## 7. Iconography

- Lucide React only: 16px inline, 20px in controls, 24–32px for feature icons.
- Icons are decorative unless meaningful; pair them with text or an accessible label.
- No stock photos of fake tutors; real profile photos come from verified users.
- Accent icons use `text-brand-ocean` or `text-brand-aqua` on light surfaces and mist on navy.
- No decorative orbs, grids, blobs, or glow effects.

---

## 8. Page patterns

### 8.1 Marketing pages

- Hero with strong display type, a factual search-preview panel, two clear actions, and a trust strip.
- Alternate white, paper, sky-tinted, and navy bands.
- One primary cyan CTA per section; secondary actions are outline or ghost buttons/links.
- White buttons on navy panels; compensate for the dark surface rather than introducing another accent.
- Trust cues stay factual: verification, online/in-person, direct messaging, real reviews only.

### 8.2 Workspace and admin pages

- Page header: title, one-line description, primary action.
- Filter/search controls in bordered panels; selected filters use cyan primary fill.
- Content in white bordered cards with `rounded-xl` and crisp spacing.
- Primary KPI figures use cyan; supporting totals remain ink.
- Dense tables and forms stay quiet with no decorative backgrounds.
- Side navigation collapses into the same mobile header sheet.

### 8.3 Auth pages

- Compact, centered single-column layout that fits the tested viewports without scrolling.
- One task per screen; role selection appears before registration.
- Clear verification and password-recovery messaging.
- The auth layout uses paper background, white card, and cyan primary actions.

### 8.4 System states

- Lazy-route fallback: announced status and reduced-motion-safe spinner.
- Route error: focused heading, plain-language explanation, reload, and a safe path home.
- 404 remains a distinct page from a runtime error.

---

## 9. Content voice

- Confident, warm, direct. Short sentences. No corporate filler.
- Use "you" and "your"; avoid "users" in customer-facing copy.
- Explain what is true today; never imply unlaunched features are live.
- Error copy: what happened, why, and how to fix it.
- Empty copy: what will appear and what the person can do now.
- Never fabricate testimonials, ratings, tutor counts, or trust logos.

---

## 10. Accessibility

- Semantic landmarks: one `header`, one `main`, one `footer`; skip link targets `#main-content`.
- Heading order never skips levels for visual convenience.
- All interactive elements are keyboard reachable with a visible cyan focus ring.
- Touch targets aim for 44 × 44px.
- Dialog/Sheet focus trap and Escape handling use Radix.
- Form errors are linked with `aria-describedby`; required state is exposed.
- Status is never conveyed by color alone.
- Images have alt text; decorative graphics are `aria-hidden`.
- Body text contrast ≥ 4.5:1; large text and UI boundaries ≥ 3:1.
- `prefers-reduced-motion` support is mandatory.
- Zoom to 200% must not cause horizontal scrolling for text content.
- Test at 320, 390, 768, 1024, and 1440px.

---

## 11. Responsive rules

| Breakpoint | Behaviour |
|---|---|
| `< 640px` | Single column, compact spacing, sheet navigation, 16px page padding |
| `640–1023px` | Two-column grids where content allows, larger type, 24px gutters |
| `1024–1279px` | Desktop navigation and sidebars, three-column feature grids, split hero |
| `≥ 1280px` | Full container, largest display type, generous whitespace |

- Never allow horizontal overflow; use `min-w-0`, `break-words`, and responsive wrapping.
- Sticky headers account for mobile safe areas.
- `/register` must remain centered and fully visible without vertical scrolling at tested viewports.

---

## 12. Implementation notes

### 12.1 Tokens

- All colors, fonts, radii, and shadows are declared in `src/index.css`.
- Tailwind v4 maps tokens through `@theme inline` to utilities such as `bg-primary`, `text-brand-ocean`, `shadow-soft`, and `font-display`.
- Components use tokens, not raw hex values, except for documented static assets (`public/favicon.svg`, `public/NewLogo.png`, `public/manifest.webmanifest`, and `index.html` theme color).
- Primary actions use `bg-primary` / `text-primary`; accent text and icons on light backgrounds use `text-brand-ocean` or `text-primary`; dark panels use `bg-brand-navy`.
- Focus rings inherit `--ring`, which matches the cyan ribbon accent.

### 12.2 shadcn/ui

- `components.json` follows the shadcn "new-york" style with CSS variables.
- Components live in `src/components/ui` and are owned by the project.
- Radix primitives provide behavior; Tailwind provides styling.

### 12.3 Verification

- `npm run check` runs typecheck, lint, unit tests, and production build.
- `npm run e2e:smoke` runs browser smoke tests across desktop Chromium and mobile Chrome.
- Public and authenticated smoke assertions intentionally rely on existing headings, honest copy, and responsive fits; preserve their meaning when editing layout.
