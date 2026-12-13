"use client";

import { useEffect, useRef, useState } from "react";

// In-view marker for marketing pages. Since 2026-12-04 blocks no longer fade,
// slide or swing in (that read as generic AI styling). Content is always
// visible; this wrapper only adds `is-visible` the first time the block is on
// screen, so the few moments that show the product working can play then:
// missed calls arriving like notifications and texts appearing in order
// (styles in globals.css, all keyed on html.js and off under reduced motion).
// Inside a landing-page scene the scroll timeline sets the class instead
// (src/components/landing/Scenes.tsx).
export function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      document.documentElement.classList.contains("scenes") &&
      el.closest("[data-scene]")
    )
      return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-reveal
      className={`${visible ? "is-visible " : ""}${className}`}
    >
      {children}
    </div>
  );
}
