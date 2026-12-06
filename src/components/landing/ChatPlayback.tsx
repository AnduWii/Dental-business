"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { onSceneProgress } from "./Scenes";

// The hero demo, drawn as a live console: the conversation plays each time it
// scrolls into view (typing dots, then each text with its timestamp and
// delivery state), and the lead fields the front desk receives fill in as the
// caller answers. Every bubble keeps its space from the start, so nothing
// below it jumps.
//
// Fallbacks (docs/15): without JavaScript the hidden state never applies (it
// is keyed on html.js), and under prefers-reduced-motion the finished
// conversation is shown at once with no typing and no transitions.

export type LeadField = "name" | "reason" | "urgency" | "booking";

export type ChatMessage = {
  from: "clinic" | "patient" | "staff";
  text: string;
  /** Short caption under the bubble, e.g. "Instant text-back". Empty for none. */
  meta: string;
  /** Lead fields this message fills in once it lands. */
  fields?: Partial<Record<LeadField, string>>;
};

const BUBBLE: Record<ChatMessage["from"], string> = {
  clinic: "rounded-[14px_14px_4px_14px] bg-brand-600 text-white",
  patient:
    "rounded-[14px_14px_14px_4px] border border-white/10 bg-white/[0.06] text-slate-100",
  staff: "rounded-[14px_14px_4px_14px] bg-white text-brand-900",
};

function TypingDots({ align }: { align: "start" | "end" }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute top-0 flex items-center gap-1 rounded-[14px] border border-white/10 bg-white/[0.06] px-3 py-2.5 ${
        align === "end" ? "right-0" : "left-0"
      }`}
    >
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-300" />
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-300 [animation-delay:160ms]" />
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-300 [animation-delay:320ms]" />
    </span>
  );
}

export function ChatPlayback({
  caller,
  phone,
  missedAt,
  messages,
  pagedLine,
}: {
  caller: string;
  phone: string;
  missedAt: string;
  messages: ChatMessage[];
  pagedLine: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const [shown, setShown] = useState(-1);
  const [typing, setTyping] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  // False until playback starts: the server render, no-JS and reduced motion
  // all show the finished lead fields.
  const [started, setStarted] = useState(false);
  // True when the page's scroll timeline drives the conversation.
  const [scrubbed, setScrubbed] = useState(false);
  const count = messages.length;
  const fromList = messages.map((m) => m.from).join(",");

  const play = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setStarted(true);
    setShown(-1);
    setTyping(null);
    setDone(false);
    const froms = fromList.split(",");
    // The first text-back lands almost at once: on phones a fast scroller
    // used to see an empty navy card for 1 to 2 seconds (audit 2026-12-06).
    let t = 100;
    froms.forEach((from, i) => {
      timers.current.push(window.setTimeout(() => setTyping(i), t));
      // Patients "type" a little longer than the instant automated text.
      t += i === 0 ? 350 : from === "patient" ? 1400 : 1000;
      timers.current.push(
        window.setTimeout(() => {
          setTyping(null);
          setShown(i);
        }, t),
      );
      t += 500;
    });
    timers.current.push(window.setTimeout(() => setDone(true), t + 150));
  }, [fromList]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Scene mode: each bit of scroll plays the next part of the conversation,
    // and scrolling back up takes it back.
    // The conversation finishes at PLAY_END of the scene's dwell; the rest is
    // a hold so the last message can be read before the next scene comes in
    // (Sir, 2026-12-01: the last text barely showed before the transition).
    const PLAY_END = 0.75;
    const off = onSceneProgress(el, (raw) => {
      const progress = Math.min(1, raw / PLAY_END);
      const steps = progress * count;
      const whole = Math.floor(steps);
      setStarted(true);
      setShown(Math.min(count - 1, whole - 1));
      setTyping(whole < count && steps - whole > 0.35 ? whole : null);
      setDone(progress >= 1);
    });
    if (off) {
      setScrubbed(true);
      return off;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(count - 1);
      setDone(true);
      return;
    }
    // Replays every time the console scrolls back into view, either
    // direction. It resets only once fully off screen (200px margin).
    let armed = true;
    const show = new IntersectionObserver(
      (entries) => {
        if (armed && entries.some((e) => e.isIntersecting)) {
          armed = false;
          play();
        }
      },
      { threshold: 0.35 },
    );
    const hide = new IntersectionObserver(
      (entries) => {
        if (!armed && entries.every((e) => !e.isIntersecting)) {
          armed = true;
          timers.current.forEach(window.clearTimeout);
          timers.current = [];
          setShown(-1);
          setTyping(null);
          setDone(false);
        }
      },
      { threshold: 0, rootMargin: "200px 0px" },
    );
    show.observe(el);
    hide.observe(el);
    return () => {
      show.disconnect();
      hide.disconnect();
      timers.current.forEach(window.clearTimeout);
    };
  }, [count, play]);

  const fields: Partial<Record<LeadField, string>> = {};
  messages.forEach((m, i) => {
    if (!started || i <= shown) Object.assign(fields, m.fields);
  });
  const urgent = Boolean(fields.urgency);

  return (
    <div
      ref={ref}
      className="overflow-hidden rounded-lg border border-brand-800 bg-brand-900 text-slate-100 shadow-sm"
    >
      {/* Line header */}
      <div className="text-[12px] font-medium flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-slate-500">
        <span>Catchline: text assistant</span>
        <span>Missed call {missedAt}</span>
      </div>
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-white">
          {caller
            .split(" ")
            .map((p) => p[0])
            .join("")}
        </span>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-white">{caller}</div>
          <div className="text-[12px] text-slate-400">{phone}</div>
        </div>
        <span
          className={`ml-auto inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-semibold transition-colors duration-300 ${
            urgent ? "bg-red-100 text-red-800" : "bg-signal-100 text-signal-800"
          }`}
        >
          {urgent ? "Urgent" : "Missed call"}
        </span>
      </div>

      {/* Thread */}
      <div className="relative flex flex-col gap-3 bg-[#13283d] p-4">
        {scrubbed && shown < 0 && typing === null && (
          <p className="text-[12px] font-medium absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-slate-500">
            Scroll to play the conversation
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`relative max-w-[82%] ${m.from === "patient" ? "self-start" : "self-end"}`}
          >
            {typing === i && (
              <TypingDots align={m.from === "patient" ? "start" : "end"} />
            )}
            <div data-chat className={i <= shown ? "is-shown" : ""}>
              <div
                className={`px-3 py-2 text-[13px] leading-snug ${BUBBLE[m.from]}`}
              >
                {m.text}
              </div>
              {m.meta && (
                <div
                  className={`mt-1 text-[12px] font-medium text-slate-400 ${
                    m.from === "patient" ? "text-left" : "text-right"
                  }`}
                >
                  {m.meta}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Page + replay */}
      <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-2.5">
        <div
          data-chat
          className={`flex items-center gap-2 ${done ? "is-shown" : ""}`}
        >
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3 w-3"
              aria-hidden="true"
            >
              <path d="M3.5 8.5l3 3 6-7" />
            </svg>
          </span>
          <span className="text-xs text-slate-200">{pagedLine}</span>
        </div>
        <button
          type="button"
          onClick={play}
          className={`text-[12px] font-medium text-brand-300 transition-colors duration-150 hover:text-white motion-reduce:hidden ${
            done && !scrubbed ? "" : "pointer-events-none invisible"
          }`}
        >
          Replay
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {done ? "Example conversation finished. Front desk paged." : ""}
      </p>
    </div>
  );
}
