import { Reveal } from "@/components/Reveal";
import { Scene } from "@/components/landing/Scenes";
import { Photo } from "@/components/landing/Photo";
import { LANDING_IMAGES } from "@/lib/landing-images";

// Two sections added 2026-12-02 at Sir's request, following the structure of
// a reference site: a centred problem statement over a stack of waiting
// callers, and a grid of what is live today. Copy is our own. Honesty rules:
// the waiting calls are example data, and every "Live" item must be true of
// the code on main.

const WAITING: Array<{ when: string; who: string; what: string; done: boolean }> = [
  { when: "missed call at 9:58", who: "(905) 555-0187", what: "Water heater leaking in the basement", done: true },
  { when: "missed call at 10:04", who: "Priya Shah", what: "Wants a quote for a new AC before summer", done: true },
  { when: "missed call at 10:12", who: "Dave Kowalski", what: "Furnace out, no heat, home all afternoon", done: true },
  { when: "missed call at 10:20", who: "(289) 555-0113", what: "Can someone call me back about a maintenance plan?", done: false },
  { when: "missed call at 10:31", who: "James Okonkwo", what: "Move Thursday's visit to next week", done: false },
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
    <Scene label="The missed calls" effect="drop" className="bg-slate-50">
      <section className="py-24">
        <div className="mx-auto max-w-[1080px] px-8 text-center xl:max-w-[1240px]">
          <Reveal>
            <h2 className="mx-auto max-w-[18em] font-display text-[34px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[52px]">
              The phone rings while you&apos;re doing the work
            </h2>
          </Reveal>
          <Reveal className="mt-6">
            <p className="mx-auto max-w-[34em] text-[17px] leading-relaxed text-slate-600">
              When nobody picks up, each caller decides whether to wait or call someone else.
            </p>
          </Reveal>
          {/* The empty front desk, moved here from the removed "Try this tomorrow" section. */}
          <Reveal className="mx-auto mt-10 max-w-[34rem] lg:max-w-[44rem]">
            <Photo image={LANDING_IMAGES.emptyDesk} aspect="aspect-[16/9]" />
          </Reveal>
          <Reveal className="mt-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[13px] font-medium text-brand-900">
              <span className="h-2 w-2 rounded-full bg-signal-500" aria-hidden="true" />
              {WAITING.length} calls this morning
            </span>
          </Reveal>
          {/* The calls land one by one, like phone notifications. */}
          <Reveal className="mx-auto mt-6 max-w-[34rem] space-y-2.5 lg:max-w-[44rem] text-left">
            {WAITING.map((row, i) => (
                <div
                  key={row.when}
                  data-notify
                  style={{ "--i": i } as React.CSSProperties}
                  className="flex items-center gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3 lg:px-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-600">
                    <PhoneIcon />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-brand-900 lg:text-[17px]">
                      {row.who}<span className="font-normal text-slate-400">, {row.when}</span>
                    </p>
                    <p className="truncate text-[13px] text-slate-500 lg:text-[15px]">{row.what}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold lg:px-3 lg:py-1 lg:text-[13px] ${
                      row.done ? "bg-brand-50 text-brand-700" : "bg-signal-100 text-signal-800"
                    }`}
                  >
                    {row.done ? "Texted back" : "Replying"}
                  </span>
                </div>
            ))}
          </Reveal>
          <Reveal className="mt-8">
            <p className="mx-auto max-w-[32em] text-[15px] leading-relaxed text-slate-500">
              Each of these got a text within seconds, and your team got the name and reason without stopping work. Example data.
            </p>
          </Reveal>
        </div>
      </section>
    </Scene>
  );
}

// What runs on the live number today, as two split panels (words on one
// side, a picture of the product on the other), after withpower.com's step
// panels (owner reference, 2026-12-04). Not numbered: it is not a sequence.
const LIVE_PANELS: Array<{ title: string; points: string[]; tint: string; visual: "caller" | "team" }> = [
  {
    title: "What your caller gets",
    points: [
      "A text from your number within seconds, in your words",
      "Questions one at a time: their name, what they need, how urgent it is",
      "Emergencies told to call 911 right away",
      "Text STOP and they are never texted again",
    ],
    tint: "bg-brand-50",
    visual: "caller",
  },
  {
    title: "What your team gets",
    points: [
      "A short summary by text, on the phone you choose",
      "Every conversation in one dashboard, updating as replies come in",
      "Jump in and reply whenever you want",
      "A log of every forwarded call, landline callers included",
    ],
    tint: "bg-white",
    visual: "team",
  },
];

export function Tick() {
  return (
    <svg viewBox="0 0 20 20" className="mt-1 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Small static pictures of the product. Example data, no live state.
function CallerVisual() {
  return (
    <div className="mx-auto w-full max-w-[300px] rounded-[22px] border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-center text-[12px] text-slate-500">Northfield Heating</p>
      <div className="mt-3 space-y-2 text-[13px] leading-snug">
        <p data-bubble style={{ "--i": 0 } as React.CSSProperties} className="ml-auto max-w-[85%] rounded-[14px_14px_4px_14px] bg-brand-600 px-3 py-2 text-white">
          Hi, this is Northfield. Sorry we missed your call. How can we help?
        </p>
        <p data-bubble style={{ "--i": 1 } as React.CSSProperties} className="max-w-[85%] rounded-[14px_14px_14px_4px] bg-slate-100 px-3 py-2 text-brand-900">
          Furnace is out and the house is getting cold
        </p>
        <p data-bubble style={{ "--i": 2 } as React.CSSProperties} className="ml-auto max-w-[85%] rounded-[14px_14px_4px_14px] bg-brand-600 px-3 py-2 text-white">
          Sorry about that. Is someone home this afternoon?
        </p>
      </div>
    </div>
  );
}

function TeamVisual() {
  return (
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-[13px] font-semibold text-brand-900">Inbox</div>
      <div className="divide-y divide-slate-100 text-[13px]">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-brand-900">Dave Kowalski</span>
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">Urgent</span>
          </div>
          <p className="mt-0.5 text-slate-600">Furnace out, no heat, home all afternoon</p>
          <p className="mt-1.5 text-[12px] text-brand-700">Marco replied 2 min ago</p>
        </div>
        <div className="px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-brand-900">Priya Shah</span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Ready to book</span>
          </div>
          <p className="mt-0.5 text-slate-600">AC install before summer</p>
        </div>
      </div>
    </div>
  );
}

export function LiveTodayScene() {
  return (
    <Scene label="Live today" effect="from-bottom" className="bg-slate-50">
      <section id="features" className="scroll-mt-20 py-24">
        <div className="mx-auto max-w-[1080px] px-8 xl:max-w-[1240px]">
          <div className="text-center">
            <Reveal>
              <h2 className="mx-auto max-w-[20em] font-display text-[34px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[48px] lg:text-[60px]">
                All of this works today
              </h2>
            </Reveal>
            <Reveal className="mt-5">
              <p className="mx-auto max-w-[34em] text-[16px] leading-relaxed text-slate-600 lg:text-[19px]">
                Everything here runs on our live phone number now.
              </p>
            </Reveal>
          </div>
          <div className="mx-auto mt-12 max-w-[1040px] space-y-5">
            {LIVE_PANELS.map((panel, i) => (
              <Reveal key={panel.title}>
                <div className={`grid items-center gap-8 overflow-hidden rounded-xl border border-slate-200 p-6 sm:p-8 md:grid-cols-2 lg:p-10 ${panel.tint}`}>
                  <div className={i % 2 ? "md:order-2" : ""}>
                    <h3 className="font-display text-[26px] leading-tight text-brand-900 lg:text-[32px]">{panel.title}</h3>
                    <ul className="mt-5 space-y-3">
                      {panel.points.map((pt) => (
                        <li key={pt} className="flex gap-3 text-[16px] leading-relaxed text-slate-700 lg:text-[17px]">
                          <Tick />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className={i % 2 ? "md:order-1" : ""}>
                    {panel.visual === "caller" ? <CallerVisual /> : <TeamVisual />}
                  </div>
                </div>
              </Reveal>
            ))}
            <p className="pt-2 text-center text-[15px] text-slate-500">
              Example conversations. We build the next feature when a business we work with asks for it.
            </p>
          </div>
        </div>
      </section>
    </Scene>
  );
}
