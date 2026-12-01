"use client";

import { useEffect, useRef, useState } from "react";

// Repeating scroll reveal for marketing pages: content fades in as it enters
// the viewport, either rising slightly or with a 3D entrance (variant).
// The 3D variants were asked for by the team on 2026-11-30 and go beyond the
// original docs/15 motion limits.
// The hidden state only applies when <html> has the `js` class (set inline in
// layout), so nothing is ever hidden without JavaScript, and
// prefers-reduced-motion disables the effect entirely in CSS.
export type RevealVariant =
  | "up"
  | "swing-right"
  | "swing-left"
  | "tilt-up"
  | "zoom-far"
  | "drop";

export function Reveal({
  children,
  className = "",
  delay = 0,
  variant = "up",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  /** 3D entrance: rotate in from a side, tilt up from below, zoom in from
   *  far away, or drop down from above. "up" is the plain fade and rise. */
  variant?: RevealVariant;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Inside a landing-page scene the scroll timeline drives this block
    // directly (src/components/landing/Scenes.tsx).
    if (
      document.documentElement.classList.contains("scenes") &&
      el.closest("[data-scene]")
    )
      return;
    // Plays every time the block scrolls into view, from above or below.
    // It shows once 15% is on screen and only resets after it is fully off
    // screen with a 200px margin, so the entrance offset (up to ~100px) can
    // never push it back into view and make it flicker.
    const show = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setVisible(true);
      },
      { threshold: 0.15 },
    );
    const hide = new IntersectionObserver(
      (entries) => {
        if (entries.every((e) => !e.isIntersecting)) setVisible(false);
      },
      { threshold: 0, rootMargin: "200px 0px" },
    );
    show.observe(el);
    hide.observe(el);
    return () => {
      show.disconnect();
      hide.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      data-reveal
      data-variant={variant === "up" ? undefined : variant}
      className={`${visible ? "is-visible " : ""}${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
