# 15 · Design system (anti-AI-slop rules)

The generic "AI-built" look comes from letting the tool make the creative calls. This file is the
system we implement against, so the product reads as deliberately designed, not auto-generated.
Every UI change must obey these. When a quick fix conflicts with the system, the system wins.

## Palette
(2026-12-04, frontend-design pass, owner-approved: the warm cream base with a muted blue accent is
the most common AI-built look, so it was replaced with colours taken from the logo. Replaces the
2026-12-02 cream/navy/clay palette.)
- Base: cool chalk page (`slate-50` = #f3f5f6), white panels, cool greys mapped onto Tailwind's
  `slate` name in `tailwind.config.ts`.
- Text and dark bands: ink (`brand-900` = #0f2238, the logo's navy).
- One accent: logo teal (`brand-600` = #1f6a86, hover `brand-700` = #16536a) for primary buttons,
  links and the text-back bubbles. White on `brand-600` passes AA.
- **The only accented word is "Catchline"** (owner, 2026-12-04). Wherever the name appears in
  copy it is set in teal via `src/components/landing/Brand.tsx` (`<Brand />`, or
  `accentBrand(text)` for data strings; `onDark` uses `brand-300` on ink bands). Colour only, never
  bold or italic. No other word in a heading or sentence gets an accent colour. The header and
  footer wordmarks next to the logo stay ink.
- Dispatch amber (`signal`, 500 = #b86e00) is a status colour only: missed call, waiting,
  replying. Never a button.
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
    (Fragment Mono). Since 2026-12-04 it is only used where it imitates a device (the "5G" in the
    phone status bar). Timestamps and captions are sans.
- No small labels above headings ("eyebrows"). If a label carries real information, make it the
  heading.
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
- **No per-block entrances** (2026-12-04, owner and team approved): content never fades, slides or
  swings in as you scroll. `src/components/Reveal.tsx` only marks a block as in view.
- Motion is kept only where it shows the product working: the hero conversation playing out
  (`ChatPlayback`), a new lead arriving in the inbox (`InboxArrival`), missed calls landing one by
  one like phone notifications (`data-notify`), and texts appearing in order (`data-bubble`).
  Every hidden state is keyed on `html.js` and switched off under `prefers-reduced-motion`.
- The team's scroll-driven scenes (below) stay; they move whole scenes, not individual blocks.
- No parallax. App surfaces (dashboard, forms) stay still.

## Layout
- Avoid perfectly symmetrical, repetitive marketing card grids. No three-card "feature deck."
- Prefer asymmetric, editorial compositions below the fold (a left-aligned statement, a
  text-plus-action split).
- The hero is the exception (owner, 2026-12-12, modelled on withpower.com): headline, line and
  buttons centered on top, the live chat demo centered underneath at about 44rem wide.
- **One key number leads (2026-12-19, owner).** No rows of equal stat cards (same size, same grey,
  nothing leads the eye). A page with numbers picks the one that asks for action and shows it big
  with its meaning beside it, and the rest as a quieter sentence underneath
  (`src/components/ui/KeyFigure.tsx`): Inbox leads with conversations that need the team, Missed
  calls with today's count, Appointments with requests to confirm, /admin with leads captured.
  The landing page does the same with the $150 price.
- **Each section gets its own shape (2026-12-19, owner).** Never repeat one header template (label,
  centred title, grey subtitle) down a page; let the content decide the layout.

## Copy
- Display headings never end in a period. The short declarative headline with a trailing full
  stop is an AI-copy tell. Questions keep their question mark; body copy keeps normal punctuation.
- Humanized and specific. Write like the person who runs the business talking to a dentist.
- No filler superlatives or security theater ("relentlessly secure", "next-level", "seamless",
  "powerful", "cutting-edge"). Say the concrete thing instead.
- Zero emojis in the UI or in code comments.
- Never use em dashes (see the writing-style rule in `CLAUDE.md`). Use commas, periods, parentheses.

## Brand mark
- The logo is the tooth + house mark (2026-12-03): `public/icon.png` in headers, `public/logo.png`
  lockup, `public/logo-white.png` on dark, favicon and app icons in `src/app/`. Old tooth logo in
  `docs/brand/`. The "catch line" Wordmark B (two points, one sagging stroke) was tried and
  reverted by the owner; it remains a candidate for the stylized trademark filing only (docs/16).

## Empty, loading and error states (design all three, 2026-12-19)
- Empty: one quiet message and one next step (`src/components/ui/EmptyState.tsx`). No
  illustrations, no mascots, no emoji.
- Loading: a skeleton shaped like the real page (`loading.tsx` + `src/components/ui/Skeleton.tsx`),
  and buttons that say what they are doing while a server action runs
  (`src/components/ui/SubmitButton.tsx`, e.g. "Confirming...").
- Error: a failed database read throws to an `error.tsx` boundary that shows
  `src/components/ui/ErrorState.tsx` (plain words, Try again, a reference for the logs). Never
  treat a failed read as empty data: an outage must not look like "No conversations yet", a
  deleted conversation gets its own not-found page, and a failed clinic lookup must never send a
  signed-in clinic to onboarding. Never show a raw exception.

## Where this is wired
- Fonts load in `src/app/layout.tsx`; `font-display` is mapped in `tailwind.config.ts`.
- Brand palette lives in `tailwind.config.ts` (`colors.brand`).
- Reference implementation: the landing page, `src/app/page.tsx`.

## Exceptions requested by the team (2026-11-30, PR #29, pending owner review)
- ~~3D scroll entrances~~ removed 2026-12-04 with the team's approval (see Motion).
- **"Get to know Catchline" card row** (`src/components/landing/ExploreCarousel.tsx`): sliding
  cards that open into detail panels, in place of the long detail sections.
- If the owner rejects either, revert those commits rather than weakening the rest of this file.

### Scroll-driven scenes (2026-11-30, PR #29, pending owner review)

The team asked for the landing page to stop scrolling like a normal page.
`src/components/landing/Scenes.tsx` turns each section into a full-screen
scene: scroll position drives a timeline where the next scene rises over the
last one, which dims slightly. Since 2026-12-06 (owner) every scene uses that
one calm move; the mixed slides, flips and zooms are retired, and the text
inside no longer comes in piece by piece. Scrolling up runs it backwards. The inbox arrival is tied to scroll.
The hero chat demo plays on its own at reading pace when it comes into view
(owner, 2026-12-07), with a Replay link at the end. Native scrolling is kept (no wheel hijacking),
in-page links and keyboard focus are mapped onto the timeline, and the mode
is off without JavaScript or with prefers-reduced-motion. This goes past the
"no scroll-jacking / no parallax" spirit of this document on purpose.
