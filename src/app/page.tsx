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
    a: "Any business that books work by phone and sometimes cannot pick up, from home services to clinics, salons and restaurants. We set each one up by hand, so we can tell you on the first call whether it fits.",
  },
  {
    q: "Does my phone number change?",
    a: "No. Your carrier forwards unanswered or busy calls to a Catchline number we set up for you, after about four rings. Turn forwarding off and everything goes back to how it was.",
  },
  {
    q: "I am out on jobs all day. Who gets the page?",
    a: "Whoever you choose: your cell, the office manager's or a dispatcher's. The full conversation waits in the dashboard.",
  },
  {
    q: "What do callers see when we text back?",
    a: "A text from your Catchline number that opens with your business name, in words you approve.",
  },
  {
    q: "Does an AI answer our phone calls?",
    a: "No. A forwarded caller hears a short recorded greeting saying a text is on the way. Everything automated happens by text, and your team can take over any time.",
  },
  {
    q: "Will it quote prices, give advice or book appointments?",
    a: "No. It only asks for their name, what they need, how urgent it is and whether they want to book. Your team handles prices, advice and booking. If a message sounds like an emergency, the caller is told to call 911 and your team is paged.",
  },
  {
    q: "What happens after hours?",
    a: "The 9 PM caller gets a text within seconds, and you start the morning knowing who called and why.",
  },
  {
    q: "Which phone systems does it work with?",
    a: "Any line with call forwarding on no answer and on busy, which most landlines, cell plans and internet phone systems have. We check yours during setup. Nothing to install.",
  },
  {
    q: "Where is customer data stored?",
    a: "Our database is in Montreal, Canada. Twilio and OpenAI, which send texts and draft replies, may process phone numbers and message text in the United States. Details are in our Privacy Policy and Data Processing Agreement.",
  },
  {
    q: "What if a caller wants to talk to a person?",
    a: "The automated replies stop and your team is paged. You can also take over any conversation from the inbox.",
  },
  {
    q: "Can we change what the text says?",
    a: "Yes. We write the first version with you, and you can change it in settings.",
  },
  {
    q: "What if the caller is on a landline?",
    a: "Landlines cannot get texts, but the call still lands in your missed-call log with the number, so your team can call back.",
  },
];

// What happens to one unanswered call, in order. Rendered as annotated rows,
// not numbered steps or cards (docs/15).
const CALL_PATH: Array<{ label: string; title: string; body: string }> = [
  {
    label: "The call",
    title: "Nobody can pick up",
    body: "Your carrier forwards the unanswered call to your Catchline number. The caller hears a short greeting from your business. No AI speaks on the phone.",
  },
  {
    label: "The text",
    title: "The caller gets a text from you",
    body: "Within seconds they get a text that opens with your business name.",
  },
  {
    label: "The intake",
    title: "The assistant asks what they need",
    body: "It asks their name, the reason, how urgent it is and whether they want to book. Emergencies are told to call 911.",
  },
  {
    label: "The handoff",
    title: "Your team takes it from there",
    body: "Your team gets a short summary by text and the full conversation in the inbox. A person books the job in your own system.",
  },
];


// The hero demo, a home-services call (the wider market, 2026-12). The
// assistant flags and pages; a named person offers the time (demo honesty
// rule in CLAUDE.md). Business and people are invented examples.
const DEMO_CHAT: ChatMessage[] = [
  {
    from: "clinic",
    text: "Hi, this is Northfield Heating & Cooling. Sorry we missed your call, we're out on a job. How can we help?",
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
      "You are on a roof or driving between jobs. The caller with no heat tries the next company on Google.",
    catch:
      "They get a text from you, and you see what broke and how urgent it is before you climb down.",
  },
  {
    label: "Dental and vet clinics",
    moment:
      "The front desk is on the other line or at lunch, and a new patient's call rings out.",
    catch:
      "The caller gets a text, and the desk gets their name and reason.",
  },
  {
    label: "Salons, spas and studios",
    moment:
      "Everyone is with a client when someone calls to book this week.",
    catch:
      "The text asks what they want and when, so your team can reply between appointments.",
  },
  {
    label: "Restaurants",
    moment:
      "Nobody can leave the floor during the dinner rush to take a reservation.",
    catch:
      "The caller says how many and which night, and your host confirms when there is a minute.",
  },
  {
    label: "Anyone booked by phone",
    moment:
      "Auto shops, cleaners, movers, tutors: small teams where the person who answers is also doing the work.",
    catch:
      "Every missed call becomes a name and a reason, not a number to guess at.",
  },
];

