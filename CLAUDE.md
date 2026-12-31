# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> **Catchline**, missed-call recovery for dental clinics. When a clinic misses a call, Catchline texts the caller
> back, runs a short AI intake (name, reason, urgency, booking intent), logs it, and pages the
> front desk. Full docs in [`README.md`](README.md) and [`docs/`](docs/).

This file is the at-a-glance status + the **"before first paying clinic"** checklist. If you're a
new session: read this, then `README.md` and `docs/`.

> **Writing-style rule (applies to all site copy, SMS, and docs): never use em dashes.** Use commas,
> periods, or parentheses instead. The AI intake prompt enforces this too. Keep the repo at zero
> em dashes.
>
> **Positioning rule (applies to all copy, SMS, voice, legal, docs, pitch): Catchline is a text
> message assistant, NOT an AI receptionist.** Nothing may say or imply that an AI answers,
> takes, or talks on phone calls. The call leg is only a short pre-set greeting + voicemail; all
> automated conversation is by text ("automated text assistant"). Landing page updated last.
>
> **Design-system rule (applies to all UI): follow [`docs/15-design-system.md`](docs/15-design-system.md).**
> Cool chalk base, ink text, logo-teal accent, dispatch amber for status only (2026-12-04), Young
> Serif headings + Public Sans body, the word "Catchline" is the only accented word, no labels
> above headings, `rounded-md`
> for primary buttons, `shadow-sm` max (no blur or glow), zero emojis in the UI, 150ms hover fades,
> scroll reveals only per the rules in docs/15, no trailing periods on display headings, no
> AI-slop phrasing, and **never sets of three**
> (no card trios, numbered steps, or icon grids; the owner rejects these on sight).

---

## 🧠 Architecture (the big picture, read before touching code)

**One Next.js 15 App Router codebase on Vercel does everything** (pages + API routes); Supabase
(Postgres + Auth + Realtime, `ca-central-1`) is the only backend service; Twilio provides the
per-clinic phone numbers. `main` auto-deploys straight to production (the branch ruleset is
disabled), so every push to `main` is a deploy.

**The core loop** (all server-side, in two webhook routes):
`Patient calls clinic → carrier conditional-forwarding sends the unanswered call to the clinic's
dedicated Twilio number → POST /api/twilio/voice` logs the missed call, upserts the patient,
opens/reuses a conversation, and sends the instant SMS text-back. The patient's reply hits
`POST /api/twilio/sms`, which handles STOP/START compliance, dedupes Twilio retries (unique
`messages.twilio_sid`), enforces the 20-auto-replies/hour cost cap, runs `runIntake()`
(`src/lib/ai/intake.ts`), stores the reply, updates lead fields on the conversation, and pages
the clinic (`src/lib/notify.ts`: dashboard notification rows + SMS to `clinics.notify_phone`).
**`clinics.twilio_number` is the routing key**: webhooks look up the clinic by the number Twilio
was called/texted on, E.164-exact, one clinic per number, ever.

**Tenancy and auth, three Supabase client flavors** (never mix them up):
- `lib/supabase/server.ts` (anon key + user cookies): Server Components / user-scoped reads,
  enforced by RLS (`profiles.clinic_id` scopes every table).
- `lib/supabase/client.ts` (browser): realtime subscriptions only.
- `lib/supabase/admin.ts` (service role, bypasses RLS): webhooks and server actions, ALWAYS
  behind an explicit guard: `requireClinicMember()` for conversation APIs, `isAdminEmail()`
  allow-list (`lib/constants.ts` + `ADMIN_EMAILS` env) for /admin, Twilio signature validation
  for webhooks. `src/middleware.ts` refreshes sessions and gates dashboard routes; `/api/*` is
  excluded from it by the matcher.

**Degrade-by-env is the house pattern**: no AI key → deterministic scripted intake (tests pin
it); no Stripe keys → billing routes return 503 and the page says "not connected"; Twilio
signature checks enforce only in production; a malformed `NEXT_PUBLIC_APP_URL` can't crash the
build. Features light up when their env vars exist. `NEXT_PUBLIC_APP_URL` must EXACTLY equal the
public URL Twilio calls, or signature validation 403s every webhook.

