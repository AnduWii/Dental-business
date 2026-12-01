import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { Scene } from "@/components/landing/Scenes";
import { BRAND } from "@/lib/constants";
import { Photo } from "@/components/landing/Photo";
import { LANDING_IMAGES } from "@/lib/landing-images";

// Landing v2 (2026-12-01, Sir): more about the product, why it is different
// from AI voice receptionists, and why a clinic should pick it. Rendered as
// scenes inside the landing page's <SceneStage>, so it gets the same scroll
// motion as the rest of the page (and the stacked fallback on phones).
//
// Honesty rules for this file: every line about Catchline must be true of the
// code on main today. No statistics, no customer logos, no testimonials (we
// have none yet). Competitor lines describe a category, never a named
// product, and are hedged because features vary by vendor. Never position
// Catchline as an AI receptionist: it is a text message assistant.

// What the product does, as annotated rows (docs/15: no icon grids).
const CAPABILITIES: Array<{ label: string; title: string; body: string }> = [
  {
    label: "Text-back",
    title: "A text from your clinic within seconds",
    body: "Every forwarded call that can receive a text gets one, in your clinic's own words, from your dedicated number.",
  },
  {
    label: "Intake",
    title: "The details your desk would have asked for",
    body: "Name, reason for the call, how urgent it is, and whether they want to come in, collected by text and filled in for you.",
  },
  {
    label: "Paging",
    title: "Your front desk hears about it right away",
    body: "A short summary goes by text to the phone you choose, and the full thread lands in the dashboard.",
  },
  {
    label: "Urgent calls",
    title: "Pain and emergencies go to the top",
    body: "Messages that sound urgent are flagged for your desk. Anything that sounds like an emergency is told to call 911.",
  },
  {
    label: "Shared inbox",
    title: "One place for every caught call",
    body: "Your team sees each conversation as it happens and can reply from the inbox. The patient stays on the same thread.",
  },
  {
    label: "Missed-call log",
    title: "No caller disappears",
    body: "Every forwarded call is logged with the number and time, including landline callers who cannot get a text.",
  },
  {
    label: "Handoff",
    title: "A person whenever the patient wants one",
    body: "If a patient asks for a person, the automated replies stop and your desk is paged to take over.",
  },
  {
    label: "Opt-outs",
    title: "STOP means stop",
    body: "STOP and START replies are handled automatically, so a patient who opts out is not texted again.",
  },
];

// Category comparison. Left column: what AI voice receptionists commonly do.
// Right column: what Catchline does. Rows, not cards.
const CONTRAST: Array<{ topic: string; them: string; us: string }> = [
  {
    topic: "On the phone",
    them: "A voice bot picks up and talks to your patient.",
    us: "Your patient hears a short greeting from your clinic. No AI speaks on the call.",
  },
  {
    topic: "Which calls",
    them: "Often answers every call, including the ones your team could have taken.",
    us: "Only the calls your team could not pick up. Everything else rings exactly as it does today.",
  },
  {
    topic: "When it is unsure",
    them: "Callers can end up repeating themselves to a bot that does not understand.",
    us: "A text conversation the patient can answer in their own time, and a person the moment they ask for one.",
  },
  {
    topic: "The schedule",
    them: "Many book appointments on their own, inside rules someone has to set up and maintain.",
    us: "Your staff book every appointment, in your own system, with the details already in hand.",
  },
  {
    topic: "Setup",
    them: "Scripts, call flows and integrations to configure and tune.",
    us: "Your carrier forwards unanswered calls to your Catchline number. Nothing changes in your phone system or software.",
  },
];

// Checkmark version of the comparison (Sir, 2026-12-01: "make it easy for
// people to tell it's not the same"). "varies" is used wherever the category
// is mixed, so we never claim every AI receptionist lacks something.
type Mark = "yes" | "no" | "varies";
const CHECKS: Array<{ label: string; them: Mark; us: Mark }> = [
  { label: "No AI voice on your phone line", them: "no", us: "yes" },
  { label: "Only steps in on calls your team could not take", them: "no", us: "yes" },
  { label: "Patients reply by text, in their own time", them: "varies", us: "yes" },
  { label: "A person takes over as soon as the patient asks", them: "varies", us: "yes" },
  { label: "Your staff book every appointment", them: "no", us: "yes" },
  { label: "Keeps your number and your phone system", them: "varies", us: "yes" },
  { label: "No scripts or call flows to build and maintain", them: "no", us: "yes" },
];