// The pilot, in order. Mirrors the onboarding playbook (docs/18).
const PILOT: Array<{ when: string; body: string }> = [
  {
    when: "Before day 1",
    body: "We set up your Catchline number, your text-back message and who gets alerts.",
  },
  {
    when: "Day 1",
    body: "We turn on call forwarding with you and make a test call on your real line.",
  },
  {
    when: "Days 2 to 13",
    body: "Unanswered calls get a text back, your team gets alerts, and every call is logged.",
  },
  {
    when: "Day 14",
    body: "We go through every caught call and every booking that came from one. Keep it at $150 a month, or we turn it off and you owe nothing.",
  },
];

// About us. Names, roles and one-line bios only (as written in the team
// report); initials instead of photos (team decision, 2026-12-01).
const TEAM: Array<{ name: string; role: string; bio: string }> = [
  {
    name: "Andrew Li",
    role: "Founder",
    bio: "Built the product: the text assistant, the dashboard and the phone setup behind it.",
  },
  {
    name: "Pierce Mercer",
    role: "Co-founder",
    bio: "Runs outreach to businesses, including the lunch-hour calls that show whether a phone is going unanswered.",
  },
  {
    name: "Michael Huang",
    role: "Co-founder",
    bio: "Owns the pilot experience, from setting up your line to the review on day 14.",
  },
  {
    name: "Jack Deudney",
    role: "Co-founder",
    bio: "Owns our costs and the budget, so the price you pay stays simple.",
  },
];

