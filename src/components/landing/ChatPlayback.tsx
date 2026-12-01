"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// The hero demo conversation, played once when it scrolls into view: a typing
// indicator, then the bubble, one message at a time. Every bubble keeps its
// space from the start, so nothing below it jumps.
//
// Fallbacks (docs/15): without JavaScript the hidden state never applies (it
// is keyed on html.js), and under prefers-reduced-motion the whole
// conversation is shown at once with no typing and no transitions.

export type ChatMessage = {
  from: "clinic" | "patient" | "staff";
  text: string;
  caption?: string;
};

const BUBBLE: Record<ChatMessage["from"], string> = {
  clinic: "self-end rounded-[14px_14px_4px_14px] bg-brand-600 text-white",
  patient:
    "self-start rounded-[14px_14px_14px_4px] border border-slate-100 bg-white text-brand-900",
  staff: "self-end rounded-[14px_14px_4px_14px] bg-slate-900 text-white",
};

function TypingDots({ align }: { align: "start" | "end" }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute top-0 flex items-center gap-1 rounded-[14px] border border-slate-100 bg-white px-3 py-2.5 ${
        align === "end" ? "right-0" : "left-0"
      }`}
    >
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" />
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400 [animation-delay:160ms]" />
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400 [animation-delay:320ms]" />
    </span>
  );
}

export function ChatPlayback({
  messages,
  footer,
}: {
  messages: ChatMessage[];
  footer: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const [shown, setShown] = useState(-1);
  const [typing, setTyping] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const count = messages.length;
  const fromList = messages.map((m) => m.from).join(",");

  const play = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setShown(-1);
    setTyping(null);
    setDone(false);
    const froms = fromList.split(",");
    let t = 400;
    froms.forEach((from, i) => {
      timers.current.push(window.setTimeout(() => setTyping(i), t));
      // Patients "type" a little longer than the instant automated text.
      t += i === 0 ? 700 : from === "patient" ? 1300 : 1000;
      timers.current.push(
        window.setTimeout(() => {
          setTyping(null);
          setShown(i);
        }, t),
      );
      t += 450;
    });
    timers.current.push(window.setTimeout(() => setDone(true), t + 150));
  }, [fromList]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(count - 1);
      setDone(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          play();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    const pending = timers.current;
    return () => {
      io.disconnect();
      pending.forEach(window.clearTimeout);
    };
  }, [count, play]);

  return (
    <div ref={ref}>
      <div className="flex flex-col gap-2.5 bg-[#fbfcfe] p-4">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`relative max-w-[78%] ${m.from === "patient" ? "self-start" : "self-end"}`}
          >
            {typing === i && (
              <TypingDots align={m.from === "patient" ? "start" : "end"} />
            )}
            <div
              data-chat
              className={`${i <= shown ? "is-shown " : ""}px-3 py-2 text-[13px] ${BUBBLE[m.from]}`}
            >
              {m.text}
              {m.caption && (
                <div className="mt-1 text-[11px] font-medium text-white/75">
                  {m.caption}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <div data-chat className={done ? "is-shown" : ""}>
        {footer}
      </div>
      <p className="sr-only" aria-live="polite">
        {done ? "Example conversation finished." : ""}
      </p>
      <div className="flex items-center justify-between border-t border-slate-100 bg-white px-4 py-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
          Example conversation
        </span>
        <button
          type="button"
          onClick={play}
          className={`font-mono text-[10px] uppercase tracking-[0.12em] text-brand-600 transition-opacity duration-150 hover:text-brand-800 motion-reduce:hidden ${
            done ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          Replay
        </button>
      </div>
    </div>
  );
}