function MarkIcon({ mark }: { mark: Mark }) {
  if (mark === "yes") {
    return (
      <span className="inline-flex items-center gap-2 text-emerald-300">
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
          <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="sr-only">Yes</span>
      </span>
    );
  }
  if (mark === "no") {
    return (
      <span className="inline-flex items-center gap-2 text-slate-500">
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
          <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="sr-only">No</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-[12px] font-medium text-amber-300">
      <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
        <path d="M5.5 10h9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      Varies
    </span>
  );
}

function CheckTable() {
  return (
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="border-b border-white/15 text-[12px] font-medium">
          <th scope="col" className="py-4 pr-4 font-medium text-slate-400">
            <span className="sr-only">Feature</span>
          </th>
          <th scope="col" className="w-[6.5rem] py-4 pr-3 font-medium text-slate-400 sm:w-[13rem] sm:pr-4 lg:w-[18rem]">
            Typical AI voice receptionist
          </th>
          <th scope="col" className="w-[5rem] py-4 font-medium text-white sm:w-[10rem] lg:w-[14rem]">
            {BRAND.name}
          </th>
        </tr>
      </thead>
      <tbody>
        {CHECKS.map((row) => (
          <tr key={row.label} className="border-b border-white/15">
            <th scope="row" className="py-4 pr-4 text-[15px] font-normal leading-snug text-white md:text-[16px]">
              {row.label}
            </th>
            <td className="py-4 pr-4">
              <MarkIcon mark={row.them} />
            </td>
            <td className="py-4">
              <MarkIcon mark={row.us} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const MORE_PATIENTS: Array<{ title: string; body: string }> = [
  {
    title: "Reach callers before they move on",
    body: "A caller who hits voicemail may try the next clinic on the list. A text from you, within seconds, keeps the conversation with your clinic.",
  },
  {
    title: "Lunch hour and after hours are covered",
    body: "The 12:40 caller and the 9 PM caller both get an answer, and your desk starts the next hour knowing who called and why.",
  },
  {
    title: "The urgent ones do not wait in a queue",
    body: "A cracked tooth at lunch is flagged and paged, so your team can decide to fit them in while they still can.",
  },
  {
    title: "Landline callers still get a call back",
    body: "The number lands in your missed-call log, so nobody who called is lost because they could not get a text.",
  },
];

const EASIER_DAYS: Array<{ title: string; body: string }> = [
  {
    title: "No more callback guessing",
    body: "Instead of a number and a hunch, your team calls back already knowing the name, the reason and how urgent it is.",
  },
  {
    title: "Nothing new to learn or install",
    body: "Keep your number, your phone system and your practice software. The only new thing is a dashboard your desk can glance at.",
  },
  {
    title: "We do the setup with you",
    body: "We set up your number, write the text-back message with you, turn on forwarding, and test it on your real line together.",
  },
  {
    title: "One flat price, and a way out",
    body: "$150 a month after the free 14-day pilot. If it does not catch calls for you, we take it off your line and you owe nothing.",
  },
];

function Eyebrow({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`text-[12px] font-medium ${dark ? "text-slate-400" : "text-slate-500"}`}>
      {children}
    </p>
  );
}

function RowList({ rows }: { rows: Array<{ title: string; body: string }> }) {
  return (
    <div className="border-t border-slate-200">
      {rows.map((row, i) => (
        <Reveal
          key={row.title}
          variant="tilt-up"
          delay={Math.min(i * 80, 240)}
          className="draw-row border-b border-slate-200 py-6"
        >
          <h4 className="text-[17px] font-semibold text-brand-900">{row.title}</h4>
          <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{row.body}</p>
        </Reveal>
      ))}
    </div>
  );
}

export function WhyCatchlineScenes() {
  return (
    <>
      {/* What the product does */}
      <Scene effect="slide-left" className="bg-white">
        <section id="product" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-[1080px] px-8 xl:max-w-[1240px]">
            <div className="grid gap-8 md:grid-cols-[1fr_1fr] md:items-end">
              <div>
                <Reveal>
                  <Eyebrow>The product</Eyebrow>
                </Reveal>
                <Reveal variant="swing-right" className="mt-5" delay={80}>
                  <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[44px]">
                    Everything that happens after the phone rings out
                  </h2>
                </Reveal>
              </div>
              <Reveal variant="swing-right" delay={140}>
                <p className="text-[17px] leading-relaxed text-slate-600">
                  {BRAND.name} is a text message assistant for dental clinics. It picks up where your
                  phone left off: it texts the caller back, finds out what they need, and puts it in
                  front of your team, ready to act on.
                </p>
              </Reveal>
            </div>
            <Reveal variant="tilt-up" className="mt-12" delay={120}>
              <div className="grid items-center gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-14">
                <Photo image={LANDING_IMAGES.textAtHome} aspect="aspect-[4/5]" />
                <div>
                  <p className="max-w-[22em] font-display text-[26px] leading-snug text-brand-900 sm:text-[32px]">
                    The caller gets a text from your clinic, and answers when it suits them
                  </p>
                  <p className="mt-6 max-w-[34em] text-[17px] leading-relaxed text-slate-600">
                    Most people who hang up on a ringing line have not given up on you yet. They are
                    in the car, at work, or about to try the next number. A text reaches them wherever
                    they are, and replying takes a few seconds.
                  </p>
                  <p className="mt-4 max-w-[34em] text-[17px] leading-relaxed text-slate-600">
                    The text comes from your dedicated {BRAND.name} number and opens in your clinic&apos;s
                    own words. The assistant then asks the few questions your desk would ask, one at a
                    time: who they are, what they need, how urgent it is, and whether they want to come
                    in. It never gives clinical advice or quotes prices, and your staff stay in charge of
                    the schedule.
                  </p>
                  <p className="mt-4 max-w-[34em] text-[17px] leading-relaxed text-slate-600">
                    The moment the answers are in, your front desk gets a short summary by text, and the
                    full conversation waits in the shared inbox for whoever picks it up.
                  </p>
                </div>
              </div>
            </Reveal>
            <div className="mt-14 grid gap-x-12 border-t border-slate-200 md:grid-cols-2">
              {CAPABILITIES.map((row, i) => (
                <Reveal
                  key={row.label}
                  variant="tilt-up"
                  delay={Math.min((i % 4) * 80, 240)}
                  className="draw-row grid gap-2 border-b border-slate-200 py-7 sm:grid-cols-[7.5rem_1fr] sm:gap-6"
                >
                  <p className="pt-1 font-mono text-[12px] text-brand-600">{row.label}</p>
                  <div>
                    <h3 className="text-[17px] font-semibold text-brand-900">{row.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{row.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </Scene>

      {/* Not an AI receptionist: the second ink band (docs/15 allows two) */}
      <Scene effect="zoom-out" className="bg-brand-900">
        <section id="different" className="scroll-mt-20 bg-brand-900 py-24">
          <div className="mx-auto max-w-[1080px] px-8 xl:max-w-[1240px]">
            <div className="grid gap-8 md:grid-cols-[1.1fr_0.9fr] md:items-end">
              <div>
              <Reveal>
                <Eyebrow dark>Why it is different</Eyebrow>
              </Reveal>
              <Reveal variant="zoom-far" className="mt-5" delay={80}>
                <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-white sm:text-[44px]">
                  A text message assistant, not another AI receptionist
                </h2>
              </Reveal>
              </div>
              <Reveal variant="tilt-up" delay={140}>
                <p className="text-[17px] leading-relaxed text-slate-300">
                  An AI receptionist puts a voice bot on your phone line. {BRAND.name} leaves the phone to your team. It only steps in once a call
                  has gone unanswered, and it does its work by text, where a patient can reply when
                  it suits them.
                </p>
              </Reveal>
            </div>

            <Reveal variant="tilt-up" className="mt-12" delay={180}>
              <CheckTable />
            </Reveal>

            <div className="mt-16">
              <p className="mb-2 text-[12px] font-medium text-slate-400">In more detail</p>
              <div className="hidden grid-cols-[10rem_1fr_1fr] gap-8 border-b border-white/15 pb-4 text-[12px] font-medium md:grid">
                <span />
                <span className="text-slate-400">A typical AI voice receptionist</span>
                <span className="text-white">{BRAND.name}</span>
              </div>
              {CONTRAST.map((row, i) => (
                <Reveal
                  key={row.topic}
                  variant="tilt-up"
                  delay={Math.min(i * 80, 240)}
                  className="grid gap-3 border-b border-white/15 py-6 md:grid-cols-[10rem_1fr_1fr] md:gap-8"
                >
                  <p className="pt-0.5 font-mono text-[12px] text-brand-300">{row.topic}</p>
                  <p className="text-[15px] leading-relaxed text-slate-400">
                    <span className="mb-1 block text-[12px] font-medium text-slate-500 md:hidden">
                      A typical AI voice receptionist
                    </span>
                    {row.them}
                  </p>
                  <p className="text-[15px] leading-relaxed text-white">
                    <span className="mb-1 block text-[12px] font-medium text-slate-400 md:hidden">
                      {BRAND.name}
                    </span>
                    {row.us}
                  </p>
                </Reveal>
              ))}
              <p className="mt-6 text-[13px] text-slate-500">
                Describes the category in general, not any one product. Features vary by vendor, which is what &ldquo;Varies&rdquo; means above.
              </p>
            </div>
          </div>
        </section>
      </Scene>

      {/* Why choose us: more patients, easier days */}
      <Scene effect="from-top" className="bg-white">
        <section id="why" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-[1080px] px-8 xl:max-w-[1240px]">
            <div className="grid items-center gap-10 md:grid-cols-[1.1fr_0.9fr]">
              <div className="max-w-[44em]">
                <Reveal>
                  <Eyebrow>Why clinics choose {BRAND.name}</Eyebrow>
                </Reveal>
                <Reveal variant="swing-left" className="mt-5" delay={80}>
                  <h2 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[44px]">
                    More patients from the calls you already get, and calmer days at the desk
                  </h2>
                </Reveal>
              </div>
              <Reveal variant="swing-right" delay={140}>
                <Photo image={LANDING_IMAGES.busyDesk} aspect="aspect-[16/10]" />
              </Reveal>
            </div>
            <div className="mt-14 grid gap-12 md:grid-cols-2">
              <div>
                <Reveal>
                  <h3 className="font-display text-[22px] leading-snug text-brand-900">
                    More patients in the chair
                  </h3>
                </Reveal>
                <div className="mt-5">
                  <RowList rows={MORE_PATIENTS} />
                </div>
              </div>
              <div>
                <Reveal>
                  <h3 className="font-display text-[22px] leading-snug text-brand-900">
                    Less work for your front desk
                  </h3>
                </Reveal>
                <div className="mt-5">
                  <RowList rows={EASIER_DAYS} />
                </div>
              </div>
            </div>
            <Reveal variant="tilt-up" className="mt-14">
              <div className="flex flex-col items-start justify-between gap-6 rounded-md border border-slate-200 bg-slate-50 p-8 md:flex-row md:items-center">
                <p className="max-w-[36em] text-[16px] leading-relaxed text-slate-600">
                  We will not quote you made-up numbers. On day 14 of the pilot we go through every
                  call {BRAND.name} caught on your line, and you decide from your own results.
                </p>
                <Link
                  href="/signup"
                  className="shrink-0 rounded-md bg-brand-600 px-6 py-3 font-semibold text-white transition-colors duration-150 hover:bg-brand-700"
                >
                  Start your 14-day pilot
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </Scene>
    </>
  );
}
