import { Reveal } from "@/components/Reveal";
import { Scene } from "@/components/landing/Scenes";
import { BRAND } from "@/lib/constants";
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
          <Reveal variant="drop">
            <h2 className="mx-auto max-w-[18em] font-display text-[34px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[52px]">
              The phone rings while you&apos;re doing the work
            </h2>
          </Reveal>
          <Reveal variant="tilt-up" className="mt-6" delay={120}>
            <p className="mx-auto max-w-[34em] text-[17px] leading-relaxed text-slate-600">
              When nobody picks up, each caller decides whether to wait or call someone else.
            </p>
          </Reveal>
          {/* The empty front desk, moved here from the removed "Try this tomorrow" section. */}
          <Reveal variant="tilt-up" className="mx-auto mt-10 max-w-[34rem] lg:max-w-[44rem]" delay={150}>
            <Photo image={LANDING_IMAGES.emptyDesk} aspect="aspect-[16/9]" />
          </Reveal>
          <Reveal className="mt-8" delay={180}>
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[13px] font-medium text-brand-900">
              <span className="h-2 w-2 rounded-full bg-signal-500" aria-hidden="true" />
              {WAITING.length} calls this morning
            </span>
          </Reveal>
          <div className="mx-auto mt-6 max-w-[34rem] space-y-2.5 lg:max-w-[44rem] text-left">
            {WAITING.map((row, i) => (
              <Reveal key={row.when} variant="tilt-up" delay={Math.min(200 + i * 70, 480)}>
                <div className="flex items-center gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3 lg:px-5">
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
              </Reveal>
            ))}
          </div>
          <Reveal variant="tilt-up" className="mt-8" delay={300}>
            <p className="mx-auto max-w-[32em] text-[15px] leading-relaxed text-slate-500">
              Each of these got a text within seconds, and your team got the name and reason without stopping work. Example data.
            </p>
          </Reveal>
        </div>
      </section>
    </Scene>
  );
}

// What runs on the live number today, said the way you'd tell an owner, not
// as a grid of identical cards with "Live" badges (owner, 2026-12-04).
const LIVE_STORY: string[] = [
  "When a call rings out, the caller gets a text from your number within seconds, in your words. It asks what they need, one question at a time. A summary goes to the phone you choose, and anything urgent is flagged right away.",
  "Your team sees every conversation in one dashboard as replies come in, and anyone can jump in and answer. Every forwarded call is logged with the number and time, and people who text STOP are not texted again.",
];

export function LiveTodayScene() {
  return (
    <Scene label="Live today" effect="from-bottom" className="bg-slate-50">
      <section id="features" className="scroll-mt-20 py-24">
        <div className="mx-auto max-w-[1080px] px-8 xl:max-w-[1240px]">
          <div className="text-center">
            <Reveal variant="drop">
              <h2 className="mx-auto max-w-[20em] font-display text-[34px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[48px] lg:text-[60px]">
                All of this works today
              </h2>
            </Reveal>
            <Reveal variant="tilt-up" className="mt-5" delay={120}>
              <p className="mx-auto max-w-[34em] text-[16px] leading-relaxed text-slate-600 lg:text-[19px]">
                Everything here runs on our live phone number now.
              </p>
            </Reveal>
          </div>
          <div className="mx-auto mt-10 max-w-[36em] space-y-5">
            {LIVE_STORY.map((para, i) => (
              <Reveal key={i} variant="tilt-up" delay={160 + i * 80}>
                <p className="text-[17px] leading-relaxed text-slate-700 lg:text-[20px]">{para}</p>
              </Reveal>
            ))}
            <Reveal variant="tilt-up" delay={320}>
              <p className="text-[15px] leading-relaxed text-slate-500 lg:text-[17px]">
                We build the next thing when a business we work with asks for it.
              </p>
            </Reveal>
          </div>
        </div>
      </section>
    </Scene>
  );
}
