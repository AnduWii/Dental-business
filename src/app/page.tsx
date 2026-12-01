import Link from "next/link";
import { BRAND } from "@/lib/constants";
import { Reveal } from "@/components/Reveal";

function LogoMark({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/icon.png" alt="" className={className} />
  );
}

function Check({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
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
    q: "Does my clinic's phone number change?",
    a: "No. You keep your current number, your staff, and your phone system. Your carrier forwards unanswered or busy calls to a dedicated Catchline number we set up for you, usually after about four rings. Turn the forwarding off and everything is back to exactly how it was.",
  },
  {
    q: "What do patients see when we text back?",
    a: "A text from your dedicated Catchline number that opens with your clinic's name. The whole conversation continues on that number.",
  },
  {
    q: "Does an AI answer our phone calls?",
    a: "No. Catchline is a text message assistant, not an AI receptionist. A forwarded call hears a short pre-set greeting saying a text is on the way, and every automated conversation happens by text. Your team can take over any thread at any time.",
  },
  {
    q: "Will the text assistant give dental advice or book appointments?",
    a: "No. It handles administrative intake only: name, reason for calling, urgency, and whether they want to book. It never gives clinical advice, quotes prices, or books times. If a message suggests an emergency, the caller is told to call 911 and your team is paged immediately.",
  },
  {
    q: "Where is patient data stored?",
    a: "Our database is hosted in Canada, in Montreal. The providers that send texts and generate replies (Twilio and OpenAI) may process phone numbers and message text in the United States. The details are in our Privacy Policy and Data Processing Agreement, linked at the bottom of this page.",
  },
  {
    q: "What happens after hours?",
    a: "The 9 PM caller gets a text back within seconds, and your front desk starts the morning knowing who called and why.",
  },
  {
    q: "Which phone systems does it work with?",
    a: "Any line that supports conditional call forwarding (forward on no answer and on busy). Most business landlines and VoIP systems offer it, and we confirm yours with you during setup. There is no hardware to install and nothing changes in your practice management software.",
  },
  {
    q: "What if a patient wants to talk to a person?",
    a: "Every first text tells them they can reply HUMAN at any time. When they do, the automated replies stop, the patient is told your team will follow up, and your front desk is paged. Staff can also take over any conversation from the inbox.",
  },
  {
    q: "Can we change what the text says?",
    a: "Yes. Your clinic sets its own text-back message in settings. The automated-assistant notice is added for you so patients always know who they are talking to.",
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
    body: "Your line rings out or is busy, and your carrier forwards the call to your dedicated Catchline number. The caller hears a short pre-set greeting from your clinic. No AI speaks on the phone.",
  },
  {
    label: "The text",
    title: "The caller gets a text from your clinic",
    body: "Within seconds the caller receives a text that opens with your clinic's name and says it is an automated assistant. They can reply HUMAN at any point to reach your team.",
  },
  {
    label: "The intake",
    title: "The assistant asks what they need",
    body: "By text, it collects their name, the reason for the call, how urgent it is, and whether they want to come in. It never gives clinical advice or quotes prices. Anything that sounds like an emergency is told to call 911.",
  },
  {
    label: "The handoff",
    title: "Your front desk takes it from there",
    body: "Staff are paged by text with a short summary, and the full conversation sits in the shared inbox. A person replies, offers a time, and books the patient in your own system.",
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
    label: "Clinic separation",
    body: "Every record is scoped to one clinic at the database level, so staff only ever see their own clinic's patients and conversations.",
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
    body: "STOP and START replies are honoured automatically, and a patient who opts out is not texted again unless they reply START.",
  },
  {
    label: "Disclosure",
    body: "The first text always says it is an automated assistant, and patients can reach a person by replying HUMAN.",
  },
  {
    label: "Model training",
    body: "Message content is not used to train AI models. The AI providers process text only to produce a reply.",
  },
  {
    label: "Clinical scope",
    body: "Administrative intake only. No diagnosis, no treatment advice, no prices. Urgency flags exist to help your desk prioritise, not to triage.",
  },
];

