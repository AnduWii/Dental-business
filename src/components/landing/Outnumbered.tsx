import { Reveal } from "@/components/Reveal";
import { Scene } from "@/components/landing/Scenes";
import { BRAND } from "@/lib/constants";

// Two sections added 2026-12-02 at Sir's request, following the structure of
// a reference site: a centred problem statement over a stack of waiting
// callers, and a grid of what is live today. Copy is our own. Honesty rules:
// the waiting calls are example data, and every "Live" item must be true of
// the code on main.

const WAITING: Array<{ when: string; who: string; what: string; done: boolean }> = [
  { when: "Missed call · 9:58", who: "(905) 555-0187", what: "Water heater leaking in the basement", done: true },
  { when: "Missed call · 10:04", who: "Priya Shah", what: "Wants a quote for a new AC before summer", done: true },
  { when: "Missed call · 10:12", who: "Dave Kowalski", what: "Furnace out, no heat, home all afternoon", done: true },
  { when: "Missed call · 10:20", who: "(289) 555-0113", what: "Can someone call me back about a maintenance plan?", done: false },
  { when: "Missed call · 10:31", who: "James Okonkwo", what: "Move Thursday's visit to next week", done: false },
];

function PhoneIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 3.5h-2a1 1 0 00-1 1.1c.5 6.2 5.7 11.4 11.9 11.9a1 1 0 001.1-1v-2l-3-1.3-1.5 1.5a8.5 8.5 0 01-4.2-4.2l1.5-1.5L8 4.5z" />
    </svg>
  );
}

export function OutnumberedScene() {
  return (
    <Scene effect="drop" className="bg-slate-50">
      <section className="py-24">
        <div className="mx-auto max-w-[1080px] px-8 text-center xl:max-w-[1240px]">
          <Reveal variant="drop">
            <h2 className="mx-auto max-w-[18em] font-display text-[34px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[52px]">
              You&apos;re not ignoring them. You&apos;re busy doing the work
            </h2>
          </Reveal>
          <Reveal variant="tilt-up" className="mt-6" delay={120}>
            <p className="mx-auto max-w-[34em] text-[17px] leading-relaxed text-slate-600">
              On a roof, with a client, in the middle of a rush. The phone keeps ringing, and every
              caller who hears it ring out has the same choice: wait, or call someone else.
            </p>
          </Reveal>
          <Reveal className="mt-8" delay={180}>
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[13px] font-medium text-brand-900">
              <span className="h-2 w-2 rounded-full bg-signal-500" aria-hidden="true" />
              {WAITING.length} calls this morning
            </span>
          </Reveal>
          <div className="mx-auto mt-6 max-w-[34rem] space-y-2.5 text-left">
            {WAITING.map((row, i) => (
              <Reveal key={row.when} variant="tilt-up" delay={Math.min(200 + i * 70, 480)}>
                <div className="flex items-center gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-600">
                    <PhoneIcon />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-brand-900">
                      {row.who} <span className="font-normal text-slate-400">· {row.when}</span>
                    </p>
                    <p className="truncate text-[13px] text-slate-500">{row.what}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      row.done ? "bg-brand-50 text-brand-700" : "bg-signal-100 text-signal-800"
                    }`}
                  >
                    {row.done ? "Texted back" : "Replying"}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal variant="tilt-up" className="mt-8" delay={300}>
            <p className="mx-auto max-w-[32em] text-[15px] leading-relaxed text-slate-500">
              With {BRAND.name}, each of these got a text from you within seconds, and your team got
              the name and reason without anyone stopping work. Example data.
            </p>
          </Reveal>
        </div>
      </section>
    </Scene>
  );
}

const LIVE: Array<{ title: string; body: string }> = [
  { title: "Instant text-back", body: "Every forwarded call that can take a text gets one within seconds, in your words." },
  { title: "Text intake", body: "Name, reason, urgency and whether they want to book, asked one question at a time." },
  { title: "Team paging", body: "A short summary by text to the phone you choose, the moment intake is done." },
  { title: "Urgent flags", body: "Urgent messages are flagged and paged right away. Emergencies are told to call 911." },
  { title: "Shared inbox", body: "Every conversation in one dashboard, updating live as callers reply." },
  { title: "Take over any thread", body: "Reply yourself at any time. A caller who asks for a person gets one." },
  { title: "Missed-call log", body: "Every forwarded call with number and time, including landline callers." },
  { title: "Opt-outs handled", body: "STOP and START are honoured automatically, so nobody is texted after opting out." },
];

export function LiveTodayScene() {
  return (
    <Scene effect="from-bottom" className="bg-slate-50">
      <section id="features" className="scroll-mt-20 py-24">
        <div className="mx-auto max-w-[1080px] px-8 xl:max-w-[1240px]">
          <div className="text-center">
            <Reveal variant="drop">
              <h2 className="mx-auto max-w-[20em] font-display text-[34px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[48px]">
                Live today, and growing with the businesses we set up
              </h2>
            </Reveal>
            <Reveal variant="tilt-up" className="mt-5" delay={120}>
              <p className="mx-auto max-w-[34em] text-[16px] leading-relaxed text-slate-600">
                Everything here works on our live phone number now. What we build next comes from
                what the businesses we set up ask for, not a feature wishlist.
              </p>
            </Reveal>
          </div>
          <Reveal variant="tilt-up" className="mt-12" delay={160}>
            <div className="grid overflow-hidden rounded-lg border border-slate-200 bg-white sm:grid-cols-2 lg:grid-cols-4">
              {LIVE.map((f) => (
                <div key={f.title} className="border-b border-r border-slate-200 p-6 lg:[&:nth-child(4n)]:border-r-0 lg:[&:nth-last-child(-n+4)]:border-b-0">
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] text-emerald-700">
                    Live
                  </span>
                  <h3 className="mt-3 text-[16px] font-semibold text-brand-900">{f.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-slate-500">{f.body}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>
    </Scene>
  );
}
