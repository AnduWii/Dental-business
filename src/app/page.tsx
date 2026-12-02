import Link from "next/link";
import { BRAND } from "@/lib/constants";
import { Reveal } from "@/components/Reveal";
import { Scene, SceneStage } from "@/components/landing/Scenes";
import { Photo } from "@/components/landing/Photo";
import { DeskPagePhone } from "@/components/landing/PhoneScenes";
import { LANDING_IMAGES } from "@/lib/landing-images";
import { WhyCatchlineScenes } from "@/components/landing/WhyCatchline";
import {
  ChatPlayback,
  type ChatMessage,
} from "@/components/landing/ChatPlayback";
import { InboxArrival } from "@/components/landing/InboxArrival";
import { ExploreCarousel } from "@/components/landing/ExploreCarousel";
import { OutnumberedScene, LiveTodayScene } from "@/components/landing/Outnumbered";

function LogoMark({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/icon.png" alt="" className={className} />
  );
}

function Plus({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

const FAQ: Array<{ q: string; a: string }> = [
  {
    q: "What kinds of businesses is it for?",
    a: "Any business that books work by phone and sometimes cannot pick up: heating, cooling, plumbing, electrical and other home services, dental and vet clinics, salons and spas, restaurants that take reservations, and shops that book by appointment. We started with dental clinics in Ontario and set every new business up by hand, so we can tell you on the first call whether it fits yours.",
  },
  {
    q: "Does my phone number change?",
    a: "No. You keep your current number, your team and your phone system. Your carrier forwards unanswered or busy calls to a dedicated Catchline number we set up for you, usually after about four rings. Turn the forwarding off and everything is back to exactly how it was.",
  },
  {
    q: "I am out on jobs all day. Who gets the page?",
    a: "Whoever you choose. The summary goes by text to one phone, which can be your own cell, the office manager's or a dispatcher's, and the full conversation is in the dashboard when you get back to the van.",
  },
  {
    q: "What do callers see when we text back?",
    a: "A text from your dedicated Catchline number that opens with your business name, in words you approve. The whole conversation continues on that number.",
  },
  {
    q: "Does an AI answer our phone calls?",
    a: "No. Catchline is a text message assistant, not an AI receptionist. A forwarded call hears a short pre-set greeting saying a text is on the way, and every automated conversation happens by text. Your team can take over any thread at any time.",
  },
  {
    q: "Will it quote prices, give advice or book appointments?",
    a: "No. It handles intake only: name, what they need, how urgent it is, and whether they want to book. It never quotes prices, gives professional or medical advice, or books times. Your team does that. If a message sounds like an emergency, the caller is told to call 911 and your team is paged right away.",
  },
  {
    q: "What happens after hours?",
    a: "The 9 PM caller gets a text back within seconds, and you start the next morning knowing who called and why, instead of a list of numbers.",
  },
  {
    q: "Which phone systems does it work with?",
    a: "Any line that supports conditional call forwarding (forward on no answer and on busy). Most business landlines, cell plans and VoIP systems offer it, and we confirm yours with you during setup. There is no hardware to install and nothing changes in your booking software.",
  },
  {
    q: "Where is customer data stored?",
    a: "Our database is hosted in Canada, in Montreal. The providers that send texts and generate replies (Twilio and OpenAI) may process phone numbers and message text in the United States. The details are in our Privacy Policy and Data Processing Agreement, linked at the bottom of this page.",
  },
  {
    q: "What if a caller wants to talk to a person?",
    a: "If a caller asks for a person, the automated replies stop and your team is paged. You can also take over any conversation from the inbox at any time, and the caller keeps talking on the same thread.",
  },
  {
    q: "Can we change what the text says?",
    a: "Yes. You set your own text-back message in settings, and we write the first version with you during setup.",
  },
  {
    q: "What if the caller is on a landline?",
    a: "Landlines cannot receive texts. The caller still hears the greeting, and the call is recorded in your missed-call log with the number so your team can call back.",
  },
];

// What happens to one unanswered call, in order. Rendered as annotated rows,
// not numbered steps or cards (docs/15).
const CALL_PATH: Array<{ label: string; title: string; body: string }> = [
  {
    label: "The call",
    title: "Nobody can pick up",
    body: "Your line rings out or is busy, and your carrier forwards the call to your dedicated Catchline number. The caller hears a short pre-set greeting from your business. No AI speaks on the phone.",
  },
  {
    label: "The text",
    title: "The caller gets a text from you",
    body: "Within seconds the caller receives a text that opens with your business name and says it is an automated assistant.",
  },
  {
    label: "The intake",
    title: "The assistant asks what they need",
    body: "By text, it collects their name, the reason for the call, how urgent it is, and whether they want to book. It never quotes prices or gives advice. Anything that sounds like an emergency is told to call 911.",
  },
  {
    label: "The handoff",
    title: "Your team takes it from there",
    body: "Whoever you choose is paged by text with a short summary, and the full conversation sits in the shared inbox. A person replies, offers a time, and books the job in your own system.",
  },
];

// Concrete, checkable facts only. Each line must stay true to the code and
// the Privacy Policy; no certifications we do not hold.
const SAFEGUARDS: Array<{ label: string; body: string }> = [
  {
    label: "Data location",
    body: "The database is hosted in Canada (Montreal). Twilio and OpenAI, which send texts and draft replies, may process phone numbers and message text in the United States.",
  },
  {
    label: "Account separation",
    body: "Every record is scoped to one business at the database level, so your team only ever sees its own callers and conversations.",
  },
  {
    label: "Audit trail",
    body: "Sensitive actions are written to an append-only audit log. Entries cannot be edited or deleted.",
  },
  {
    label: "Retention",
    body: "Conversations older than 365 days are purged automatically every month.",
  },
  {
    label: "Consent",
    body: "STOP and START replies are honoured automatically, and a caller who opts out is not texted again unless they reply START.",
  },
  {
    label: "Honesty",
    body: "The first text says it is an automated assistant, and it never claims to be a person. Your team can take over any conversation at any time.",
  },
  {
    label: "Model training",
    body: "Message content is not used to train AI models. The AI providers process text only to produce a reply.",
  },
  {
    label: "Scope",
    body: "Intake only. No quotes, no professional or medical advice, no bookings. Urgency flags help your team decide what to call back first.",
  },
];

// The hero demo, a home-services call (the wider market, 2026-12). The
// assistant flags and pages; a named person offers the time (demo honesty
// rule in CLAUDE.md). Business and people are invented examples.
const DEMO_CHAT: ChatMessage[] = [
  {
    from: "clinic",
    text: "Hi, this is Northfield Heating & Cooling. Sorry we missed your call, we're out on a job. How can we help? This is an automated assistant.",
    meta: "Instant text-back",
  },
  {
    from: "patient",
    text: "Hi, it's Dave Kowalski. Our furnace stopped this morning and the house is getting cold. Can someone come today?",
    meta: "",
    fields: {
      name: "Dave Kowalski",
      reason: "Furnace out, no heat",
      urgency: "Urgent, flagged",
    },
  },
  {
    from: "clinic",
    text: "Thanks, Dave. I've marked this urgent and let the team know. If a tech can make it today, when is someone home?",
    meta: "Text assistant, team paged",
  },
  {
    from: "patient",
    text: "We're home all afternoon.",
    meta: "",
    fields: { booking: "Yes, today, afternoon" },
  },
  {
    from: "staff",
    text: "Hi Dave, it's Marco at Northfield. We can have a tech there between 2 and 4 today. Does that work?",
    meta: "Marco, dispatch",
  },
];

// Who it is for (2026-12, wider market). Rows, not an icon grid (docs/15).
// Each row: the moment the call gets missed, then what Catchline does about
// it. Every line must stay true to the product: it texts, asks, pages; a
// person books.
const INDUSTRIES: Array<{ label: string; moment: string; catch: string }> = [
  {
    label: "Home services",
    moment:
      "You are on a roof, in a crawl space or driving between jobs when the phone rings. The caller with no heat or a leaking pipe tries the next company in the search results.",
    catch:
      "They get a text from you within seconds, and you see who it is, what broke and how urgent it is before you climb down.",
  },
  {
    label: "Dental and vet clinics",
    moment:
      "The front desk is checking someone in, on the other line or at lunch, and a new patient's call rings out.",
    catch:
      "The caller gets a text back, the desk gets their name and reason, and a person offers the time.",
  },
  {
    label: "Salons, spas and studios",
    moment:
      "Everyone is with a client, hands busy, and the caller wanted something this week.",
    catch:
      "The text asks what they want and when suits them, so your team can reply with a time between appointments.",
  },
  {
    label: "Restaurants",
    moment:
      "The dinner rush is on and nobody can leave the floor to answer a reservation call.",
    catch:
      "The caller is texted back, says how many and which night, and your host confirms the table when there is a minute.",
  },
  {
    label: "Anyone booked by phone",
    moment:
      "Auto shops, cleaners, movers, tutors, photographers: small teams where the person who answers is also the person doing the work.",
    catch:
      "Every missed call turns into a named lead with a reason, instead of a number to guess at.",
  },
];

// Category descriptions only, never named products (features vary by vendor).
const COMPARE_COLS = [
  "Catchline",
  "Voicemail",
  "Answering service",
  "AI voice receptionist",
  "Phone-system text-back",
];
const COMPARE_ROWS: Array<{ label: string; cells: string[] }> = [
  {
    label: "What the caller gets",
    cells: [
      "A text from your business within seconds, then a short intake by text",
      "A beep and a prompt to leave a message",
      "A live agent working off-site",
      "A voice bot on the call",
      "One automatic text",
    ],
  },
  {
    label: "Who speaks for your business",
    cells: [
      "An assistant that says it is automated, by text only",
      "Nobody",
      "An outside agent",
      "AI, by voice",
      "A fixed template",
    ],
  },
  {
    label: "What your team receives",
    cells: [
      "Name, reason, urgency and booking intent, plus a text page",
      "Audio to listen to",
      "A message from the service",
      "A transcript or summary",
      "A text thread",
    ],
  },
  {
    label: "Who books the job",
    cells: [
      "Your team, always",
      "Your team, after calling back",
      "Depends on the service",
      "Often the AI",
      "Your team",
    ],
  },
];

// The pilot, in order. Mirrors the onboarding playbook (docs/18).
const PILOT: Array<{ when: string; body: string }> = [
  {
    when: "Before day 1",
    body: "We set up your dedicated Catchline number, your text-back message in your own words, and who on your team gets paged.",
  },
  {
    when: "Day 1",
    body: "We turn on call forwarding with you and place a test call on your real line together, so you hear and read exactly what a caller will.",
  },
  {
    when: "Days 2 to 13",
    body: "Unanswered calls get a text back, your team gets paged, and every call lands in your missed-call log, whether or not the caller replies.",
  },
  {
    when: "Day 14",
    body: "We go through every caught call with you, and every job or appointment your team booked from one. Keep it at $150 a month, or we take it off your line and you owe nothing.",
  },
];

const NAV: Array<{ href: string; label: string }> = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#who", label: "Who it's for" },
  { href: "#features", label: "Features" },
  { href: "#pricing", label: "Pricing" },
  { href: "#questions", label: "Questions" },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-slate-50">
      {/* Header */}
      <header
        data-site-header
        className="sticky top-0 z-20 border-b border-slate-200 bg-slate-50"
      >
        <div className="mx-auto flex max-w-[1080px] xl:max-w-[1240px] items-center justify-between px-8 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="text-lg font-bold tracking-tight text-brand-900">
              {BRAND.name}
              <span className="align-top text-[0.6em] font-normal text-slate-400">
                ™
              </span>
            </span>
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <div className="hidden items-center gap-6 lg:flex">
              {NAV.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="font-medium text-slate-600 transition-colors duration-150 hover:text-slate-900"
                >
                  {item.label}
                </a>
              ))}
              <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
            </div>
            <Link
              href="/login"
              className="font-medium text-slate-600 transition-colors duration-150 hover:text-slate-900"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-md bg-brand-600 px-4 py-2 font-semibold text-white transition-colors duration-150 hover:bg-brand-700"
            >
              Start your free pilot
            </Link>
          </nav>
        </div>
      </header>

      <SceneStage>
        {/* Hero */}
        <Scene effect="rise" className="bg-slate-50" dwell={4.5} dwellAtEnd>
          <section className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] grid-cols-1 items-center gap-16 px-8 pb-20 pt-24 md:grid-cols-[1.05fr_0.95fr]">
            <div>
              <Reveal>
                <p className="text-[12px] font-medium text-slate-500">
                  Text message assistant for businesses that book by phone
                </p>
              </Reveal>
              <Reveal variant="drop" className="mt-6" delay={80}>
                <h1 className="font-display text-[44px] leading-[1.04] tracking-[-0.01em] text-brand-900 sm:text-[58px]">
                  Book the jobs behind the calls you{" "}
                  <em className="relative inline-block not-italic text-brand-600">
                    miss
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 100 14"
                      preserveAspectRatio="none"
                      className="absolute -bottom-1.5 left-0 h-3 w-full overflow-visible text-brand-300"
                    >
                      <path
                        d="M3 3 Q 50 15 97 3"
                        pathLength={1}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        className="draw-stroke"
                      />
                    </svg>
                  </em>
                </h1>
              </Reveal>
              <Reveal variant="tilt-up" className="mt-6" delay={160}>
                <p className="max-w-[32em] text-lg leading-relaxed text-slate-600">
                  When nobody can pick up, {BRAND.name} texts the caller back
                  within seconds, finds out what they need, and pages your
                  team, so they book with you instead of the next name on
                  Google. Built in Ontario for home services, clinics, salons,
                  restaurants and anyone whose calendar fills by phone.
                </p>
              </Reveal>
              <Reveal className="mt-8" delay={240}>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/signup"
                    className="rounded-md bg-brand-600 px-6 py-3 font-semibold text-white transition-colors duration-150 hover:bg-brand-700"
                  >
                    Start your free 14-day pilot
                  </Link>
                  <a
                    href="#how-it-works"
                    className="rounded-md border border-slate-300 px-6 py-3 font-semibold text-brand-900 transition-colors duration-150 hover:border-slate-400 hover:bg-slate-50"
                  >
                    How it works
                  </a>
                </div>
              </Reveal>
            </div>

            {/* Live recovery card: the conversation plays itself out on arrival.
            The AI flags and pages; a person offers the time (it never books). */}
            <Reveal variant="swing-right" className="relative" delay={160}>
              <div
                aria-hidden="true"
                className="absolute inset-0 translate-x-3 translate-y-3 rounded-lg border border-brand-100 bg-brand-50"
              />
              <div className="relative">
                <ChatPlayback
                  caller="Dave Kowalski"
                  phone="(905) 555-0142"
                  missedAt="10:12 AM"
                  messages={DEMO_CHAT}
                  pagedLine="Team paged with the summary · 10:12 AM"
                />
              </div>
            </Reveal>
          </section>
        </Scene>

        {/* The problem, as a stack of waiting callers (2026-12-02) */}
        <OutnumberedScene />

        {/* The slogan statement */}
        <Scene effect="zoom-in" className="bg-slate-50">
          <section className="py-24">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] grid-cols-1 items-center gap-12 px-8 md:grid-cols-[1.15fr_0.85fr]">
              <Reveal variant="swing-left">
                <Photo
                  image={LANDING_IMAGES.catchLine}
                  aspect="aspect-[3/2]"
                />
              </Reveal>
              <div>
                <Reveal variant="zoom-far" delay={120}>
                  <h2 className="max-w-[16em] font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[42px]">
                    &ldquo;A catch line for the customers who slip through the
                    cracks&rdquo;
                  </h2>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-6" delay={200}>
                  <p className="max-w-[30em] text-[17px] leading-relaxed text-slate-600">
                    Every business that runs on the phone has customers who
                    never make it onto the calendar. They called once, while
                    you were on a roof, with a client or just after closing,
                    reached voicemail, and booked someone else. Nobody ever
                    knew they tried.
                  </p>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-4" delay={260}>
                  <p className="max-w-[30em] text-[17px] leading-relaxed text-slate-600">
                    {BRAND.name} is the line that catches them. When a call
                    goes unanswered, the caller gets a text from you within
                    seconds, and your team gets their name and what they need
                    while they are still deciding who to call next.
                  </p>
                </Reveal>
              </div>
            </div>
          </section>
        </Scene>

        {/* Who it is for: the wider market (2026-12) */}
        <Scene effect="from-bottom" className="bg-slate-50">
          <section id="who" className="scroll-mt-20 border-t border-slate-200 py-24">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] grid-cols-1 gap-14 px-8 md:grid-cols-[0.85fr_1.15fr]">
              <div>
                <Reveal>
                  <p className="text-[12px] font-medium text-slate-500">
                    Who it&apos;s for
                  </p>
                </Reveal>
                <Reveal variant="swing-left" className="mt-5" delay={80}>
                  <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[42px]">
                    Any business where the person who should answer is busy
                    doing the work
                  </h2>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-5" delay={160}>
                  <p className="text-[16px] leading-relaxed text-slate-600">
                    We started with dental clinics in Ontario. The same gap
                    shows up anywhere work is booked by phone, so {BRAND.name}{" "}
                    now sets up home services, clinics, salons, restaurants
                    and other appointment businesses, each one by hand.
                  </p>
                </Reveal>
                <Reveal variant="zoom-far" className="mt-10" delay={220}>
                  <Photo image={LANDING_IMAGES.tradesVan} aspect="aspect-[3/2]" />
                </Reveal>
                <Reveal variant="zoom-far" className="mt-4 hidden md:block" delay={280}>
                  <Photo image={LANDING_IMAGES.vetDesk} aspect="aspect-[3/2]" />
                </Reveal>
              </div>
              <div className="border-t border-slate-200">
                {INDUSTRIES.map((row, i) => (
                  <Reveal
                    variant="tilt-up"
                    key={row.label}
                    delay={Math.min(i * 80, 240)}
                    className="draw-row grid gap-2 border-b border-slate-200 py-7 sm:grid-cols-[9.5rem_1fr] sm:gap-6"
                  >
                    <p className="pt-1 font-mono text-[12px] text-brand-600">
                      {row.label}
                    </p>
                    <div>
                      <p className="text-[16px] leading-relaxed text-slate-600">
                        {row.moment}
                      </p>
                      <p className="mt-2 text-[16px] font-semibold leading-relaxed text-brand-900">
                        {row.catch}
                      </p>
                    </div>
                  </Reveal>
                ))}
                <Reveal variant="tilt-up" className="mt-8" delay={200}>
                  <p className="text-[15px] leading-relaxed text-slate-500">
                    Not sure yours fits?{" "}
                    <a
                      href="/contact"
                      className="font-semibold text-brand-700 underline-offset-4 transition-colors duration-150 hover:text-brand-900 hover:underline"
                    >
                      Tell us how your calls come in
                    </a>{" "}
                    and we will give you a straight answer.
                  </p>
                </Reveal>
              </div>
            </div>
          </section>
        </Scene>

        {/* The lunch-hour test: the problem, proven by the reader */}
        <Scene effect="slide" className="bg-slate-50">
          <section className="border-t border-slate-200 py-24">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] grid-cols-1 items-start gap-10 px-8 md:grid-cols-[1.1fr_0.9fr]">
              <div>
                <Reveal variant="swing-right">
                  <p className="text-[12px] font-medium text-slate-500">
                    Try this tomorrow
                  </p>
                </Reveal>
                <Reveal variant="swing-right" className="mt-5" delay={80}>
                  <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[44px]">
                    Call your own business at your busiest hour
                  </h2>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-10" delay={160}>
                  <Photo
                    image={LANDING_IMAGES.emptyDesk}
                    aspect="aspect-[16/9]"
                  />
                </Reveal>
              </div>
              <div className="md:pt-10">
                <Reveal variant="swing-right" delay={140}>
                  <p className="text-[17px] leading-relaxed text-slate-600">
                    If it rings out, that caller just met your voicemail. Some
                    will leave a message. Some will dial the next name on the
                    list, and you will never know they called. It is the same
                    test we run before we talk to any business.
                  </p>
                </Reveal>
                <Reveal variant="swing-right" className="mt-4" delay={200}>
                  <p className="text-[17px] leading-relaxed text-slate-600">
                    With {BRAND.name}, that call would have been forwarded, the
                    caller texted back within seconds, and your team paged with
                    who it was and what they need.
                  </p>
                </Reveal>
                <Reveal variant="swing-right" className="mt-4" delay={260}>
                  <p className="text-[17px] leading-relaxed text-slate-600">
                    The busy hour is only one gap. Calls also ring out while
                    you are driving between jobs, under a sink, with a client
                    in the chair, serving the dinner rush, or closed for the
                    evening. Every one of those callers makes the same choice:
                    wait, leave a message, or try someone else.
                  </p>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-8" delay={320}>
                  <div className="rounded-md border border-slate-200 bg-white p-6">
                    <p className="text-[12px] font-medium text-brand-600">
                      The two-minute test
                    </p>
                    <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                      Call from your own cell when you are busiest, let it
                      ring, and write down what you hear. Send it to us and we
                      will tell you plainly whether {BRAND.name} would help
                      your business.
                    </p>
                    <a
                      href="/contact"
                      className="mt-4 inline-block text-[15px] font-semibold text-brand-700 underline-offset-4 transition-colors duration-150 hover:text-brand-900 hover:underline"
                    >
                      Tell us what you heard
                    </a>
                  </div>
                </Reveal>
              </div>
            </div>
          </section>
        </Scene>

        {/* How it works: one unanswered call, annotated */}
        <Scene effect="from-bottom" className="bg-slate-50">
          <section
            id="how-it-works"
            className="scroll-mt-20 border-t border-slate-200 py-24"
          >
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] grid-cols-1 gap-14 px-8 md:grid-cols-[0.8fr_1.2fr]">
              <div>
                <Reveal>
                  <p className="text-[12px] font-medium text-slate-500">
                    How it works
                  </p>
                </Reveal>
                <Reveal variant="swing-left" className="mt-5" delay={80}>
                  <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[40px]">
                    What happens when a call rings out
                  </h2>
                </Reveal>
                <Reveal variant="swing-left" className="mt-5" delay={160}>
                  <p className="text-[16px] leading-relaxed text-slate-600">
                    {BRAND.name} sits behind your existing line. It only sees
                    the calls your team could not pick up, and everything
                    automated happens by text. You stay in charge of the
                    schedule.
                  </p>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-10" delay={220}>
                  <DeskPagePhone />
                </Reveal>
              </div>
              <div className="border-t border-slate-200">
                {CALL_PATH.map((row, i) => (
                  <Reveal
                    variant="tilt-up"
                    key={row.label}
                    delay={Math.min(i * 80, 240)}
                    className="draw-row grid gap-2 py-7 sm:grid-cols-[8.5rem_1fr] sm:gap-6"
                  >
                    <p className="text-[12px] font-medium pt-1 text-brand-600">
                      {row.label}
                    </p>
                    <div>
                      <h3 className="text-[17px] font-semibold text-brand-900">
                        {row.title}
                      </h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                        {row.body}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        </Scene>

        {/* The part your team sees */}
        <Scene effect="flip" className="bg-white" dwell={0.8} dwellAtEnd>
          <section className="border-y border-slate-200 bg-white py-24">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] items-center gap-14 px-8 md:grid-cols-[0.9fr_1.1fr]">
              <div>
                <Reveal variant="zoom-far">
                  <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[40px]">
                    The part your team sees
                  </h2>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-5" delay={120}>
                  <p className="text-lg leading-relaxed text-slate-600">
                    Every caught call lands in a shared inbox with the story
                    already written: who called, why, how urgent, and whether
                    they want to book. Open it on the office computer or your
                    phone in the truck.
                  </p>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-4" delay={200}>
                  <p className="text-[15px] leading-relaxed text-slate-500">
                    Urgent calls page your team by text the moment they are
                    flagged.
                  </p>
                </Reveal>
              </div>
              <Reveal variant="swing-right" delay={180}>
                <InboxArrival
                  arrival={
                    <div className="bg-brand-50/40 px-5 py-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-brand-900">
                          Priya Shah
                        </span>
                        <span className="text-[12px] font-medium text-brand-600">
                          Just now
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[13px] text-slate-600">
                        New customer, wants an AC install before summer
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                          New customer
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Ready to book
                        </span>
                      </div>
                    </div>
                  }
                >
                  <div className="divide-y divide-slate-100">
                    <div className="px-5 py-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-brand-900">
                          Dave Kowalski
                        </span>
                        <span className="text-[11px] text-slate-400">
                          2m ago
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[13px] text-slate-600">
                        Furnace out, no heat, home all afternoon
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                          Urgent
                        </span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          Needs attention
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Ready to book
                        </span>
                      </div>
                    </div>
                    <div className="px-5 py-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-brand-900">
                          James Okonkwo
                        </span>
                        <span className="text-[11px] text-slate-400">
                          1h ago
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[13px] text-slate-600">
                        Wants to move Thursday&apos;s maintenance visit to next week
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                          Reschedule
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                          Handled
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-[12px] font-medium border-t border-slate-100 bg-slate-50 px-5 py-2.5 text-slate-500">
                    Example data · This is the live dashboard your team signs
                    into
                  </div>
                </InboxArrival>
              </Reveal>
            </div>
          </section>
        </Scene>

        {/* Landing v2: the product, why it differs, why businesses choose it */}
        <WhyCatchlineScenes />

        {/* Get to know Catchline: sliding cards, each opens its detail */}
        <Scene effect="slide" className="bg-slate-50">
          <section id="explore" className="scroll-mt-20 overflow-hidden py-24">
            <div className="mx-auto max-w-[1080px] xl:max-w-[1240px] px-8">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div>
                  <Reveal>
                    <p className="text-[12px] font-medium text-slate-500">
                      Get to know {BRAND.name}
                    </p>
                  </Reveal>
                  <Reveal variant="drop" className="mt-5" delay={80}>
                    <h2 className="max-w-[16em] font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[40px]">
                      Everything an owner asks before saying yes
                    </h2>
                  </Reveal>
                </div>
                <Reveal variant="zoom-far" delay={140}>
                  <p className="max-w-[22em] text-[15px] leading-relaxed text-slate-500">
                    Slide through, and open any card for the full detail.
                  </p>
                </Reveal>
              </div>
              <Reveal className="mt-12" delay={120}>
                <ExploreCarousel
                  cards={[
                    {
                      id: "fit",
                      eyebrow: "Who it is for",
                      title: "Owner-run businesses that still live on the phone",
                      big: "Books by phone",
                      teaser:
                        "Trades, clinics, salons and restaurants where the person who should answer is usually busy doing the work.",
                      tone: "ink",
                      detail: <FitDetail />,
                    },
                    {
                      id: "compare",
                      eyebrow: "How it compares",
                      title:
                        "What happens to a missed call, depending on what answers it",
                      big: "No bot on the phone",
                      teaser:
                        "Voicemail, answering services, AI voice receptionists and phone-system texts, side by side.",
                      tone: "light",
                      detail: <CompareDetail />,
                    },
                    {
                      id: "privacy",
                      eyebrow: "Privacy and safeguards",
                      title: "Built for sensitive information from the start",
                      big: "Database in Montreal",
                      teaser:
                        "Account-level separation, an append-only audit log, a 365-day purge and no model training. Texts and replies run through Twilio and OpenAI.",
                      tone: "accent",
                      detail: <PrivacyDetail />,
                    },
                    {
                      id: "pilot",
                      eyebrow: "The 14-day pilot",
                      title: "Judge it on your own calls, not on our word",
                      big: "14 days, free",
                      teaser:
                        "Set up with you, tested on your real line, reviewed call by call at the end.",
                      tone: "ink",
                      detail: <PilotDetail />,
                    },
                    {
                      id: "line",
                      eyebrow: "Your phone line",
                      title: "A forwarding setting, not a new phone system",
                      big: "Keep your number",
                      teaser:
                        "Your carrier forwards only the calls nobody picks up. Turn it off and everything is as it was.",
                      tone: "light",
                      detail: <LineDetail />,
                    },
                  ]}
                />
              </Reveal>
            </div>
          </section>
        </Scene>

        {/* What is live today (2026-12-02) */}
        <LiveTodayScene />

        {/* The deal: dark pricing band */}
        <Scene effect="zoom-in" className="bg-brand-900">
          <section id="pricing" className="scroll-mt-20 bg-brand-900 py-24">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] gap-14 px-8 md:grid-cols-[1.05fr_0.95fr]">
            <div>
              <Reveal>
                <p className="text-[12px] font-medium text-slate-400">
                  See it on your own line first
                </p>
              </Reveal>
              <Reveal variant="zoom-far" className="mt-6" delay={100}>
                <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
                  <span className="font-display text-[80px] leading-none text-white sm:text-[104px]">
                    $150
                  </span>
                  <span className="text-[12px] font-medium text-slate-400">
                    CAD per month · After the free 14-day pilot
                  </span>
                </div>
              </Reveal>
              <Reveal variant="tilt-up" className="mt-6" delay={180}>
                <p className="max-w-[44em] text-[16px] leading-relaxed text-slate-300">
                  We start with a 14-day pilot on your real phone number. If it
                  brings you bookings, you continue.{" "}
                  <strong className="font-semibold text-white">
                    If it doesn&apos;t, we take it off your line and you owe
                    nothing.
                  </strong>{" "}
                  No contract, cancel anytime.
                </p>
              </Reveal>
              <Reveal variant="tilt-up" className="mt-4" delay={240}>
                <p className="max-w-[44em] text-[16px] leading-relaxed text-slate-300">
                  The price covers everything: your dedicated Catchline number
                  (you keep your current one), the instant text-back and intake,
                  paging for your team with the shared inbox and missed-call log,
                  and setup done with you, including the call forwarding on your
                  existing line.
                </p>
              </Reveal>
              <Reveal
                variant="tilt-up"
                className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3"
                delay={200}
              >
                <Link
                  href="/signup"
                  className="inline-block rounded-md bg-white px-7 py-3.5 font-semibold text-brand-900 transition-colors duration-150 hover:bg-slate-100"
                >
                  Start a pilot
                </Link>
                <a
                  href="/contact"
                  className="text-[15px] font-medium text-slate-300 underline-offset-4 transition-colors duration-150 hover:text-white hover:underline"
                >
                  Questions first? Ask us
                </a>
              </Reveal>
            </div>
            <div>
              <Reveal variant="swing-right" delay={160}>
                <p className="text-[12px] font-medium text-slate-400">
                  How the 14-day pilot runs
                </p>
              </Reveal>
              <div className="mt-4 border-t border-white/15">
                {PILOT.map((row, i) => (
                  <Reveal
                    key={row.when}
                    variant="tilt-up"
                    delay={Math.min(200 + i * 80, 440)}
                    className="grid gap-2 border-b border-white/15 py-5 sm:grid-cols-[7.5rem_1fr] sm:gap-6"
                  >
                    <p className="pt-0.5 font-mono text-[12px] text-brand-300">
                      {row.when}
                    </p>
                    <p className="text-[15px] leading-relaxed text-slate-300">
                      {row.body}
                    </p>
                  </Reveal>
                ))}
              </div>
            </div>
            </div>
          </section>
        </Scene>

        {/* FAQ */}
        <Scene effect="from-bottom" className="bg-slate-50">
          <section id="questions" className="scroll-mt-20 py-24">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] gap-12 px-8 md:grid-cols-[0.75fr_1.25fr]">
              <div>
                <Reveal variant="drop">
                  <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[40px]">
                    Questions
                  </h2>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-5" delay={100}>
                  <p className="max-w-[24em] text-[16px] leading-relaxed text-slate-600">
                    The things owners ask us most, about their phone number,
                    their customers and their data. If yours is not
                    here, ask us directly and a person will answer.
                  </p>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-6" delay={160}>
                  <a
                    href="/contact"
                    className="inline-block rounded-md border border-slate-300 px-5 py-2.5 text-[15px] font-semibold text-brand-900 transition-colors duration-150 hover:border-slate-400 hover:bg-slate-50"
                  >
                    Ask a question
                  </a>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-10" delay={220}>
                  <div className="max-w-[24em] border-t border-slate-200 pt-6">
                    <p className="text-[12px] font-medium text-brand-600">
                      Phone carrier or setup questions
                    </p>
                    <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                      Most of these get settled on the setup call. We turn on
                      forwarding with you and place a test call on your real
                      line, so you hear and read exactly what a caller will
                      before anything goes live.
                    </p>
                  </div>
                </Reveal>
              </div>
              <div>
                {FAQ.map((item, i) => (
                  <Reveal
                    variant="tilt-up"
                    key={item.q}
                    delay={Math.min(i * 60, 240)}
                  >
                    <details className="group border-b border-slate-200">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left [&::-webkit-details-marker]:hidden">
                        <span className="text-[17px] font-semibold text-brand-900">
                          {item.q}
                        </span>
                        <Plus className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 group-open:rotate-45" />
                      </summary>
                      <p className="pb-6 pr-8 text-[15px] leading-relaxed text-slate-600">
                        {item.a}
                      </p>
                    </details>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        </Scene>

        {/* Closing: talk to a person */}
        <Scene effect="slide-left" className="bg-slate-50" dwell={0}>
          <section className="border-t border-slate-200 bg-slate-50 py-20">
            <div className="mx-auto mb-14 max-w-[1080px] xl:max-w-[1240px] px-8">
              <Reveal variant="zoom-far">
                <Photo
                  image={LANDING_IMAGES.calmReception}
                  aspect="aspect-[21/8]"
                />
              </Reveal>
            </div>
            <div className="mx-auto flex max-w-[1080px] xl:max-w-[1240px] flex-col items-start justify-between gap-8 px-8 md:flex-row md:items-center">
              <div className="max-w-[34em]">
                <Reveal variant="zoom-far">
                  <h2 className="font-display text-[28px] leading-[1.15] tracking-[-0.01em] text-brand-900 sm:text-[34px]">
                    Talk to the people who set it up
                  </h2>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-4" delay={100}>
                  <p className="text-[16px] leading-relaxed text-slate-600">
                    We configure your number, test it on your real line with
                    you, and stay on call through the pilot. Email us with any
                    question, including the awkward ones about privacy and your
                    phone carrier.
                  </p>
                </Reveal>
              </div>
              <Reveal variant="swing-right" delay={160}>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/signup"
                    className="rounded-md bg-brand-600 px-6 py-3 font-semibold text-white transition-colors duration-150 hover:bg-brand-700"
                  >
                    Start a pilot
                  </Link>
                  <a
                    href="/contact"
                    className="rounded-md border border-slate-300 bg-white px-6 py-3 font-semibold text-brand-900 transition-colors duration-150 hover:border-slate-400"
                  >
                    Ask a question
                  </a>
                </div>
              </Reveal>
            </div>
          </section>

          <footer className="border-t border-slate-200 py-14">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] gap-10 px-8 text-[14px] sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
              <div>
                <div className="flex items-center gap-2.5">
                  <LogoMark className="h-7 w-auto" />
                  <span className="text-base font-bold tracking-tight text-brand-900">
                    {BRAND.name}
                  </span>
                </div>
                <p className="mt-4 max-w-[22em] leading-relaxed text-slate-500">
                  The text message assistant for businesses that book by phone. Built in Ontario. {BRAND.tagline}
                </p>
              </div>
              <div>
                <p className="text-[12px] font-medium text-slate-500">
                  Product
                </p>
                <ul className="mt-4 space-y-2.5">
                  {NAV.map((item) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        className="text-slate-600 transition-colors duration-150 hover:text-slate-900"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[12px] font-medium text-slate-500">
                  Legal
                </p>
                <ul className="mt-4 space-y-2.5">
                  <li>
                    <Link
                      href="/terms"
                      className="text-slate-600 transition-colors duration-150 hover:text-slate-900"
                    >
                      Terms
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/privacy"
                      className="text-slate-600 transition-colors duration-150 hover:text-slate-900"
                    >
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/dpa"
                      className="text-slate-600 transition-colors duration-150 hover:text-slate-900"
                    >
                      Data Processing Agreement
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <p className="text-[12px] font-medium text-slate-500">
                  Contact
                </p>
                <ul className="mt-4 space-y-2.5">
                  <li>
                    <a
                      href="/contact"
                      className="text-slate-600 transition-colors duration-150 hover:text-slate-900"
                    >
                      Contact us
                    </a>
                  </li>
                  <li>
                    <Link
                      href="/login"
                      className="text-slate-600 transition-colors duration-150 hover:text-slate-900"
                    >
                      Customer sign in
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
            <div className="mx-auto mt-12 max-w-[1080px] xl:max-w-[1240px] px-8">
              <div className="border-t border-slate-200 pt-6 text-[13px] text-slate-400">
                © {new Date().getFullYear()} {BRAND.name}. Database hosted in
                Canada.
              </div>
            </div>
          </footer>
        </Scene>
      </SceneStage>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Detail panels for the "Get to know" cards. Plain content: the panel itself
// handles the motion.

function FitDetail() {
  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-8 md:grid-cols-2">
      <div className="border-t-2 border-brand-600 pt-5">
        <p className="text-[12px] font-medium text-brand-600">
          A strong fit
        </p>
        <p className="mt-3 text-[16px] leading-relaxed text-slate-600">
          A small or mid-sized business that books most of its work by phone:
          a heating, plumbing or electrical company, a dental or vet clinic, a
          salon, spa or restaurant. You pay for ads, reviews or referrals to
          make that phone ring, and the person who should answer it is often
          on a job, with a client or serving a table. You feel every caller who
          goes elsewhere.
        </p>
      </div>
      <div className="border-t-2 border-slate-200 pt-5">
        <p className="text-[12px] font-medium text-slate-500">
          Probably not a fit yet
        </p>
        <p className="mt-3 text-[16px] leading-relaxed text-slate-600">
          Large companies with their own call centre, businesses that already
          pay an answering service they are happy with, and anyone who wants
          software to book appointments with no person involved. {BRAND.name}{" "}
          keeps a person in charge of every booking, on purpose.
        </p>
      </div>
    </div>
  );
}

function CompareDetail() {
  return (
    <div>
      <div className="-mx-6 overflow-x-auto px-6 sm:-mx-10 sm:px-10">
        <table className="w-full min-w-[760px] border-collapse text-left text-[14px]">
          <thead>
            <tr>
              <th className="w-[15%] pb-4" />
              {COMPARE_COLS.map((col, i) => (
                <th
                  key={col}
                  scope="col"
                  className={`px-3 pb-4 pt-4 align-bottom text-[12px] font-medium font-normal ${
                    i === 0
                      ? "rounded-t-md border-t-2 border-brand-600 bg-brand-50 text-brand-700"
                      : "text-slate-400"
                  }`}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map((row) => (
              <tr key={row.label} className="border-t border-slate-200">
                <th
                  scope="row"
                  className="py-4 pr-3 align-top text-[13px] font-semibold text-brand-900"
                >
                  {row.label}
                </th>
                {row.cells.map((cell, i) => (
                  <td
                    key={i}
                    className={`px-3 py-4 align-top leading-relaxed ${
                      i === 0
                        ? "bg-brand-50 font-medium text-brand-900"
                        : "text-slate-500"
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-5 text-[13px] leading-relaxed text-slate-400">
        General descriptions of each kind of service, not of any specific
        product. Features vary by vendor.
      </p>
    </div>
  );
}

function PrivacyDetail() {
  return (
    <div>
      <p className="max-w-[40em] text-[16px] leading-relaxed text-slate-600">
        Here is exactly how caller data is handled. The full terms are in our{" "}
        <Link
          href="/privacy"
          className="font-medium text-brand-700 underline underline-offset-4 transition-colors duration-150 hover:text-brand-900"
        >
          Privacy Policy
        </Link>{" "}
        and{" "}
        <Link
          href="/dpa"
          className="font-medium text-brand-700 underline underline-offset-4 transition-colors duration-150 hover:text-brand-900"
        >
          Data Processing Agreement
        </Link>
        , which every business can review before the pilot starts.
      </p>
      <dl className="mt-8 border-t border-slate-200">
        {SAFEGUARDS.map((row) => (
          <div
            key={row.label}
            className="grid gap-1.5 border-b border-slate-200 py-4 sm:grid-cols-[9rem_1fr] sm:gap-6"
          >
            <dt className="text-[12px] font-medium pt-0.5 text-slate-500">
              {row.label}
            </dt>
            <dd className="text-[15px] leading-relaxed text-slate-700">
              {row.body}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function PilotDetail() {
  return (
    <div>
      <p className="max-w-[40em] text-[16px] leading-relaxed text-slate-600">
        The pilot runs on your real phone line, and at the end you see the same
        numbers we do: calls caught, callers who replied, jobs and appointments
        your team booked from them, and how many seconds each caller waited for the
        first text.
      </p>
      <div className="mt-8 border-t border-slate-200">
        {PILOT.map((row) => (
          <div
            key={row.when}
            className="grid gap-2 border-b border-slate-200 py-5 sm:grid-cols-[9rem_1fr] sm:gap-6"
          >
            <p className="text-[12px] font-medium pt-1 text-brand-600">
              {row.when}
            </p>
            <p className="text-[15px] leading-relaxed text-slate-600">
              {row.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function LineDetail() {
  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
      <p className="text-[16px] leading-relaxed text-slate-600">
        You keep your current number, your staff and your phone system. Your
        carrier forwards calls that ring out or hit a busy line to a dedicated{" "}
        {BRAND.name} number we set up for you, usually after about four rings.
        Calls your team answers never touch {BRAND.name}.
      </p>
      <p className="text-[16px] leading-relaxed text-slate-600">
        It works with any line that supports conditional call forwarding, which
        most business landlines and VoIP systems offer. We confirm yours and
        turn it on with you during setup. There is no hardware to install, and
        nothing changes in your booking software. Turn the
        forwarding off and everything is back to exactly how it was.
      </p>
    </div>
  );
}