const NAV: Array<{ href: string; label: string }> = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#security", label: "Privacy" },
  { href: "#pricing", label: "Pricing" },
  { href: "#questions", label: "Questions" },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1080px] items-center justify-between px-8 py-4">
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
              Start a pilot
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-[1080px] grid-cols-1 items-center gap-16 px-8 pb-20 pt-24 md:grid-cols-[1.05fr_0.95fr]">
        <div>
          <Reveal>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
              Text message assistant for dental clinics
            </p>
          </Reveal>
          <Reveal className="mt-6" delay={80}>
            <h1 className="font-display text-[44px] leading-[1.04] tracking-[-0.01em] text-brand-900 sm:text-[58px]">
              Get more patients from the calls you already{" "}
              <em className="not-italic text-brand-500">miss</em>
            </h1>
          </Reveal>
          <Reveal className="mt-6" delay={160}>
            <p className="max-w-[32em] text-lg leading-relaxed text-slate-600">
              When a call to your clinic goes unanswered, {BRAND.name}&apos;s
              text message assistant texts the caller back, asks what they need,
              and pages your front desk, so they book with you instead of the
              dentist down the road.
            </p>
          </Reveal>
          <Reveal className="mt-8" delay={240}>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/signup"
                className="rounded-md bg-brand-600 px-6 py-3 font-semibold text-white transition-colors duration-150 hover:bg-brand-700"
              >
                Start your 14-day pilot
              </Link>
              <a
                href="#how-it-works"
                className="rounded-md border border-slate-300 px-6 py-3 font-semibold text-brand-900 transition-colors duration-150 hover:border-slate-400 hover:bg-slate-50"
              >
                How it works
              </a>
            </div>
          </Reveal>
          <Reveal className="mt-8" delay={300}>
            <p className="flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-[10.5px] uppercase leading-relaxed tracking-[0.12em] text-slate-400">
              {[
                "Keep your number",
                "Setup included",
                "Database in Canada",
                "No contract",
              ].map((fact) => (
                <span key={fact} className="whitespace-nowrap">
                  {fact}
                </span>
              ))}
            </p>
          </Reveal>
        </div>

        {/* Live recovery card: the conversation plays itself out on arrival.
            The AI flags and pages; a person offers the time (it never books). */}
        <Reveal className="relative" delay={160}>
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-3 translate-y-3 rounded-lg border border-brand-100 bg-brand-50"
          />
          <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-slate-100 bg-slate-50 px-4 py-3">
              <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-800">
                MA
              </span>
              <div className="leading-tight">
                <div className="text-sm font-semibold text-brand-900">
                  Maria Alvarez
                </div>
                <div className="text-[11px] text-slate-400">(416) 555-0142</div>
              </div>
              <span className="ml-auto inline-flex items-center rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-800">
                Emergency
              </span>
            </div>
            <div className="flex flex-col gap-2.5 bg-[#fbfcfe] p-4">
              <Reveal
                className="max-w-[78%] self-end rounded-[14px_14px_4px_14px] bg-brand-600 px-3 py-2 text-[13px] text-white"
                delay={1000}
              >
                Hi, this is Dr. Okafor&apos;s office. Sorry we missed your call.
                How can we help? This is an automated assistant. Reply HUMAN
                anytime to reach our team.
                <div className="mt-1 text-[11px] font-medium text-white/75">
                  Instant text-back
                </div>
              </Reveal>
              <Reveal
                className="max-w-[78%] self-start rounded-[14px_14px_14px_4px] border border-slate-100 bg-white px-3 py-2 text-[13px] text-brand-900"
                delay={2100}
              >
                Hi, I cracked a molar at lunch and it really hurts. Can I be
                seen today?
              </Reveal>
              <Reveal
                className="max-w-[78%] self-end rounded-[14px_14px_4px_14px] bg-brand-600 px-3 py-2 text-[13px] text-white"
                delay={3300}
              >
                Thanks, Maria. I&apos;ve marked this urgent and paged the front
                desk. If they can fit you in today, what time works?
                <div className="mt-1 text-[11px] font-medium text-white/75">
                  Text assistant, intake only
                </div>
              </Reveal>
              <Reveal
                className="max-w-[78%] self-start rounded-[14px_14px_14px_4px] border border-slate-100 bg-white px-3 py-2 text-[13px] text-brand-900"
                delay={4400}
              >
                Anytime after 1, please.
              </Reveal>
              <Reveal
                className="max-w-[78%] self-end rounded-[14px_14px_4px_14px] bg-slate-900 px-3 py-2 text-[13px] text-white"
                delay={5400}
              >
                Hi Maria, it&apos;s Sana at the front desk. We can take you at
                2:30 today. Want it?
                <div className="mt-1 text-[11px] font-medium text-white/75">
                  Your staff, taking over
                </div>
              </Reveal>
            </div>
            <Reveal
              className="flex items-center gap-2.5 border-t border-slate-100 bg-white px-4 py-3"
              delay={6300}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Check className="h-3.5 w-3.5" />
              </span>
              <div className="text-xs text-slate-600">
                <strong className="text-brand-900">Front desk paged.</strong>
              </div>
            </Reveal>
          </div>
          <Reveal
            className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400"
            delay={6900}
          >
            Example conversation
          </Reveal>
        </Reveal>
      </section>

      {/* The slogan statement */}
      <section className="py-24">
        <div className="mx-auto max-w-[860px] px-8">
          <Reveal>
            <h2 className="max-w-[16em] font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[42px]">
              &ldquo;A catch line for patients that slip through the
              cracks&rdquo;
            </h2>
          </Reveal>
        </div>
      </section>

      {/* How it works: one unanswered call, annotated */}
      <section
        id="how-it-works"
        className="scroll-mt-20 border-t border-slate-200 py-24"
      >
        <div className="mx-auto grid max-w-[1080px] grid-cols-1 gap-14 px-8 md:grid-cols-[0.8fr_1.2fr]">
          <div>
            <Reveal>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                How it works
              </p>
            </Reveal>
            <Reveal className="mt-5" delay={80}>
              <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[40px]">
                What happens to a call nobody could answer
              </h2>
            </Reveal>
            <Reveal className="mt-5" delay={160}>
              <p className="text-[16px] leading-relaxed text-slate-600">
                {BRAND.name} sits behind your existing line. It only sees the
                calls your team could not pick up, and everything automated
                happens by text. Your staff stay in charge of the schedule.
              </p>
            </Reveal>
          </div>
          <div className="border-t border-slate-200">
            {CALL_PATH.map((row, i) => (
              <Reveal key={row.label} delay={Math.min(i * 80, 240)}>
                <div className="grid gap-2 border-b border-slate-200 py-7 sm:grid-cols-[8.5rem_1fr] sm:gap-6">
                  <p className="pt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-brand-600">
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
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* The part your team sees */}
      <section className="border-y border-slate-200 bg-slate-50 py-24">
        <div className="mx-auto grid max-w-[1080px] items-center gap-14 px-8 md:grid-cols-[0.9fr_1.1fr]">
          <div>
            <Reveal>
              <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[40px]">
                The part your team sees
              </h2>
            </Reveal>
            <Reveal className="mt-5" delay={120}>
              <p className="text-lg leading-relaxed text-slate-600">
                Every recovered call lands in a shared inbox with the story
                already written: who called, why, how urgent, and whether they
                want to book.
              </p>
            </Reveal>
            <Reveal className="mt-4" delay={200}>
              <p className="text-[15px] leading-relaxed text-slate-500">
                Emergencies page the desk by text the moment they are flagged.
              </p>
            </Reveal>
          </div>
          <Reveal delay={180}>
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                <span className="text-sm font-semibold text-brand-900">
                  Inbox
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  <span className="text-red-600">1</span> needs attention ·{" "}
                  <span className="text-brand-600">2</span> active
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                <div className="px-5 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-brand-900">
                      Maria Alvarez
                    </span>
                    <span className="text-[11px] text-slate-400">2m ago</span>
                  </div>
                  <p className="mt-1 truncate text-[13px] text-slate-600">
                    Cracked molar at lunch, in pain, wants today after 1
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                      Emergency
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
                    <span className="text-[11px] text-slate-400">1h ago</span>
                  </div>
                  <p className="mt-1 truncate text-[13px] text-slate-600">
                    Wants to move Thursday&apos;s cleaning to next week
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
              <div className="border-t border-slate-100 bg-slate-50 px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-slate-400">
                Example data · This is the live dashboard your clinic signs into
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Privacy and safeguards: a spec sheet, not a badge wall */}
      <section id="security" className="scroll-mt-20 py-24">
        <div className="mx-auto grid max-w-[1080px] grid-cols-1 gap-14 px-8 md:grid-cols-[0.8fr_1.2fr]">
          <div>
            <Reveal>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                Privacy and safeguards
              </p>
            </Reveal>
            <Reveal className="mt-5" delay={80}>
              <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[40px]">
                Built for patient information from the start
              </h2>
            </Reveal>
            <Reveal className="mt-5" delay={160}>
              <p className="text-[16px] leading-relaxed text-slate-600">
                Here is exactly how patient data is handled. The full terms are
                in our{" "}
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
                , which every clinic can review before the pilot starts.
              </p>
            </Reveal>
          </div>
          <Reveal delay={120}>
            <dl className="border-t border-slate-200">
              {SAFEGUARDS.map((row) => (
                <div
                  key={row.label}
                  className="grid gap-1.5 border-b border-slate-200 py-5 sm:grid-cols-[8.5rem_1fr] sm:gap-6"
                >
                  <dt className="pt-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500">
                    {row.label}
                  </dt>
                  <dd className="text-[15px] leading-relaxed text-slate-700">
                    {row.body}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      {/* The deal: dark pricing band */}
      <section id="pricing" className="scroll-mt-20 bg-brand-900 py-24">
        <div className="mx-auto max-w-[1080px] px-8">
          <Reveal>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
              See it on your own line first
            </p>
          </Reveal>
          <Reveal className="mt-6" delay={100}>
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
              <span className="font-display text-[80px] leading-none text-white sm:text-[104px]">
                $150
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400">
                CAD per month · After the free 14-day pilot
              </span>
            </div>
          </Reveal>
          <Reveal className="mt-6" delay={180}>
            <p className="max-w-[44em] text-[16px] leading-relaxed text-slate-300">
              We start with a 14-day pilot on your real phone number. If it
              recovers patients, you continue.{" "}
              <strong className="font-semibold text-white">
                If it doesn&apos;t, we take it off your line and you owe
                nothing.
              </strong>{" "}
              No contract, cancel anytime.
            </p>
          </Reveal>
          <Reveal className="mt-4" delay={240}>
            <p className="max-w-[44em] text-[16px] leading-relaxed text-slate-300">
              The price covers everything: your dedicated Catchline number (you
              keep your current one), the instant text-back and intake, front
              desk paging with the shared inbox and missed-call log, and setup
              done with you, including the call forwarding on your existing
              line.
            </p>
          </Reveal>
          <Reveal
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
              href={`mailto:${BRAND.supportEmail}`}
              className="text-[15px] font-medium text-slate-300 underline-offset-4 transition-colors duration-150 hover:text-white hover:underline"
            >
              Questions first? Email us
            </a>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section id="questions" className="scroll-mt-20 py-24">
        <div className="mx-auto max-w-[860px] px-8">
          <Reveal>
            <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[40px]">
              Questions
            </h2>
          </Reveal>
          <div className="mt-10">
            {FAQ.map((item, i) => (
              <Reveal key={item.q} delay={Math.min(i * 60, 240)}>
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

      {/* Closing: talk to a person */}
      <section className="border-t border-slate-200 bg-slate-50 py-20">
        <div className="mx-auto flex max-w-[1080px] flex-col items-start justify-between gap-8 px-8 md:flex-row md:items-center">
          <div className="max-w-[34em]">
            <Reveal>
              <h2 className="font-display text-[28px] leading-[1.15] tracking-[-0.01em] text-brand-900 sm:text-[34px]">
                Talk to the people who set it up
              </h2>
            </Reveal>
            <Reveal className="mt-4" delay={100}>
              <p className="text-[16px] leading-relaxed text-slate-600">
                We configure your number, test it on your real line with you,
                and stay on call through the pilot. Email us with any question,
                including the awkward ones about privacy and your phone carrier.
              </p>
            </Reveal>
          </div>
          <Reveal delay={160}>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="rounded-md bg-brand-600 px-6 py-3 font-semibold text-white transition-colors duration-150 hover:bg-brand-700"
              >
                Start a pilot
              </Link>
              <a
                href={`mailto:${BRAND.supportEmail}`}
                className="rounded-md border border-slate-300 bg-white px-6 py-3 font-semibold text-brand-900 transition-colors duration-150 hover:border-slate-400"
              >
                Email us
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-14">
        <div className="mx-auto grid max-w-[1080px] gap-10 px-8 text-[14px] sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <LogoMark className="h-7 w-auto" />
              <span className="text-base font-bold tracking-tight text-brand-900">
                {BRAND.name}
              </span>
            </div>
            <p className="mt-4 max-w-[22em] leading-relaxed text-slate-500">
              The text message assistant for dental clinics. {BRAND.tagline}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-slate-400">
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
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-slate-400">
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
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-slate-400">
              Contact
            </p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <a
                  href={`mailto:${BRAND.supportEmail}`}
                  className="text-slate-600 transition-colors duration-150 hover:text-slate-900"
                >
                  Email the team
                </a>
              </li>
              <li>
                <Link
                  href="/login"
                  className="text-slate-600 transition-colors duration-150 hover:text-slate-900"
                >
                  Clinic sign in
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-12 max-w-[1080px] px-8">
          <div className="border-t border-slate-200 pt-6 text-[13px] text-slate-400">
            © {new Date().getFullYear()} {BRAND.name}. Database hosted in
            Canada.
          </div>
        </div>
      </footer>
    </main>
  );
}
