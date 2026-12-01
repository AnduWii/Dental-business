# 15 · Design system (anti-AI-slop rules)

The generic "AI-built" look comes from letting the tool make the creative calls. This file is the
system we implement against, so the product reads as deliberately designed, not auto-generated.
Every UI change must obey these. When a quick fix conflicts with the system, the system wins.

## Palette
- Near-monochrome base: white, `slate` neutrals, and ink (`brand-900`) for text.
- One accent only: the steel-blue `brand` scale (see `tailwind.config.ts`), used sparingly for
  primary actions and key emphasis.
- Semantic tints are allowed in small doses (chips, badges, status): red for emergency, emerald
  for success, amber for missed/warning. Never as section colors or decoration.
- Ink bands (`brand-900` background) are the page's dark counterpoint: at most one per marketing
  page (currently the pricing band). On ink, flat offset outlines are allowed for note cards (a
  hard `8px 8px 0` shadow with zero blur); this is a border treatment, not an elevation effect.
  Blur stays banned everywhere.
- No boxed feature/inclusion grids of any count (the owner rejects 3-up and 4-up card grids on
  sight), and no mono "log ticker" strips with arrow chains. Render lists as prose sentences.
- Never use Tailwind `indigo`, `violet`, or `purple`. No gradients. Solid colors only.

## Typography
- Three voices, each with one job:
  - Marketing headings (landing, legal, marketing sections): `font-display` (Young Serif). It
    ships a single weight: build hierarchy with size, never bold it, and don't italicize it (no
    italic cut; use color for emphasis instead). Fraunces, then Newsreader, were retired after
    becoming AI-generated-site tells; if Young Serif ever reaches that status, swap again.
  - Body, and all dense app UI (dashboard, forms): `font-sans` (Public Sans).
  - Micro-labels, timestamps, and log-style captions on marketing pages: `font-mono`
    (Fragment Mono), the "switchboard" voice. Uppercase, small (9 to 12px), tracked, and never
    bolded (the family ships one weight). Use it for eyebrows, chips, tickers, and annotation
    lines, not for body text.
- Avoid AI-default fonts entirely: Inter, Fraunces, Newsreader (retired here), and Instrument
  Serif are tells.
- Build hierarchy with size and weight, not color tricks. Strong, large H1; distinctly smaller
  H2/H3. Vary sizes across sections; avoid one uniform heading size everywhere.

## Components and shape
- Primary buttons: `rounded-md` at most. No pill-shaped (`rounded-full`) primary actions.
- Inputs and cards: square or lightly rounded (`rounded-md` / `rounded-lg`).
- Avoid stock AI-landing motifs, especially the "pill badge with a pulsing dot" hero label.

## Depth and effects
- Shadows: `shadow-sm` at most. No `shadow-md` or larger on resting or hover states.
- No ambient blur, no `backdrop-blur`, no glow. Build hierarchy with borders and whitespace.

## Motion
- Hover is a simple color fade, about 150ms (`transition-colors duration-150`).
- No scale-ups, bounces, or spring animations.
- Scroll reveals are allowed on **marketing pages only** (`src/components/Reveal.tsx`): a one-time
  fade plus a rise of at most 16px, 400 to 600ms ease-out, staggered by small delays, and fully
  disabled under `prefers-reduced-motion`. App surfaces (dashboard, forms) stay still.
- No parallax, no scroll-jacking, no 3D or WebGL effects.

## Layout
- Avoid perfectly symmetrical, repetitive marketing card grids. No three-card "feature deck."
- Prefer asymmetric, editorial compositions (a two-column hero, a left-aligned statement, a
  text-plus-action split).
- Functional product surfaces (for example a dashboard KPI strip) may use a consistent grid; the
  anti-symmetry rule targets marketing and content sections.

## Copy
- Display headings never end in a period. The short declarative headline with a trailing full
  stop is an AI-copy tell. Questions keep their question mark; body copy keeps normal punctuation.
- Humanized and specific. Write like the person who runs the business talking to a dentist.
- No filler superlatives or security theater ("relentlessly secure", "next-level", "seamless",
  "powerful", "cutting-edge"). Say the concrete thing instead.
- Zero emojis in the UI or in code comments.
- Never use em dashes (see the writing-style rule in `CLAUDE.md`). Use commas, periods, parentheses.

## Brand mark
- The logo is the original Catchline image mark (`public/logo.png`, `public/icon.png`, favicon at
  `src/app/icon.png`). The "catch line" Wordmark B (two points, one sagging stroke) was tried and
  reverted by the owner; it remains a candidate for the stylized trademark filing only (docs/16).

## Empty states
- One quiet message and one next step (`src/components/ui/EmptyState.tsx`). No illustrations, no
  mascots, no emoji.

## Where this is wired
- Fonts load in `src/app/layout.tsx`; `font-display` is mapped in `tailwind.config.ts`.
- Brand palette lives in `tailwind.config.ts` (`colors.brand`).
- Reference implementation: the landing page, `src/app/page.tsx`.

## Exceptions requested by the team (2026-11-30, PR #29, pending owner review)
- **3D scroll entrances** on the landing page only: `Reveal` takes a `variant` (`swing-right`,
  `swing-left`, `tilt-up`, `zoom-far`, `drop`). One-time, eased, and fully disabled under
  `prefers-reduced-motion`; hidden states stay keyed on `html.js`.
- **"Get to know Catchline" card row** (`src/components/landing/ExploreCarousel.tsx`): sliding
  cards that open into detail panels, in place of the long detail sections.
- If the owner rejects either, revert those commits rather than weakening the rest of this file.

### Scroll-driven scenes (2026-11-30, PR #29, pending owner review)

The team asked for the landing page to stop scrolling like a normal page.
`src/components/landing/Scenes.tsx` turns each section into a full-screen
scene: scroll position drives a timeline where the next scene slides, rises,
zooms or fades in over the last one, and the text inside comes in piece by
piece. Scrolling up runs it backwards. The hero chat demo and the inbox
arrival are tied to scroll too. Native scrolling is kept (no wheel hijacking),
in-page links and keyboard focus are mapped onto the timeline, and the mode
is off without JavaScript or with prefers-reduced-motion. This goes past the
"no scroll-jacking / no parallax" spirit of this document on purpose.

## 2026-12-01 update (owner decision, overrides anything above)
- **No uppercase letter-spaced mono labels anywhere.** Eyebrows, captions, table headers and
  footer headings are sentence-case Public Sans (13px, medium). Fragment Mono is allowed only for
  genuinely tabular data (counts, phone numbers in tables).
- **No scroll-driven scenes, 3D entrances, carousels or card rows.** Scroll motion is the plain
  Reveal fade and rise only.
- **The hero demo is the static chat card** (no console header, no per-second timestamps, no lead
  ledger under it).
