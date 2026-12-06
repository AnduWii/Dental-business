"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

// Scroll-driven "scenes" for the landing page (requested by the team on
// 2026-11-30). Each section is a full-screen scene. The page keeps native
// scrolling, but the scroll position no longer moves the page: it drives a
// timeline. Between two scenes the next one rises over the old one, which
// dims slightly (one calm move for every scene since 2026-12-06; the mixed
// 3D swings, flips and zooms were retired), all tied to how far you have
// scrolled. Scrolling up plays it all
// backwards. A scene taller than the screen scrolls its own content before
// the next scene starts.
//
// Fallbacks: the scene mode only turns on when <html> has the `scenes` class,
// which the inline script in the layout adds only on "/" with JavaScript,
// and without prefers-reduced-motion, at every screen width. Phones were
// on the plain page until 2026-12-06; Sir then asked for each section to
// hold still until it has been read, with its own transition, so phones and
// tablets now get pinned scenes too, with the MOBILE_FX moves. Desktop keeps
// the single rise. SceneStage re-applies the check on mount, so arriving at
// "/" through a client-side link gets the scenes too, and removes the class
// when the page unmounts. Reduced motion gets the normal scrolling page.

/** Same test as the inline script in src/app/layout.tsx. */
function wantsScenes(): boolean {
  return (
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Scene transitions on phones and tablets (below 1024px), in page order
 *  after the hero. `e` runs 0 to 1 (eased) while the scene comes in. Ten different
 *  moves, so no two sections in a row match. No blur or glow (docs/15). */
type MobileFx = {
  name: string;
  origin: string;
  at: (e: number, vh: number) => { transform: string; opacity: number };
};
const MOBILE_FX: MobileFx[] = [
  // Slides in from the right edge.
  { name: "slide-right", origin: "center", at: (e) => ({ transform: `translateX(${(1 - e) * 100}%)`, opacity: 1 }) },
  // Grows out of the middle of the screen.
  { name: "zoom-in", origin: "center top", at: (e) => ({ transform: `scale(${0.35 + 0.65 * e})`, opacity: Math.min(1, e * 1.6) }) },
  // Swings open like a door hinged on the left.
  { name: "door", origin: "left center", at: (e) => ({ transform: `perspective(900px) rotateY(${(1 - e) * 80}deg)`, opacity: Math.min(1, e * 2) }) },
  // Slides in from the left edge.
  { name: "slide-left", origin: "center", at: (e) => ({ transform: `translateX(${(1 - e) * -100}%)`, opacity: 1 }) },
  // Starts far bigger than the screen and settles into place.
  { name: "zoom-out", origin: "center top", at: (e) => ({ transform: `scale(${1 + 1.2 * (1 - e)})`, opacity: e }) },
  // Tips up from lying flat, hinged on its bottom edge.
  { name: "tip-up", origin: "center bottom", at: (e) => ({ transform: `perspective(900px) rotateX(${(1 - e) * 70}deg)`, opacity: Math.min(1, e * 2) }) },
  // Swings in from the lower left, like a card dealt onto the table.
  { name: "deal", origin: "left bottom", at: (e) => ({ transform: `translateX(${(1 - e) * -40}%) rotate(${(1 - e) * -14}deg)`, opacity: Math.min(1, e * 1.5) }) },
  // Turns around its middle like a page.
  { name: "turn", origin: "center", at: (e) => ({ transform: `perspective(900px) rotateY(${(1 - e) * -90}deg)`, opacity: Math.min(1, e * 2) }) },
  // Rises from well below while growing slightly.
  { name: "rise", origin: "center top", at: (e, vh) => ({ transform: `translateY(${(1 - e) * 0.4 * vh}px) scale(${0.85 + 0.15 * e})`, opacity: Math.min(1, e * 1.4) }) },
  // A plain fade, for contrast.
  { name: "fade", origin: "center", at: (e) => ({ transform: "", opacity: e }) },
];



// Header links used to smooth-scroll through every pinned scene in between,
// which flashed them all past in under a second. Instead: fade the page out
// quickly, jump, and fade back in at the new section. The header stays on top.
const FADE_OUT_MS = 140;
const FADE_IN_MS = 240;
function fadeJump(top: number) {
  const jump = () => window.scrollTo({ top, behavior: "instant" as ScrollBehavior });
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return jump();
  const veil = document.createElement("div");
  veil.setAttribute("aria-hidden", "true");
  veil.style.cssText = `position:fixed;inset:0;z-index:19;pointer-events:none;opacity:0;background:var(--page-bg,#f3f5f6);transition:opacity ${FADE_OUT_MS}ms ease-out`;
  document.body.appendChild(veil);
  requestAnimationFrame(() => {
    veil.style.opacity = "1";
    window.setTimeout(() => {
      jump();
      requestAnimationFrame(() => {
        veil.style.transition = `opacity ${FADE_IN_MS}ms ease-in`;
        veil.style.opacity = "0";
        window.setTimeout(() => veil.remove(), FADE_IN_MS + 40);
      });
    }, FADE_OUT_MS);
  });
}

/** One full-screen scene. `dwell` adds scroll room (in screen heights) where
 *  the scene stays put, used to play the chat demo or the inbox arrival.
 *  `dwellAtEnd` puts that room after the scene's own content has scrolled,
 *  so on a phone the demo plays once it is actually on screen. */
export function Scene({
  children,
  dwell = 0.3,
  dwellAtEnd = false,
  className = "",
  id,
  label,
}: {
  children: React.ReactNode;
  dwell?: number;
  dwellAtEnd?: boolean;
  className?: string;
  id?: string;
  /** Short name shown on the scene's frame (top left), like a page title. */
  label?: string;
}) {
  return (
    <div
      data-scene
      data-dwell={dwell}
      data-dwell-end={dwellAtEnd ? "" : undefined}
      data-scene-id={id}
      data-label={label}
      className={className}
    >
      <div data-scene-inner data-label={label}>{children}</div>
    </div>
  );
}

type Item = {
  el: HTMLElement;
  top: number;
};

type Seg = {
  el: HTMLElement;
  inner: HTMLElement;
  enter: number;
  settle: number;
  readStart: number;
  dwellStart: number;
  read: number;
  dwell: number;
  end: number;
  items: Item[];
  lastProgress: number;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

// Hairline on the leading edge while a scene comes in, so a white scene
// moving over a white scene still reads as a panel. Kept to a 1px slate line
// (docs/15: no blur or glow).
const EDGE = "rgb(195 204 211)";

// Every scene changes the same calm way (owner, 2026-12-06, replacing the
// mixed swings, flips and zooms): the next scene rises over the current one,
// which dims slightly and settles back. Nothing rotates or zooms.
function coverStyle(p: number, vh: number): string {
  return `translateY(${(1 - ease(p)) * vh}px)`;
}

/** Offset of `el` from the top of `inner`, ignoring transforms. */
function offsetWithin(el: HTMLElement, inner: HTMLElement): number {
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== inner) {
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return y;
}

export function SceneStage({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  // Client-side navigation to "/" never re-runs the layout's inline script,
  // so set the class here too (audit 2026-12-06, finding 10). A layout
  // effect runs before every child's useEffect, so the demos that ask
  // onSceneProgress() already see scene mode.
  useLayoutEffect(() => {
    if (wantsScenes()) document.documentElement.classList.add("scenes");
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const stage = ref.current;
    if (!stage || !root.classList.contains("scenes")) return;

    let segs: Seg[] = [];
    let vh = window.innerHeight;
    let mobile = window.innerWidth < 1024;
    let lastW = window.innerWidth;
    let view = vh;
    let frame = 0;

    // Phones: measure against the large viewport (browser toolbars hidden),
    // which is the state while scrolling down through a section. Measuring
    // with the toolbars showing left a strip of empty space at the bottom of
    // every section once they slid away (Sir, 2026-12-06).
    const probe = document.createElement("div");
    probe.style.cssText =
      "position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);

    const measure = () => {
      mobile = window.innerWidth < 1024;
      vh = mobile ? Math.max(window.innerHeight, probe.offsetHeight) : window.innerHeight;
      const header = document.querySelector<HTMLElement>("[data-site-header]");
      const hdr = header ? header.offsetHeight : 0;
      root.style.setProperty("--hdr", `${hdr}px`);
      view = vh - hdr;
      // Scroll distance for one scene-to-scene transition. Doubled from 0.9
      // to 1.8 screen heights on 2026-12-01 (Sir: slower transitions that
      // take more scroll).
      // Phones get a shorter transition (1.2 screens) so a flick does not
      // feel stuck between sections.
      const T = (mobile ? 1.5 : 1.8) * vh;
      // Phones: a short pause at the end of each section, so it sits still
      // for a moment once read before the next one starts to come in (Sir,
      // 2026-12-06: the next page showed before the old one was finished).
      const hold = mobile ? 0.45 * vh : 0;
      let y = 0;
      const els = Array.from(
        stage.querySelectorAll<HTMLElement>(":scope > [data-scene]"),
      );
      segs = els.map((el, i) => {
        const inner = el.firstElementChild as HTMLElement;
        let read = Math.max(0, inner.offsetHeight - view);
        if (mobile && read > 0) {
          // Stop reading where the content ends, not at the bottom of the
          // section's padding, so the last thing on screen is the content
          // (the hero demo sits whole at the bottom, no empty strip after
          // the last line).
          let bottom = 0;
          inner.querySelectorAll<HTMLElement>("section *").forEach((n) => {
            if (!n.offsetParent || n.offsetHeight === 0) return;
            bottom = Math.max(bottom, offsetWithin(n, inner) + n.offsetHeight);
          });
          if (bottom > 0) read = Math.max(0, Math.min(read, bottom + 24 - view));
        }
        const dwell = Number(el.dataset.dwell || 0) * vh;
        const dwellEnd = el.dataset.dwellEnd !== undefined;
        const enter = y;
        const settle = enter + (i === 0 ? 0 : T);
        const readStart = dwellEnd ? settle : settle + dwell;
        const dwellStart = dwellEnd ? settle + read : settle;
        const end = settle + dwell + read + (i === els.length - 1 ? 0 : hold);
        y = end;
        const items: Item[] = Array.from(
          el.querySelectorAll<HTMLElement>("[data-reveal]"),
        ).map((item) => ({
          el: item,
          top: offsetWithin(item, inner),
        }));
        return {
          el,
          inner,
          enter,
          settle,
          readStart,
          dwellStart,
          read,
          dwell,
          end,
          items,
          lastProgress: -1,
        };
      });
      stage.style.height = `${y + vh}px`;
      render();
    };

    // Blocks no longer fade or move in (2026-12-04). The timeline only
    // marks a block as in view once its scene has settled and the block is
    // on screen, so its own demo motion (data-notify, data-bubble) plays.
    const setItems = (seg: Seg, p: number, offset: number) => {
      seg.items.forEach((it) => {
        const onScreen = it.top - offset < view * 0.8;
        it.el.classList.toggle("is-visible", p >= 0.85 && onScreen);
      });
    };

    const emit = (seg: Seg, progress: number) => {
      const v = Math.round(progress * 200) / 200;
      if (v === seg.lastProgress) return;
      seg.lastProgress = v;
      seg.el.dispatchEvent(
        new CustomEvent("scene-progress", { detail: { progress: v } }),
      );
    };

    const render = () => {
      frame = 0;
      const y = window.scrollY;
      let i = 0;
      segs.forEach((s, j) => {
        if (y >= s.enter) i = j;
      });
      segs.forEach((s, j) => {
        const style = s.el.style;
        style.zIndex = String(j + 1);
        if (j === i) {
          const p = j === 0 ? 1 : clamp((y - s.enter) / (s.settle - s.enter));
          const offset = clamp(y - s.readStart, 0, s.read);
          style.visibility = "visible";
          // Desktop: every scene rises over the last (owner). Phones and
          // tablets: each scene has its own move from MOBILE_FX (Sir,
          // 2026-12-06), cycling so no two in a row match.
          const look =
            mobile && j > 0
              ? MOBILE_FX[(j - 1) % MOBILE_FX.length].at(ease(p), vh)
              : { transform: coverStyle(p, vh), opacity: 1 };
          s.el.dataset.mFx = mobile && j > 0 ? MOBILE_FX[(j - 1) % MOBILE_FX.length].name : "";
          s.el.style.transformOrigin =
            mobile && j > 0 ? MOBILE_FX[(j - 1) % MOBILE_FX.length].origin : "";
          style.transform = p >= 1 ? "none" : look.transform || "none";
          style.boxShadow = p < 1 && j > 0 ? `0 -1px 0 ${EDGE}` : "";
          // While a scene is moving it reads as a card: rounded corners over
          // the dark backdrop (Sir, 2026-12-01: the incoming scene needs
          // contrast with the one it covers).
          style.borderRadius = p < 1 && j > 0 ? "14px" : "";
          stage.toggleAttribute("data-moving", p < 1 && j > 0);
          style.opacity = p >= 1 ? "1" : String(look.opacity);
          s.inner.style.transform = `translateY(${-offset}px)`;
          setItems(s, p, offset);
          emit(s, s.dwell ? clamp((y - s.dwellStart) / s.dwell) : 1);
          s.el.toggleAttribute("inert", false);
          // The scene underneath recedes while this one comes in.
          const prev = segs[j - 1];
          if (prev) {
            if (p < 1) {
              const e = ease(p);
              prev.el.style.visibility = "visible";
              prev.el.style.transform = `scale(${1 - 0.03 * e})`;
              prev.el.style.opacity = String(1 - 0.35 * e);
              prev.el.style.borderRadius = `${Math.round(14 * e)}px`;
              prev.inner.style.transform = `translateY(${-prev.read}px)`;
              setItems(prev, 1, prev.read);
            } else {
              prev.el.style.visibility = "hidden";
              prev.el.style.borderRadius = "";
            }
          }
        } else if (j !== i - 1) {
          style.visibility = "hidden";
          s.el.toggleAttribute("inert", true);
          emit(s, j < i ? 1 : 0);
        } else {
          s.el.toggleAttribute("inert", true);
          emit(s, 1);
        }
      });
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(render);
    };

    // In-page links (#pricing etc.) go to the point where that scene has
    // fully arrived.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a[href^='#']");
      if (!a) return;
      const id = a.getAttribute("href")!.slice(1);
      const seg = segs.find(
        (s) =>
          s.el.dataset.sceneId === id ||
          s.el.querySelector(`#${CSS.escape(id)}`),
      );
      if (!seg) return;
      e.preventDefault();
      history.replaceState(null, "", `#${id}`);
      fadeJump(seg.settle + 1);
    };

    // Keep keyboard focus on screen: tabbing to something further down a
    // tall scene scrolls the timeline to it.
    const onFocus = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      const seg = segs.find((s) => s.el.contains(t));
      if (!seg || t.closest("dialog")) return;
      const top = offsetWithin(t, seg.inner);
      const want = seg.readStart + clamp(top - view / 3, 0, seg.read);
      const offset = clamp(window.scrollY - seg.readStart, 0, seg.read);
      const visible = top - offset >= 0 && top - offset < view - 40;
      if (window.scrollY < seg.settle || window.scrollY > seg.end || !visible) {
        window.scrollTo({ top: Math.max(seg.settle, want) });
      }
    };

    const ro = new ResizeObserver(() => measure());
    stage
      .querySelectorAll<HTMLElement>(
        ":scope > [data-scene] > [data-scene-inner]",
      )
      .forEach((inner) => ro.observe(inner));

    measure();
    if (location.hash) {
      const id = location.hash.slice(1);
      const seg = segs.find((s) => s.el.querySelector(`#${CSS.escape(id)}`));
      if (seg) window.scrollTo({ top: seg.settle + 1 });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    // Phone address bars grow and shrink while scrolling, which fires
    // resize. Re-measuring then would make the page jump, so only a width
    // change (rotation, window resize) or a big height change re-measures.
    const onResize = () => {
      const w = window.innerWidth;
      if (w === lastW && Math.abs(window.innerHeight - vh) < 160) return;
      lastW = w;
      measure();
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("click", onClick);
    stage.addEventListener("focusin", onFocus);
    return () => {
      ro.disconnect();
      probe.remove();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("click", onClick);
      stage.removeEventListener("focusin", onFocus);
      if (frame) window.cancelAnimationFrame(frame);
      // Leaving "/" in the app: the next page is a normal page.
      root.classList.remove("scenes");
      root.style.removeProperty("--hdr");
    };
  }, []);

  return (
    <div ref={ref} data-stage>
      {children}
    </div>
  );
}

/** Subscribe to the progress (0 to 1) of the scene that contains `el`, if
 *  the page is in scene mode. Returns false when it is not, so the caller
 *  can fall back to its own scroll trigger. */
export function onSceneProgress(
  el: HTMLElement,
  cb: (progress: number) => void,
): (() => void) | false {
  if (!document.documentElement.classList.contains("scenes")) return false;
  const scene = el.closest<HTMLElement>("[data-scene]");
  if (!scene) return false;
  const handler = (e: Event) =>
    cb((e as CustomEvent<{ progress: number }>).detail.progress);
  scene.addEventListener("scene-progress", handler);
  return () => scene.removeEventListener("scene-progress", handler);
}
