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
// without prefers-reduced-motion, and on screens at least 1024px wide
// (raised from 768px on 2026-12-06: tablets got the cramped two-column
// layouts inside pinned scenes). Everyone else, phones and tablets
// included, gets the normal scrolling page. SceneStage re-applies the same
// check on mount, so arriving at "/" through a client-side link gets the
// scenes too, and removes the class when the page unmounts.

/** Section entrances on phones and tablets, in page order after the hero.
 *  `e` runs 0 to 1 (eased) as the section scrolls into view. Ten different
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

/** Same test as the inline script in src/app/layout.tsx. */
function wantsScenes(): boolean {
  return (
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    window.matchMedia("(min-width: 1024px)").matches
  );
}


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

  // Phones and tablets (no scene mode): every section after the hero comes
  // in with its own, clearly different move, driven by the scroll position
  // so it follows your finger and runs backwards when you scroll up (Sir,
  // 2026-12-06: varied transitions on the mobile version only; the desktop
  // scenes keep the single rise). Skipped under reduced motion; without JS
  // nothing is hidden. Moves: see MOBILE_FX.
  useEffect(() => {
    const root = document.documentElement;
    const stage = ref.current;
    if (!stage || root.classList.contains("scenes")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const scenes = Array.from(
      stage.querySelectorAll<HTMLElement>(":scope > [data-scene]"),
    ).slice(1);
    const fx = scenes.map((el, i) => {
      const f = MOBILE_FX[i % MOBILE_FX.length];
      el.dataset.mFx = f.name;
      el.style.transformOrigin = f.origin;
      el.style.willChange = "transform, opacity";
      return f;
    });
    let frame = 0;
    const render = () => {
      frame = 0;
      const vh = window.innerHeight;
      scenes.forEach((el, i) => {
        // 0 when the section's top is at the bottom of the screen, 1 once it
        // has come 60% of the way up.
        const top = el.getBoundingClientRect().top;
        const p = clamp((vh - top) / (vh * 0.6));
        const e = ease(p);
        if (p >= 1) {
          el.style.transform = "";
          el.style.opacity = "";
          return;
        }
        const { transform, opacity } = fx[i].at(e, vh);
        el.style.transform = transform;
        el.style.opacity = String(opacity);
      });
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(render);
    };
    render();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      scenes.forEach((el) => {
        delete el.dataset.mFx;
        el.style.transform = "";
        el.style.opacity = "";
        el.style.transformOrigin = "";
        el.style.willChange = "";
      });
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const stage = ref.current;
    if (!stage || !root.classList.contains("scenes")) return;

    let segs: Seg[] = [];
    let vh = window.innerHeight;
    let view = vh;
    let frame = 0;

    const measure = () => {
      vh = window.innerHeight;
      const header = document.querySelector<HTMLElement>("[data-site-header]");
      const hdr = header ? header.offsetHeight : 0;
      root.style.setProperty("--hdr", `${hdr}px`);
      view = vh - hdr;
      // Scroll distance for one scene-to-scene transition. Doubled from 0.9
      // to 1.8 screen heights on 2026-12-01 (Sir: slower transitions that
      // take more scroll).
      const T = 1.8 * vh;
      let y = 0;
      const els = Array.from(
        stage.querySelectorAll<HTMLElement>(":scope > [data-scene]"),
      );
      segs = els.map((el, i) => {
        const inner = el.firstElementChild as HTMLElement;
        const read = Math.max(0, inner.offsetHeight - view);
        const dwell = Number(el.dataset.dwell || 0) * vh;
        const dwellEnd = el.dataset.dwellEnd !== undefined;
        const enter = y;
        const settle = enter + (i === 0 ? 0 : T);
        const readStart = dwellEnd ? settle : settle + dwell;
        const dwellStart = dwellEnd ? settle + read : settle;
        const end = settle + dwell + read;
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
          style.transform = p >= 1 ? "none" : coverStyle(p, vh);
          style.boxShadow = p < 1 && j > 0 ? `0 -1px 0 ${EDGE}` : "";
          // While a scene is moving it reads as a card: rounded corners over
          // the dark backdrop (Sir, 2026-12-01: the incoming scene needs
          // contrast with the one it covers).
          style.borderRadius = p < 1 && j > 0 ? "14px" : "";
          stage.toggleAttribute("data-moving", p < 1 && j > 0);
          style.opacity = "1";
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
    window.addEventListener("resize", measure);
    document.addEventListener("click", onClick);
    stage.addEventListener("focusin", onFocus);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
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
