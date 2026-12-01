"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// "Get to know Catchline": a row of large cards that slides sideways (scroll
// snap, arrow buttons, progress dots). Each card opens a detail panel in a
// native <dialog>. Motion stays inside docs/15: fades, short rises and the
// browser's own smooth scroll; no 3D, no scale-ups, no scroll-jacking.
// Reduced motion turns the smooth scroll and the panel fade off.

export type ExploreCard = {
  id: string;
  eyebrow: string;
  title: string;
  /** Large display line on the card face. */
  big: string;
  teaser: string;
  tone: "ink" | "light" | "accent";
  detail: React.ReactNode;
};

const TONE: Record<
  ExploreCard["tone"],
  { card: string; eyebrow: string; big: string; text: string; btn: string }
> = {
  ink: {
    card: "border-brand-800 bg-brand-900",
    eyebrow: "text-slate-400",
    big: "text-white",
    text: "text-slate-300",
    btn: "border-white/20 text-white hover:bg-white/10",
  },
  light: {
    card: "border-slate-200 bg-slate-50",
    eyebrow: "text-slate-400",
    big: "text-brand-900",
    text: "text-slate-600",
    btn: "border-slate-300 text-brand-900 hover:bg-white",
  },
  accent: {
    card: "border-brand-100 bg-brand-50",
    eyebrow: "text-brand-600",
    big: "text-brand-900",
    text: "text-slate-600",
    btn: "border-brand-200 text-brand-900 hover:bg-white",
  },
};

function Arrow({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      {dir === "left" ? (
        <path d="M10 3.5L5.5 8l4.5 4.5" />
      ) : (
        <path d="M6 3.5L10.5 8 6 12.5" />
      )}
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

export function ExploreCarousel({ cards }: { cards: ExploreCard[] }) {
  const track = useRef<HTMLDivElement>(null);
  const dialogs = useRef<Record<string, HTMLDialogElement | null>>({});
  const [active, setActive] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const sync = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const items = Array.from(el.children) as HTMLElement[];
    const left = el.scrollLeft;
    let best = 0;
    let bestDist = Infinity;
    items.forEach((item, i) => {
      const d = Math.abs(item.offsetLeft - el.offsetLeft - left);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    setActive(best);
    setAtStart(left <= 4);
    setAtEnd(left + el.clientWidth >= el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    sync();
    el.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      el.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [sync]);

  const goTo = (i: number) => {
    const el = track.current;
    if (!el) return;
    const item = el.children[Math.max(0, Math.min(cards.length - 1, i))] as
      | HTMLElement
      | undefined;
    if (!item) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollTo({
      left: item.offsetLeft - el.offsetLeft,
      behavior: reduce ? "auto" : "smooth",
    });
  };

  const open = (id: string) => dialogs.current[id]?.showModal();
  const close = (id: string) => dialogs.current[id]?.close();

  return (
    <div>
      {/* The track bleeds to the viewport edge on the right, Apple style. */}
      <div
        ref={track}
        className="explore-track explore-bleed flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Get to know Catchline"
        role="region"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            goTo(active + 1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            goTo(active - 1);
          }
        }}
      >
        {cards.map((card, i) => {
          const t = TONE[card.tone];
          return (
            <article
              key={card.id}
              data-explore-card
              style={{ transitionDelay: `${Math.min(i * 90, 360)}ms` }}
              className={`explore-card relative flex h-[440px] w-[82vw] max-w-[340px] shrink-0 snap-start flex-col rounded-lg border p-7 sm:h-[480px] lg:h-[540px] lg:w-[420px] lg:max-w-none lg:p-10 xl:h-[580px] xl:w-[460px] ${t.card}`}
            >
              <p
                className={`font-mono text-[11px] uppercase tracking-[0.16em] lg:text-[12px] ${t.eyebrow}`}
              >
                {card.eyebrow}
              </p>
              <h3
                className={`mt-4 font-display text-[26px] leading-[1.12] lg:text-[32px] tracking-[-0.01em] ${t.big}`}
              >
                {card.title}
              </h3>
              <p
                className={`mt-auto font-display text-[44px] leading-[1.02] lg:text-[60px] tracking-[-0.015em] ${t.big}`}
              >
                {card.big}
              </p>
              <p
                className={`mt-4 pr-10 text-[14.5px] leading-relaxed lg:pr-12 lg:text-[16.5px] ${t.text}`}
              >
                {card.teaser}
              </p>
              <button
                type="button"
                onClick={() => open(card.id)}
                aria-haspopup="dialog"
                aria-label={`More about ${card.eyebrow.toLowerCase()}`}
                className={`absolute bottom-6 right-6 flex h-9 w-9 lg:bottom-8 lg:right-8 lg:h-11 lg:w-11 items-center justify-center rounded-full border transition-colors duration-150 ${t.btn}`}
              >
                <PlusIcon />
              </button>
            </article>
          );
        })}
        {/* Spacer so the last card can snap fully into view. */}
        <div aria-hidden="true" className="w-px shrink-0" />
      </div>

      {/* Controls: progress dots and arrows */}
      <div className="mt-6 flex items-center justify-between">
        <div
          className="flex items-center gap-2"
          role="tablist"
          aria-label="Cards"
        >
          {cards.map((card, i) => (
            <button
              key={card.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={card.eyebrow}
              onClick={() => goTo(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === active
                  ? "w-6 bg-brand-600"
                  : "w-1.5 bg-slate-300 hover:bg-slate-400"
              }`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => goTo(active - 1)}
            disabled={atStart}
            aria-label="Previous card"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 text-brand-900 transition-colors duration-150 hover:bg-slate-100 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent"
          >
            <Arrow dir="left" />
          </button>
          <button
            type="button"
            onClick={() => goTo(active + 1)}
            disabled={atEnd}
            aria-label="Next card"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 text-brand-900 transition-colors duration-150 hover:bg-slate-100 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent"
          >
            <Arrow dir="right" />
          </button>
        </div>
      </div>

      {/* Detail panels */}
      {cards.map((card) => (
        <dialog
          key={card.id}
          ref={(el) => {
            dialogs.current[card.id] = el;
          }}
          aria-labelledby={`explore-${card.id}-title`}
          className="explore-dialog m-auto w-[min(1080px,calc(100vw-2rem))] max-h-[calc(100dvh-3rem)] overflow-y-auto rounded-lg border border-slate-200 bg-white p-0 text-left shadow-sm backdrop:bg-slate-950/60"
          onClick={(e) => {
            // A click on the backdrop (the dialog element itself) closes it.
            if (e.target === e.currentTarget) close(card.id);
          }}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 sm:px-10">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
              {card.eyebrow}
            </p>
            <button
              type="button"
              onClick={() => close(card.id)}
              aria-label="Close"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 text-brand-900 transition-colors duration-150 hover:bg-slate-100"
            >
              <span className="rotate-45">
                <PlusIcon />
              </span>
            </button>
          </div>
          <div className="px-6 pb-10 pt-8 sm:px-10">
            <h3
              id={`explore-${card.id}-title`}
              className="max-w-[20em] font-display text-[30px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[36px]"
            >
              {card.title}
            </h3>
            <div className="mt-8">{card.detail}</div>
          </div>
        </dialog>
      ))}
    </div>
  );
}
