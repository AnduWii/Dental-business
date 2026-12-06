"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

// Menu for the public site below `lg` (audit 2026-12-06, finding 6): the
// header links are hidden there, so phone and tablet visitors get a plain
// full-width list under the header. Built on <details> so it still opens
// without JavaScript; the script only closes it after a tap, on Escape and
// on an outside tap. A plain list on purpose (docs/15: no icon grids).
export function MobileMenu({ links }: { links: Array<{ href: string; label: string }> }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = () => ref.current?.removeAttribute("open");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);

  const close = () => ref.current?.removeAttribute("open");

  return (
    <details ref={ref} className="group lg:hidden">
      <summary
        aria-label="Menu"
        className="-mr-2 flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-md text-slate-600 transition-colors duration-150 hover:bg-slate-100 [&::-webkit-details-marker]:hidden"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path className="group-open:hidden" d="M4 7h16M4 12h16M4 17h16" />
          <path className="hidden group-open:block" d="M6 6l12 12M18 6 6 18" />
        </svg>
      </summary>
      <nav
        aria-label="Site"
        className="absolute inset-x-0 top-full border-b border-slate-200 bg-white shadow-sm"
      >
        <ul className="mx-auto max-w-[1080px] px-4 py-2 sm:px-8">
          {links.map((item) => {
            const cls =
              "block rounded-md px-2 py-3 text-[15px] font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900";
            return (
              <li key={item.href} className="border-b border-slate-100 last:border-b-0">
                {item.href.startsWith("#") ? (
                  <a href={item.href} onClick={close} className={cls}>
                    {item.label}
                  </a>
                ) : (
                  <Link href={item.href} onClick={close} className={cls}>
                    {item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </details>
  );
}
