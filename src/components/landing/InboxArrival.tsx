"use client";

import { useEffect, useRef, useState } from "react";
import { onSceneProgress } from "./Scenes";

// The inbox peek on the landing page. Each time it scrolls into view, a
// moment later a new lead slides in at the top and the active count ticks up, the way the
// real dashboard updates live. Without JavaScript, or under
// prefers-reduced-motion, the finished state is shown from the start.
export function InboxArrival({
  arrival,
  children,
}: {
  arrival: React.ReactNode;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Scene mode: the lead arrives halfway through the scene's scroll room.
    const off = onSceneProgress(el, (progress) => setArrived(progress >= 0.5));
    if (off) return off;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setArrived(true);
      return;
    }
    // Replays each time the inbox scrolls back into view, either direction;
    // it resets only once fully off screen (200px margin).
    let timer: number | undefined;
    let armed = true;
    const show = new IntersectionObserver(
      (entries) => {
        if (armed && entries.some((e) => e.isIntersecting)) {
          armed = false;
          timer = window.setTimeout(() => setArrived(true), 1400);
        }
      },
      { threshold: 0.4 },
    );
    const hide = new IntersectionObserver(
      (entries) => {
        if (!armed && entries.every((e) => !e.isIntersecting)) {
          armed = true;
          if (timer) window.clearTimeout(timer);
          setArrived(false);
        }
      },
      { threshold: 0, rootMargin: "200px 0px" },
    );
    show.observe(el);
    hide.observe(el);
    return () => {
      show.disconnect();
      hide.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      ref={ref}
      className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5 lg:px-7 lg:py-[18px]">
        <span className="text-sm font-semibold text-brand-900 lg:text-[18px]">Inbox</span>
        <span className="text-[12px] text-slate-500 lg:text-[14px]">
          <span className="text-red-600">1</span> needs attention,{" "}
          <span className="inline-block min-w-[1ch] text-brand-600">
            {/* No-JS and first paint show the finished count via CSS. */}
            <span data-arrival-count className={arrived ? "is-arrived" : ""}>
              <span className="count-before">2</span>
              <span className="count-after">3</span>
            </span>
          </span>{" "}
          active
        </span>
      </div>
      <div data-arrival className={arrived ? "is-arrived" : ""}>
        <div className="min-h-0 overflow-hidden">
          <div className="border-b border-slate-100">{arrival}</div>
        </div>
      </div>
      {children}
    </div>
  );
}