**Database changes** are hand-applied: write `supabase/migrations/NNNN_*.sql`, run it in the
Supabase SQL editor, and record it in this file (0001 schema+RLS, 0002 audit/retention, 0003
billing NOT YET APPLIED, 0004 audit FK unlink, 0005 push subscriptions NOT YET APPLIED, 0006 preferred_time APPLIED 2026-12-16, 0007 appointment requests + front-desk schedule
APPLIED 2026-12-16, 0008 pilot billing + agreed price + generic text-back default NOT YET APPLIED
(it includes everything in 0003, so applying 0008 alone turns billing on)). `audit_log` is append-only via triggers and its
`clinic_id` deliberately has NO foreign key (0004) so clinic deletes don't violate the triggers.
The dashboard is server components + `RealtimeRefresher` (postgres_changes → `router.refresh()`),
not client state.

**Sharp edges that have already cut us once**: Supabase free tier auto-pauses after ~1 week idle
(symptom: 504 `MIDDLEWARE_INVOCATION_TIMEOUT` everywhere and silent webhooks; fix: restore the
project, real fix: Supabase Pro). Vercel deployment-hash URLs (`catchline-xxxxx-*.vercel.app`)
are per-deploy throwaways, never configure anything against them. The demo conversation on the
landing page must never show the AI offering/booking appointment times (Terms consistency).

## Website back online (2026-12-31, owner request)
The site was offline from 2026-12-22 to 2026-12-31 (503 notice, phone and text line paused) for a
security and legal check. The owner brought it back on 2026-12-31: `OFFLINE_BY_DEFAULT` is now
`false` in `src/lib/offline.ts`, so pages, forms, the phone line, texts and the waitlist cron all
run again. The switch stays: set `SITE_OFFLINE=true` in Vercel and redeploy to take everything
offline again (only the Stripe webhook keeps running). Previews and local dev are never blocked.

## ▶ Immediate next steps (where we left off, 2026-10-24)
The platform is LIVE end to end (text + call + AI intake + front-desk page all verified on the
real number). The first pilot clinic, **Emerald Park Dental** (the owner's relative, agreed to a
free 14-day pilot), is configured in the app; only their phone line remains. Playbook:
[`docs/18`](docs/18-clinic-onboarding.md).
1. **Conditional call forwarding on the clinic's Rogers business landline** to +1 (437) 476-9802:
   try `*92` + number (forward on no answer) and `*90` + number (on busy) from the office phone;
   if the codes are rejected, the clinic calls Rogers Business support (611 from the line) and
   asks for both, ~4 rings, triggering before voicemail would answer. Then the ring-out test:
   call their real number, let it ring out, expect the Catchline greeting, the text-back, and the
   front-desk page (docs/18 steps 6-7).
2. **Upgrade Supabase to Pro** before the pilot runs unattended: the free tier auto-paused on
   2026-10-24 and silently killed the whole product (504s + dead webhooks) until restored.