const NAV: Array<{ href: string; label: string }> = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#who", label: "Who it's for" },
  { href: "#features", label: "Features" },
  { href: "#about", label: "About" },
  { href: "#pricing", label: "Pricing" },
  { href: "#questions", label: "Questions" },
  { href: "/contact", label: "Contact" },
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
              className="whitespace-nowrap font-medium text-slate-600 transition-colors duration-150 hover:text-slate-900"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-md bg-brand-600 px-4 py-2 font-semibold text-white transition-colors duration-150 hover:bg-brand-700"
            >
              <span className="sm:hidden">Free pilot</span><span className="hidden sm:inline">Start your free pilot</span>
            </Link>
          </nav>
        </div>
      </header>

      <SceneStage>
        {/* Hero */}
        <Scene effect="rise" className="bg-slate-50" dwell={4.5} dwellAtEnd>
          <section className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] grid-cols-1 items-center gap-16 px-8 pb-20 pt-24 md:grid-cols-[1.05fr_0.95fr] [&>*]:min-w-0">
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
                  Google.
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
                  pagedLine="Team paged with the summary at 10:12 AM"
                />
              </div>
            </Reveal>
          </section>
        </Scene>

        {/* The problem, as a stack of waiting callers (2026-12-02) */}
        <OutnumberedScene />

        {/* The slogan statement */}
        <Scene label="Why we exist" effect="zoom-in" className="bg-slate-50">
          <section className="py-24">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] grid-cols-1 items-center gap-12 px-8 md:grid-cols-[1.15fr_0.85fr] [&>*]:min-w-0">
              <Reveal variant="swing-left">
                <Photo
                  image={LANDING_IMAGES.catchLine}
                  aspect="aspect-[3/2]"
                />
              </Reveal>
              <div>
                <Reveal variant="zoom-far" delay={120}>
                  <h2 className="max-w-[16em] font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[42px] lg:text-[52px]">
                    &ldquo;A catch line for the customers who slip through the
                    cracks&rdquo;
                  </h2>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-6" delay={200}>
                  <p className="max-w-[30em] text-[17px] leading-relaxed text-slate-600 lg:text-[19px]">
                    Every business that books by phone loses callers it never
                    hears about. They ring while you are on a roof or with a
                    client, reach voicemail, and book someone else.
                  </p>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-4" delay={260}>
                  <p className="max-w-[30em] text-[17px] leading-relaxed text-slate-600 lg:text-[19px]">
                    {BRAND.name} texts them back within seconds and tells your
                    team who they are and what they need, while they are still
                    deciding who to call.
                  </p>
                </Reveal>
              </div>
            </div>
          </section>
        </Scene>

        {/* Who it is for: the wider market (2026-12) */}
        <Scene label="Who it's for" effect="from-bottom" className="bg-slate-50">
          <section id="who" className="scroll-mt-20 border-t border-slate-200 py-24">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] grid-cols-1 gap-14 px-8 md:grid-cols-[0.85fr_1.15fr] [&>*]:min-w-0">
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
                    We started with dental clinics in Ontario. The same problem
                    shows up anywhere work is booked by phone, so we now set up
                    other businesses too, one at a time.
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
                    <p className="text-[17px] font-semibold text-brand-900">{row.label}</p>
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
                    Not sure?{" "}
                    <a
                      href="/contact"
                      className="font-semibold text-brand-700 underline-offset-4 transition-colors duration-150 hover:text-brand-900 hover:underline"
                    >
                      Tell us how your calls come in
                    </a>{" "}
                    and we will tell you.
                  </p>
                </Reveal>
              </div>
            </div>
          </section>
        </Scene>

        {/* The lunch-hour test: the problem, proven by the reader */}
        <Scene label="Try this tomorrow" effect="slide" className="bg-slate-50">
          <section className="border-t border-slate-200 py-24">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] grid-cols-1 items-start gap-10 px-8 md:grid-cols-[1.1fr_0.9fr] [&>*]:min-w-0">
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
                    If it rings out, that caller reached your voicemail. Some
                    leave a message. Others call the next name on the list, and
                    you never find out. We run this test on every business
                    before we talk to them.
                  </p>
                </Reveal>
                <Reveal variant="swing-right" className="mt-4" delay={200}>
                  <p className="text-[17px] leading-relaxed text-slate-600">
                    With {BRAND.name}, that caller gets a text within seconds and
                    your team gets their name and reason.
                  </p>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-8" delay={320}>
                  <p className="text-[17px] leading-relaxed text-slate-600">
                    Try it at your busiest hour and tell us what you heard.
                    We will say whether {BRAND.name} would help.
                  </p>
                  <a
                    href="/contact"
                    className="mt-3 inline-block text-[15px] font-semibold text-brand-700 underline-offset-4 transition-colors duration-150 hover:text-brand-900 hover:underline"
                  >
                    Tell us what you heard
                  </a>
                </Reveal>
              </div>
            </div>
          </section>
        </Scene>

        {/* How it works: one unanswered call, annotated */}
        <Scene label="How it works" effect="from-bottom" className="bg-slate-50">
          <section
            id="how-it-works"
            className="scroll-mt-20 border-t border-slate-200 py-24"
          >
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] grid-cols-1 gap-14 px-8 md:grid-cols-[0.8fr_1.2fr] [&>*]:min-w-0">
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
        <Scene label="Your inbox" effect="flip" className="bg-white" dwell={0.8} dwellAtEnd>
          <section className="border-y border-slate-200 bg-white py-24">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] items-center gap-14 px-8 md:grid-cols-[0.9fr_1.1fr] lg:grid-cols-[0.75fr_1.25fr] [&>*]:min-w-0">
              <div>
                <Reveal variant="zoom-far">
                  <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[40px] lg:text-[54px]">
                    The part your team sees
                  </h2>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-5" delay={120}>
                  <p className="text-lg leading-relaxed text-slate-600 lg:text-[20px]">
                    Every caught call lands in one inbox with the caller&apos;s name,
                  reason and urgency already filled in. Open it at the office
                  or on your phone in the truck.
                  </p>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-4" delay={200}>
                  <p className="text-[15px] leading-relaxed text-slate-500 lg:text-[17px]">
                    Urgent calls page your team by text the moment they are
                    flagged.
                  </p>
                </Reveal>
              </div>
              <Reveal variant="swing-right" delay={180}>
                <InboxArrival
                  arrival={
                    <div className="bg-brand-50/40 px-5 py-4 lg:px-7 lg:py-6">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-brand-900 lg:text-[18px]">
                          Priya Shah
                        </span>
                        <span className="text-[12px] font-medium text-brand-600 lg:text-[13px]">
                          Just now
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[13px] text-slate-600 lg:mt-1.5 lg:text-[16px]">
                        New customer, wants an AC install before summer
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5 lg:mt-3.5 lg:gap-2">
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold lg:px-3 lg:py-1 lg:text-[13px] text-brand-700">
                          New customer
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold lg:px-3 lg:py-1 lg:text-[13px] text-emerald-800">
                          Ready to book
                        </span>
                      </div>
                    </div>
                  }
                >
                  <div className="divide-y divide-slate-100">
                    <div className="px-5 py-4 lg:px-7 lg:py-6">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-brand-900 lg:text-[18px]">
                          Dave Kowalski
                        </span>
                        <span className="text-[11px] text-slate-400 lg:text-[13px]">
                          2m ago
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[13px] text-slate-600 lg:mt-1.5 lg:text-[16px]">
                        Furnace out, no heat, home all afternoon
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5 lg:mt-3.5 lg:gap-2">
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold lg:px-3 lg:py-1 lg:text-[13px] text-red-800">
                          Urgent
                        </span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold lg:px-3 lg:py-1 lg:text-[13px] text-amber-800">
                          Needs attention
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold lg:px-3 lg:py-1 lg:text-[13px] text-emerald-800">
                          Ready to book
                        </span>
                      </div>
                    </div>
                    <div className="px-5 py-4 lg:px-7 lg:py-6">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-brand-900 lg:text-[18px]">
                          James Okonkwo
                        </span>
                        <span className="text-[11px] text-slate-400 lg:text-[13px]">
                          1h ago
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[13px] text-slate-600 lg:mt-1.5 lg:text-[16px]">
                        Wants to move Thursday&apos;s maintenance visit to next week
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5 lg:mt-3.5 lg:gap-2">
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold lg:px-3 lg:py-1 lg:text-[13px] text-brand-700">
                          Reschedule
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold lg:px-3 lg:py-1 lg:text-[13px] text-slate-600">
                          Handled
                        </span>
                      </div>
                    </div>
                    <div className="px-5 py-4 lg:px-7 lg:py-6">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-brand-900 lg:text-[18px]">
                          Maria Lopez
                        </span>
                        <span className="text-[11px] text-slate-400 lg:text-[13px]">
                          3h ago
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[13px] text-slate-600 lg:mt-1.5 lg:text-[16px]">
                        Asking about a leaky kitchen tap, any day next week works
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5 lg:mt-3.5 lg:gap-2">
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold lg:px-3 lg:py-1 lg:text-[13px] text-brand-700">
                          New customer
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold lg:px-3 lg:py-1 lg:text-[13px] text-emerald-800">
                          Ready to book
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-[12px] font-medium border-t border-slate-100 bg-slate-50 px-5 py-2.5 text-slate-500 lg:px-7 lg:py-3.5 lg:text-[14px]">
                    Example data. This is the live dashboard your team signs
                    into
                  </div>
                </InboxArrival>
              </Reveal>
            </div>
          </section>
        </Scene>

        {/* Landing v2: the product, why it differs, why businesses choose it */}
        <WhyCatchlineScenes />

        {/* What is live today (2026-12-02) */}
        <LiveTodayScene />

        {/* The deal: dark pricing band */}
        <Scene label="Pricing" effect="zoom-in" className="bg-brand-900">
          <section id="pricing" className="scroll-mt-20 bg-brand-900 py-24">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] gap-14 px-8 md:grid-cols-[1.05fr_0.95fr] lg:gap-20 [&>*]:min-w-0">
            <div>
              <Reveal>
                <p className="text-[12px] font-medium text-slate-400 lg:text-[15px]">
                  See it on your own line first
                </p>
              </Reveal>
              <Reveal variant="zoom-far" className="mt-6" delay={100}>
                <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
                  <span className="font-display text-[80px] leading-none text-white sm:text-[104px] lg:text-[140px]">
                    $150
                  </span>
                  <span className="text-[12px] font-medium text-slate-400 lg:text-[15px]">
                    CAD per month, after the free 14-day pilot
                  </span>
                </div>
              </Reveal>
              <Reveal variant="tilt-up" className="mt-6" delay={180}>
                <p className="max-w-[44em] text-[16px] leading-relaxed text-slate-300 lg:text-[19px]">
                  The first 14 days on your real phone number are free. If it
                brings you bookings, you continue.{" "}
                  <strong className="font-semibold text-white">
                    If it doesn&apos;t, we take it off your line and you owe
                    nothing.
                  </strong>{" "}
                  No contract, cancel anytime.
                </p>
              </Reveal>
              <Reveal variant="tilt-up" className="mt-4" delay={240}>
                <p className="max-w-[44em] text-[16px] leading-relaxed text-slate-300 lg:text-[19px]">
                  The price includes your Catchline number (you keep your
                current one), the text-back and intake, alerts to your team,
                the inbox and call log, and setup with you on your own line.
                </p>
              </Reveal>
              <Reveal
                variant="tilt-up"
                className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3"
                delay={200}
              >
                <Link
                  href="/signup"
                  className="inline-block rounded-md bg-white px-7 py-3.5 font-semibold text-brand-900 lg:px-9 lg:py-4 lg:text-[18px] transition-colors duration-150 hover:bg-slate-100"
                >
                  Start a pilot
                </Link>
                <a
                  href="/contact"
                  className="text-[15px] font-medium text-slate-300 lg:text-[17px] underline-offset-4 transition-colors duration-150 hover:text-white hover:underline"
                >
                  Questions first? Ask us
                </a>
              </Reveal>
            </div>
            <div>
              <Reveal variant="swing-right" delay={160}>
                <p className="text-[12px] font-medium text-slate-400 lg:text-[15px]">
                  How the 14-day pilot runs
                </p>
              </Reveal>
              <div className="mt-4 border-t border-white/15">
                {PILOT.map((row, i) => (
                  <Reveal
                    key={row.when}
                    variant="tilt-up"
                    delay={Math.min(200 + i * 80, 440)}
                    className="grid gap-2 border-b border-white/15 py-5 sm:grid-cols-[7.5rem_1fr] sm:gap-6 lg:grid-cols-[9rem_1fr] lg:py-6"
                  >
                    <p className="text-[15px] font-semibold text-brand-200 lg:text-[18px]">
                      {row.when}
                    </p>
                    <p className="text-[15px] leading-relaxed text-slate-300 lg:text-[18px]">
                      {row.body}
                    </p>
                  </Reveal>
                ))}
              </div>
            </div>
            </div>
          </section>
        </Scene>

        {/* About us */}
        <Scene label="About us" effect="slide" className="bg-white">
          <section id="about" className="scroll-mt-20 py-24">
            <div className="mx-auto grid max-w-[1080px] grid-cols-1 gap-14 px-8 md:grid-cols-[0.85fr_1.15fr] xl:max-w-[1240px] [&>*]:min-w-0">
              <div>
                <Reveal>
                  <p className="text-[12px] font-medium text-slate-500">About us</p>
                </Reveal>
                <Reveal variant="drop" className="mt-5" delay={80}>
                  <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[40px] lg:text-[52px]">
                    The people behind {BRAND.name}
                  </h2>
                </Reveal>
                <Reveal variant="swing-left" className="mt-5" delay={160}>
                  <p className="text-[16px] leading-relaxed text-slate-600">
                    {BRAND.name} started with a simple test: call a business at
                    lunch and see if anyone picks up. If nobody does, that
                    caller may already be dialing the next one on the list. We
                    built {BRAND.name} so that call still gets an answer, by
                    text, while your team stays in charge of booking.
                  </p>
                </Reveal>
                <Reveal variant="swing-left" className="mt-4" delay={220}>
                  <p className="text-[16px] leading-relaxed text-slate-600">
                    We are a four-person team in Ontario. We set up every
                    business ourselves, and you deal with us directly, not a
                    call centre.
                  </p>
                </Reveal>
              </div>
              <div className="border-t border-slate-200">
                {TEAM.map((person, i) => (
                  <Reveal
                    variant="swing-right"
                    key={person.name}
                    delay={Math.min(i * 80, 240)}
                    className="draw-row flex gap-5 py-6 lg:py-7"
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-900 text-[13px] lg:h-14 lg:w-14 lg:text-[15px] font-semibold tracking-[0.04em] text-white"
                    >
                      {person.name
                        .split(" ")
                        .map((p) => p[0])
                        .join("")}
                    </span>
                    <div>
                      <p className="text-[12px] font-medium text-brand-600">
                        {person.role}
                      </p>
                      <h3 className="mt-1 text-[17px] font-semibold text-brand-900">
                        {person.name}
                      </h3>
                      <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
                        {person.bio}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        </Scene>

        {/* FAQ */}
        <Scene label="Questions" effect="from-bottom" className="bg-slate-50">
          <section id="questions" className="scroll-mt-20 py-24">
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] gap-12 px-8 md:grid-cols-[0.75fr_1.25fr] [&>*]:min-w-0">
              <div>
                <Reveal variant="drop">
                  <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[40px]">
                    Questions
                  </h2>
                </Reveal>
                <Reveal variant="tilt-up" className="mt-5" delay={100}>
                  <p className="max-w-[24em] text-[16px] leading-relaxed text-slate-600">
                    If your question is not here, ask us and a person will
                answer.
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
                      We turn on forwarding with you and make a test call on your
                real line before anything goes live.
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
        <Scene label="Get in touch" effect="slide-left" className="bg-slate-50" dwell={0}>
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
                    We set up your number, test it on your real line with you,
                  and stay on call through the pilot. Ask us anything, about
                  privacy, your carrier or anything else.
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
            <div className="mx-auto grid max-w-[1080px] xl:max-w-[1240px] gap-10 px-8 text-[14px] sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr] [&>*]:min-w-0">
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
                  {NAV.filter((item) => item.href !== "/contact").map((item) => (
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

