"use client";

import { useEffect, useRef, useState } from "react";

// The inbox peek on the landing page. A moment after it scrolls into view, a
// new lead slides in at the top and the active count ticks up, the way the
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
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setArrived(true);
      return;
    }
    let timer: number | undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          timer = window.setTimeout(() => setArrived(true), 1400);
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      ref={ref}
      className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <span className="text-sm font-semibold text-brand-900">Inbox</span>
        <span className="font-mono text-[11px] text-slate-500">
          <span className="text-red-600">1</span> needs attention ·{" "}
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