3. On the pilot clinic's record: set **front-desk mobile to the clinic's own cell** (it may still
   be the owner's) and confirm the saved text-back message contains no em dash.
4. Fill the **[mailing address]** placeholder in the Privacy Policy + DPA.

## ✅ Current status (updated 2026-10-24)
- **V1 built and deployed** on Vercel: project **"catchline"** (owned by the `vibe-coders3` scope),
  `main` auto-deploys, URL **`dental-business-dusky.vercel.app`**. The `catchline.vercel.app` name
  is taken by another project, so the dusky URL stays until the real domain is bought. **Vercel is
  on Pro** (the free tier got paused by an unrelated project, `stockanalyzer`/shorts-analytics,
  which burned the CPU cap; it has been deleted. Consider setting a Spend Management cap).
- **Design system in place** ([`docs/15`](docs/15-design-system.md)): Young Serif display headings
  (Fraunces, then Newsreader, retired as AI-tells; single weight, size-based hierarchy, never
  bold/italic) + Public Sans body + Fragment Mono "switchboard" micro-labels, steel-blue accent,
  semantic tints only (red/emerald/amber), up to two ink bands per page + the ticker strip, scroll
  reveals via `src/components/Reveal.tsx` (16px/550ms, reduced-motion safe, no-JS safe), zero
  emojis in the UI (SVG icons instead).
- **Landing page v3 ("Young Serif" direction, owner-picked):** hero (single CTA) with the animated
  SMS demo (missed call stamp, instant text-back, intake, staff handoff, mono caption), the slogan
  section, a dashboard inbox peek, a **dark $150 pricing band** (what's-included as prose, no card
  grid), a 6-question FAQ (native accordions), and a mono sign-off strip. Owner removed as
  AI-tells: the recovery-ticker strip, the 4-item included grid, the "See it in action" button,
  the captured-lead ledger row on the demo card, the "Where patients go missing" ink band (giant
  numerals + note card), heading trailing periods, and colored accent words in headings (the
  hero's "miss" went too on 2026-12-04; only "Catchline" is accented now). **Demo honesty rule: the AI never offers or books times on the
  page, a named staff member does** (matches the Terms).
- **Brand mark: tooth + house logo (2026-12-03, owner-picked).** A tooth outline with a house
  inside, signal arcs and a teal brush stroke, so it covers dental clinics and home services. Files:
  `public/brand/catchline-mark-2026-12.png` (header, sidebar, onboarding; a NEW file name on purpose:
  `/icon.png` is served `immutable` for a year, so browsers kept the old logo. Change the file name
  again if the mark ever changes), `public/logo.png` (mark + "Catchline" lockup for
  decks/social), `public/logo-white.png` (one colour, for dark backgrounds), `src/app/icon.png`
  (192px, Google-compliant), `src/app/favicon.ico`, `src/app/apple-icon.png`. Cut from an AI-made
  raster image: get a designer to redraw it as a vector before print or a trademark filing. The old
  tooth logo is archived in `docs/brand/`. Empty
  states follow one-message-one-next-step (`src/components/ui/EmptyState.tsx`).
- **Auth works:** sign up / sign in (password + magic link) + platform-admin allow-list
  (`andrewbirdie777@gmail.com` → `/admin`). Configured via `src/lib/constants.ts` / `ADMIN_EMAILS`.
- **Hybrid onboarding:** clinics self-sign-up and own their dashboard; the admin can configure any
  clinic at `/admin/clinics/[id]` (the "free setup").
- **Twilio: LIVE (2026-10).** Account upgraded (Individual for now, auto-recharge OFF), MFA on.
  **+1 (437) 476-9802 (Toronto, SMS+MMS+Voice)**: compliance wizards done, both webhooks set, env
  keys in Vercel, live test passed (text → AI intake → lead in dashboard; call → greeting →
  text-back → front-desk page). The number is assigned to the first pilot clinic. Switch the
  account to Business after the entity is registered, then A2P 10DLC only if/when texting US
  patients (Canadian traffic doesn't need it).
- **AI intake: LIVE on OpenAI** (`OPENAI_API_KEY` in Vercel, marked Sensitive; restricted key,
  chat completions only; small prepaid credit, auto-recharge off; default model `gpt-4o-mini`).
  The scripted fallback now extracts names from conversational replies ("thanks, I'm Andrew" →
  "Andrew"; `extractName` in `src/lib/ai/intake.ts`, pinned by tests) instead of storing the
  whole message.
- **First pilot in progress: Emerald Park Dental** (owner's relative, free 14-day pilot). Clinic
  configured, internal tests passed; blocked only on conditional forwarding on their Rogers
  business landline (see "Immediate next steps").
- **Voicemail capture (2026-11-30, branch `claude/project-thread-44bzi8`):** the forwarded call
  now plays a greeting ("we've just texted you, or leave a message after the tone"), records up
  to 2 minutes, and Twilio posts the transcript to `POST /api/twilio/recording`. The transcript
  is stored as an inbound "Voicemail: ..." message on the conversation, run through the intake
  extractor (name/reason/urgency, reply discarded, never texted), the call is marked
  `voicemail`, and the front desk is paged ("New voicemail", or emergency). No migration (uses the
  existing `voicemail` call status and `messages`). Hidden caller IDs skip the text-back and hear
  a voicemail-only greeting. ⏳ Still to do before relying on it: a "this call may be recorded"
  notice in the greeting and Privacy Policy/DPA coverage of recordings + transcripts (counsel).
- **Appointment requests + calendar + front-desk schedule (2026-11-30, same branch, migration
  `0007_booking.sql` APPLIED 2026-12-16 and `CRON_SECRET` set in Vercel the same day; booking is off
  per clinic until Settings > Appointment requests is ticked):** the AI offers up to 3 open
  times from the clinic's hours minus busy times on its calendar (any private iCal feed: Google,
  Outlook/365, iCloud, PMS exports; `src/lib/calendar.ts`, only start/end are read) minus times
  already held. If the feed is set but unreadable, no times are offered. The patient's pick is
  RESERVED as a PENDING `appointments` row and the AI says it is not booked until the clinic
  approves. First come, first served (unique index, one live hold per slot): a later patient who
  asks for a reserved time is told it's likely unavailable and put on that time's waitlist; when
  it frees up (staff decline, staff move it, or the first patient switches times) the
  longest-waiting patient is texted/emailed that it opened up, with a reply-by time (about 2h,
  rounded up to the hour, pushed to 10 AM if overnight, at least 2h before the appointment).
  The time is held for them until then; Vercel Cron hits `/api/cron/waitlist` every 10 min
  (needs `CRON_SECRET` in Vercel, else the route returns 503 and offers never expire) to expire
  unanswered offers and pass the time to the next person (`src/lib/waitlist.ts`). A "no"
  (the AI's `decline_offer`), or picking a different time, releases the offer immediately. If staff move a
  request to a time someone else holds, it isn't double-booked: the request is canceled, the
  patient is texted (and emailed) that the time is unavailable and can rebook by replying (the
  conversation is put back on autopilot) or by calling. Staff confirm (optionally changing the time) or
  decline on the conversation page or `/appointments`; confirm texts the patient and emails them
  if they gave an email (needs Resend). Front-desk pages now go to whoever is on shift
  (Settings > Front-desk schedule, `src/lib/roster.ts`), falling back to notify_phone/email, and
  the end-of-intake page is a full summary (`src/lib/summary.ts`). Terms updated 2026-11-30
  (app + `docs/legal/`): Catchline doesn't book on its own, it reserves times for staff approval.
  ⚠️ Before enabling for a real clinic: counsel re-review of that Terms change, and the Privacy
  Policy/DPA still don't cover patient emails or reading the clinic's calendar. The landing FAQ
  still says the assistant never books or promises availability (true with appointment requests
  off, the default); owner says update the landing page last. With appointment requests ON, the
  free-text preferred-time question (0006) still runs, then the AI offers real open times.
- **No AI disclosure in texts (owner decision, 2026-12-03); handoff on request stays.** The first
  text-back and the landing demo no longer say "This is an automated assistant" (that line was added
  2026-11-30 for RCDSO AI guidance rec 11 and removed at the owner's request). Fixed rules, do not
  change: the intake prompt never claims to be a person or uses a human name, and
  `src/lib/disclosure.ts` `wantsHuman()` hands the thread to staff (human mode, confirmation text,
  desk paged) when a caller asks for a person OR asks whether they are talking to a bot/AI/person.
  Risk to raise with dental clinics: RCDSO recommends disclosure to patients.
- **Autopilot resets after a quiet day (2026-12-17):** a thread in human mode (staff took over,
  or the caller asked for a person) goes back to autopilot when the patient calls or texts again
  after 24 hours with no messages or staff changes (`AUTOPILOT_RESET_HOURS` in
  `src/lib/autopilot.ts`, applied in both Twilio webhooks). Before this, a returning caller got
  the text-back and then silence. Clinics with autopilot switched off are never reset.
- **Texts after a confirmed appointment get answered (2026-12-17):** the assistant now knows the
  patient's confirmed time (`confirmedLabel` in `src/lib/availability.ts` + `bookingRules`), so
  "can I move it to 3?" offers open times and reserves the new one as a change request; the old
  confirmed time stays until staff confirm the new one, then it is canceled and released to the
  waitlist (`confirmAppointment`). Any other text about a confirmed appointment pages the desk.
  The 20-per-hour auto-reply cap now counts only replies since the last staff text, and when it
  trips the caller gets one holding text instead of silence (`LIMIT_HOLDING_REPLY`).
- **Key numbers + empty/loading/error states (2026-12-19, owner):** Inbox, Missed calls,
  Appointments and /admin lead with one big number (`KeyFigure`) instead of equal stat cards. A
  failed database read now throws to `error.tsx` (`ErrorState`, Try again) instead of showing an
  empty inbox, and `getDashboardContext` throws instead of returning "no clinic" (which used to
  redirect a signed-in clinic to onboarding during an outage). Deleted conversations and unknown
  URLs get real not-found pages; Confirm/Decline show "Confirming..." and surface failures. Rules
  in docs/15.
- **Official pilot, paywall and one-click numbers (2026-12-31, owner):** each clinic row in
  `/admin` has **Start official pilot** next to its name (`src/components/PilotControl.tsx`,
  `startPilotAsAdmin` in `src/app/admin/clinic-actions.ts`). It sets `pilot_ends_at` to now + 14
  days; no card is asked for. When it ends unpaid, every dashboard page shows the payment screen
  (`src/components/PilotPaywall.tsx`: missed calls texted back during the pilot, the price, one
  Subscribe button to Stripe Checkout with no trial). The text line keeps working for 3 more days,
  then calls get a busy signal and texts get no reply until they pay (`PILOT_GRACE_DAYS` in
  `src/lib/pilot.ts`, checked in the voice and SMS webhooks). Clinics never put on an official
  pilot are never blocked. Reset pilot undoes a mistaken start. `/admin/clinics/[id]` has a "Get
  them live" box: the pilot, **Buy a number** (`src/lib/provision.ts`: a Canadian local number in
  the clinic's area code, falling back to 647/437/416/905/289/365, both webhooks set, saved as
  the routing key, about $1.15/month) and the **agreed monthly price** (`monthly_price_cents`,
  default $150; Checkout charges exactly that price, so `STRIPE_PRICE_ID` is no longer needed).
  New clinics get a generic text-back with no "we're with a patient". Needs migration 0008 for
  the price field, and Stripe keys for Subscribe to work (until then the paywall says to call us).
- **Accessibility statement (2026-12-30):** a footnote in both footers (`src/components/site/AccessibilityNote.tsx`)
  says we aim for WCAG 2.1 AA (aim, not a conformance claim) and gives email and phone for help or
  other formats. axe-core (WCAG 2.0/2.1 A+AA) passes on /, /contact, /privacy, /login and /signup after
  darkening the sign-in form greys; footer and helper text stays slate-600 or darker on white/chalk
  (slate-400/500 fail AA at small sizes). Not checked: the dashboard and a manual screen-reader pass.
- **Clinics can delete a conversation (2026-12-17):** "Delete conversation" at the bottom of the
  conversation side panel (`src/components/DeleteConversationButton.tsx`, `deleteConversation` in
  `src/app/(dashboard)/actions.ts`, guarded by `requireClinicMember`). It asks first, then removes
  the thread's messages, appointment requests and alerts; live holds are released to the
  waitlist; the patient record and missed-call log stay; `conversation.delete` is audit-logged.
- **Domain moved to `https://www.catchlineservices.com` (2026-11-30).** The bare domain 308-redirects
  to `www`, and the old `dental-business-dusky.vercel.app` URL is DEAD (DEPLOYMENT_NOT_FOUND; the
  Vercel project moved to the `catchlineservices` team). Use the `www` address for
  `NEXT_PUBLIC_APP_URL`, Twilio webhooks and Supabase Auth. `env.appUrl()` now strips trailing
  slashes. **`/admin` has a "Phone number webhooks" panel** (`src/components/WebhookPanel.tsx`,
  `src/app/admin/webhook-actions.ts`, `src/lib/webhooks.ts`): Check numbers shows where every
  clinic number points; Re-point sets all of them to the current `NEXT_PUBLIC_APP_URL` in one
  click (refuses non-https/localhost, audit-logged). After any domain change: update the env var,
  redeploy, then re-point.
- **Landing page (2026-12-01):** a teammate built scroll-driven full-screen scenes, 3D reveals, a
  sliding card carousel and a console-style hero demo. **Keep these; the owner wants them.** Owner-
  approved text edits on top: uppercase letter-spaced mono labels are now sentence case, the demo's
  per-second timestamps are short captions, the hero "Keep your number..." strip and the demo's
  "Captured for your front desk" box are removed. **Ask the owner before removing any feature.**
- **Wider-market overhaul (2026-12-02):** the landing page now sells to any business that books by
  phone (Ontario home services first, plus clinics, salons, restaurants), with a "Who it's for"
  section, a home-services hero demo, a waiting-callers section and a "Live today" grid, and a
  calm navy + muted blue palette on warm off-white (docs/15; a catchline.ai colour match was tried
  and dropped the same day).
  **catchline.ai is a different company using the name "Catchline"** (AI front desk for car
  dealers): a bigger trademark conflict than docs/16 lists; get counsel before filing or ad spend. Product code
  is still dental-specific: the AI intake prompt says "a dental clinic", the emergency keywords
  are dental, the front-desk page says "New patient lead", and Terms/Privacy/DPA name dental clinics
  and PHIPA. Fix those before a non-dental business goes live.
- **Frontend-design pass (2026-12-04, owner-approved):** palette from the logo (chalk `#f3f5f6`,
  ink `#0f2238`, teal `#1f6a86`, amber `#b86e00` for status), the hero "miss" accent removed and
  only "Catchline" accented (`src/components/landing/Brand.tsx`), eyebrow labels removed, the
  product and "why choose" rows turned into tick lists, and the per-block fade/slide/3D entrances
  replaced by product-only motion (chat playback, inbox arrival, missed calls landing like
  notifications, texts appearing in order). Scroll scenes kept, but since 2026-12-06 every scene
  changes the same calm way (the next one rises over the last, which dims); the mixed 3D swings,
  flips and zooms are gone (owner). Details in docs/15.
- **Legal hygiene (2026-12-06):** fonts are self-hosted with `next/font` (no Google Fonts request,
  so visitor IPs never go to Google); signup requires an "18 or older and allowed to sign up for
  this business" checkbox, saved in the account metadata (`confirmed_adult_and_authorised`,
  `confirmed_at`, `terms_version`), and the magic link no longer creates accounts from the Sign in
  tab; Terms add "at least 18" (updated December 6, 2026; include in the counsel re-review). Public
  phone (647) 241-2616, email and "Ontario, Canada" are in both footers and on `/contact`
  (`BRAND.phone`). No analytics or session-replay scripts exist; keep it that way unless counsel
  approves a consent banner. Marketing emails (none yet) must follow CASL: consent, sender name,
  a mailing address and a working unsubscribe link.
- **Website contact form (2026-12-01):** `/contact` (`src/components/ContactForm.tsx`) posts to
  `/api/contact` (`src/lib/contact.ts` validates; honeypot + 5-per-10-min IP throttle). Every
  submission is saved to `audit_log` (action `contact.submit`, shown under "Website messages" on
  `/admin`) and emailed to `BRAND.supportEmail` via Resend when `RESEND_API_KEY` is set (sender
  `CONTACT_FROM_EMAIL`, default `onboarding@resend.dev`, which only delivers to the Resend
  account's own email, so register Resend with team.catchlineservices@gmail.com or verify the
  domain). The homepage's three mailto links now point to `/contact`.
- **Dashboard alerts (2026-12-02):** `src/components/AlertCenter.tsx` (bar at the top of every
  dashboard page) rings on each new dashboard notification via Supabase realtime, tone by urgency
  (`src/lib/alert-sounds.ts`: emergency alarm, phone-style ring for missed calls and leads, soft chime
  for replies; Web Audio, no files; staff click "Turn on sound" once per browser). **Device pop-ups
  (Web Push):** "Get alerts on this device" registers `public/sw.js` and saves the device in
  `push_subscriptions`; `src/lib/push.ts` sends from `notifyClinic()` and the voice webhook. No app
  needed: Android Chrome works in the browser; iPhone needs iOS 16.4+ and Add to Home Screen
  (`src/app/manifest.ts`). Off until `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` are in Vercel
  AND **migration 0005 (push_subscriptions) is applied (NOT YET APPLIED)**.
- **Multilingual intake + preferred time + lead ring (2026-12-07):** the AI replies in the
  caller's language (prompt LANGUAGE block; stored reason and preferred time stay in English for
  the team), and once a caller wants to book it asks what day and time suits them (a preference
  only; staff offer and confirm the slot, so the demo honesty rule holds). "Ask for a person"
  also works in French, Spanish, Portuguese and Italian, with the confirmation in that language
  (`src/lib/disclosure.ts`). The scripted fallback and the 911 keyword net stay English. A banner
  over the thread shows Preferred time, Urgency and Reason, on the dashboard conversation page
  (`src/components/LeadBanner.tsx`) and the hero demo. **Migration 0006 (`preferred_time`) applied
  2026-12-16**, so the time is now saved and shown in the banner. **Lead ring:** a caller's FIRST text fires one loud
  ring (`FIRST_REPLY_TITLE` in `src/lib/alert-level.ts`: three double-rings, a long buzz on
  Android, an amber banner and flashing tab title on the dashboard, a sticky push alert); later
  texts and the intake summary only chime. Dashboard sound is now on by default (one click per
  visit still needed by browsers). iPhones cannot vibrate or play a custom sound from a web app:
  they get the system notification sound and haptic, and only once push is live (0005 + VAPID).
- **Admin clinic management:** each clinic row in `/admin` has a 3-dot menu with a guarded delete
  (`deleteClinicAsAdmin` returns `{ ok, error }` and surfaces failures as an alert instead of
  crashing). Migration **0004 applied in production**, which unblocked clinic deletes and
  `erase_clinic()`.
- **Stripe paywall scaffolded, dormant** until keys are set: `/billing` page + sidebar item,
  `/api/stripe/{checkout,portal,webhook}`, `src/lib/stripe.ts` (no SDK dependency), soft
  payment-needed banner in the dashboard layout (non-blocking by design). ⚠️ Migration
  `supabase/migrations/0003_billing.sql` has **NOT been applied to Supabase yet**, run it before
  turning billing on. Env vars: `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`.
- **Trademark:** ™ shown on the wordmark (common-law claim). [`docs/16`](docs/16-trademark-brief.md)
  has the filing brief + a ready-to-file packet (classes 9/42/38 wording). Preliminary clearance is
  a **yellow flag**: "Catchline Communications" and "Catchline Agency" already operate in
  marketing/communications. Get a professional clearance opinion before paying to file; file after
  the entity exists; keep a backup name in mind.
- **Data residency:** Supabase **`ca-central-1` (Montreal)** for Canadian/PHIPA comfort.
- **Hardening done:** input validation, security headers, append-only audit log, abuse/cost cap,
  RLS multi-tenancy, Twilio signature checks, 127 unit tests + CI + Dependabot + secret scanning.
  MFA enabled on Google/Vercel/Supabase/Twilio (owner task, done 2026-07).
- **Review fixes (2026-07):** missed-call notification only claims "Text-back sent" when true;
  Missed-calls "today" counts in the clinic's timezone; OpenGraph metadata with a crash-safe
  `metadataBase` (a malformed `NEXT_PUBLIC_APP_URL` can no longer break deploys).
- **Stack: Next 15.5.31** (React 18), Vitest 4. `npm audit --omit=dev` 0 vulnerabilities
  (2026-12-17: Next/eslint-config-next 15.5.22 → 15.5.31 closed the critical Next advisories,
  incl. image-optimizer RCE and cache poisoning; Twilio's axios/follow-redirects/qs and sharp
  bumped). 3 dev-only advisories remain (Vitest mocker, brace-expansion, glob): they need
  Vitest 5, a major bump, and never ship. npm 10 crashes on `audit fix` (`edgesOut`); use
  `npx npm@11 audit fix`. ⚠️ The `main`
  **branch ruleset is DISABLED** (it blocked deploy automation), re-enable with a bypass once a
  collaborator is added.
- **Legal pages live, lawyer-reviewed (scored 8.5-9/10):** Privacy Policy (`/privacy`), Terms
  (`/terms`), DPA (`/dpa`), linked from footer + sign-up. Lawyer-ready copies in `docs/legal/`.
  Legal entity: **Catchline Services Inc. (not yet registered)**. Support/privacy contact:
  `team.catchlineservices@gmail.com` (`BRAND.supportEmail` in `src/lib/constants.ts` feeds all
  three pages; the `docs/legal/` copies match).
  ⏳ Still to do: fill the **[mailing address]** placeholder in the Privacy Policy + DPA, register
  the entity, final counsel re-review (incl. Ontario PHIPA) before signing a clinic.
- **Pricing:** introductory **$150 CAD/month** per clinic (after a 14-day pilot). Consistent across
  site + Terms; keep the pitch deck/pilot agreement/invoices at the same number.
- **Platform live; first clinic pending** only its carrier forwarding (see "Immediate next
  steps"). No real patient traffic flows until that forwarding is on.

---

## 📌 BEFORE YOUR FIRST PAYING CLINIC, do these
When you land your first client, run this list (open a new chat and say *"I got my first client -
run the launch checklist"*).

1. **Finish Twilio** (see "Immediate next steps" + [`docs/17`](docs/17-twilio-go-live-runbook.md)):
   env keys, webhooks, clinic config, live test, then the clinic's conditional call forwarding.
   For a real clinic: move the Twilio account to **Business** (after incorporation). A2P 10DLC only
   for US-bound texting.
2. **AI key: ✅ DONE** (`OPENAI_API_KEY` live in Vercel; the scripted fallback remains the
   outage safety net).
3. **Buy a domain** (e.g. `trycatchline.com`), point Vercel at it, then update the 3 places that
   reference the URL: `NEXT_PUBLIC_APP_URL` (Vercel) → Supabase Auth URL Configuration → Twilio
   webhooks. (See chat notes / `docs/08`.)
4. **SMTP email:** verify the domain in Resend, set Supabase Custom SMTP to send from
   `noreply@yourdomain`. (Built-in Supabase email works until then.)
5. **Turn on the paywall:** apply `supabase/migrations/0008_pilot_billing.sql` (includes 0003), add
   `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` to Vercel (no price ID needed: Checkout charges
   each clinic's agreed price), point a Stripe webhook at `/api/stripe/webhook` (events
   `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`),
   test with the 4242 card on a test clinic whose pilot you started and then reset to the past.
6. **Supabase Pro:** upgrade for daily backups; add **PITR** once you run 2-3 clinics.
7. **Data residency: ✅ DONE**, on `ca-central-1` (Montreal).
8. **Retention: ✅ DONE**, `pg_cron` job `purge-old-conversations` (monthly
   `select purge_old_conversations(365);`). Verify with `select * from cron.job;`.
9. **Privacy policy + DPA + Terms: ✅ DONE** (published in-app; counsel re-review + mailing address
   still pending, see status).
10. **Entity + insurance:** register Catchline Services Inc., get the final counsel re-review
    (Ontario PHIPA), and buy cyber/professional liability insurance before signing a clinic.

## 🔧 Deferred / optional (not blocking launch)
- MFA + session inactivity timeouts for clinic users (Supabase Auth).
- **Re-enable the `main` branch ruleset** (currently disabled) once you add a collaborator, and
  add the deploy app to its bypass list so automated deploys aren't blocked.
- Hard paywall gating (the billing banner is soft/non-blocking today; flip to blocking later).
- Trademark filing (after entity + clearance opinion, `docs/16`).
- Integration/e2e tests (Playwright), strict Content-Security-Policy, load/chaos testing, rationale
  in `docs/10-production-readiness.md`.

---

## How to resume in a new chat
> "Read `CLAUDE.md`, `README.md`, and `docs/`. We're building Catchline (missed-call recovery for
> dental clinics). Continue from the status in CLAUDE.md."

## Key commands
```bash
npm run dev        # local dev
npm run build      # production build (also runs ESLint; the real pre-push gate)
npm run test       # 127 unit tests (Vitest)
npx vitest run src/lib/__tests__/intake.test.ts   # one test file
npx vitest run -t "captures the name"             # one test by name
npm run typecheck  # tsc --noEmit
```

## Where things live
- Architecture + data model: `docs/02`, `docs/04`. Twilio setup: `docs/08` + runbook `docs/17`.
- **Landing a client: follow [`docs/18-clinic-onboarding.md`](docs/18-clinic-onboarding.md)**
  (per-clinic playbook: buy their number, webhooks, configure, test, carrier forwarding, pilot).
- Design system: `docs/15`. Trademark: `docs/16`.
- Webhooks: `src/app/api/twilio/{voice,sms}`. AI intake: `src/lib/ai/intake.ts`.
- Billing: `src/app/api/stripe/*`, `src/lib/stripe.ts`, `/billing` page, migration `0003`.
- Landing: `src/app/page.tsx` (+ `src/components/Reveal.tsx` for scroll motion).
- Admin: `src/app/admin/`. Brand name: `src/lib/constants.ts`.
