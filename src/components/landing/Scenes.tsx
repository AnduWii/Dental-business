"use client";

import { useEffect, useRef } from "react";

// Scroll-driven "scenes" for the landing page (requested by the team on
// 2026-11-30). Each section is a full-screen scene. The page keeps native
// scrolling, but the scroll position no longer moves the page: it drives a
// timeline. Between two scenes the next one comes in with a 3D move (from
// either side, from the bottom or top, a half flip, a zoom from the centre,
// or a zoom down from larger than the screen; mixed across the page since
// 2026-12-01 at Sir's request) while the old one recedes, and the text inside comes in piece by
// piece, all tied to how far you have scrolled. Scrolling up plays it all
// backwards. A scene taller than the screen scrolls its own content before
// the next scene starts.
//
// Fallbacks: the scene mode only turns on when <html> has the `scenes` class,
// which the inline script in the layout adds only on "/" with JavaScript,
// without prefers-reduced-motion, and on screens at least 768px wide.
// Everyone else (including phones) gets the normal page with scroll reveals.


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
  veil.style.cssText = `position:fixed;inset:0;z-index:19;pointer-events:none;opacity:0;background:var(--page-bg,#f7f6f3);transition:opacity ${FADE_OUT_MS}ms ease-out`;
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

export type SceneEffect =
  | "rise"
  | "slide"
  | "slide-left"
  | "from-bottom"
  | "from-top"
  | "flip"
  | "zoom-in"
  | "zoom-out"
  | "zoom"
  | "drop"
  | "fade";

/** One full-screen scene. `dwell` adds scroll room (in screen heights) where
 *  the scene stays put, used to play the chat demo or the inbox arrival.
 *  `dwellAtEnd` puts that room after the scene's own content has scrolled,
 *  so on a phone the demo plays once it is actually on screen. */
export function Scene({
  children,
  effect = "rise",
  dwell = 0.3,
  dwellAtEnd = false,
  className = "",
  id,
  label,
}: {
  children: React.ReactNode;
  effect?: SceneEffect;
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
      data-effect={effect}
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
  variant: string;
  top: number;
  k: number;
};

type Seg = {
  el: HTMLElement;
  inner: HTMLElement;
  effect: SceneEffect;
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

function itemStyle(variant: string, q: number): string {
  const r = 1 - ease(q);
  switch (variant) {
    case "swing-right":
      return `perspective(1200px) translateX(${r * 90}px) rotateY(${r * -32}deg)`;
    case "swing-left":
      return `perspective(1200px) translateX(${r * -90}px) rotateY(${r * 32}deg)`;
    case "tilt-up":
      return `perspective(1000px) translateY(${r * 70}px) rotateX(${r * 28}deg)`;
    case "zoom-far":
      return `perspective(1200px) translateZ(${r * -420}px) translateY(${r * 30}px)`;
    case "drop":
      return `perspective(1200px) translateY(${r * -80}px) translateZ(${r * 160}px) rotateX(${r * -18}deg)`;
    case "card":
      return `perspective(1400px) translateX(${r * 140}px) rotateY(${r * -38}deg)`;
    default:
      return `translateY(${r * 24}px)`;
  }
}

const ORIGIN: Record<string, string> = {
  "swing-right": "right center",
  "swing-left": "left center",
  "tilt-up": "center bottom",
  card: "left center",
};

// Hairline on the leading edge while a scene comes in, so a white scene
// moving over a white scene still reads as a panel. Kept to a 1px slate line
// (docs/15: no blur or glow).
const EDGE = "rgb(203 213 225)";

type Look = { transform: string; opacity: number; edge?: string; flip?: boolean };

function enterStyle(effect: SceneEffect, p: number, vh: number): Look {
  const e = ease(p);
  const r = 1 - e;
  switch (effect) {
    case "slide":
      return {
        transform: `perspective(1600px) translateX(${r * 100}vw) rotateY(${r * -20}deg)`,
        opacity: 1,
        edge: `-1px 0 0 ${EDGE}`,
      };
    case "slide-left":
      return {
        transform: `perspective(1600px) translateX(${r * -100}vw) rotateY(${r * 20}deg)`,
        opacity: 1,
        edge: `1px 0 0 ${EDGE}`,
      };
    case "from-bottom":
      return {
        transform: `perspective(1600px) translateY(${r * vh}px) rotateX(${r * 24}deg)`,
        opacity: 1,
        edge: `0 -1px 0 ${EDGE}`,
      };
    case "from-top":
      return {
        transform: `perspective(1600px) translateY(${r * -vh}px) rotateX(${r * -24}deg)`,
        opacity: 1,
        edge: `0 1px 0 ${EDGE}`,
      };
    case "flip":
      // A half turn around the vertical axis. The back face is hidden, so
      // the scene appears once it passes edge-on and turns to face you.
      return {
        transform: `perspective(1800px) rotateY(${r * -180}deg) scale(${0.85 + 0.15 * e})`,
        opacity: 1,
        edge: `0 0 0 1px ${EDGE}`,
        flip: true,
      };
    case "zoom-in":
      // Grows out of the centre of the screen.
      return {
        transform: `scale(${0.08 + 0.92 * e})`,
        opacity: Math.min(1, e * 3),
        edge: `0 0 0 1px ${EDGE}`,
      };
    case "zoom-out":
      // Starts far larger than the screen and settles back into view.
      return { transform: `scale(${1 + 2.5 * r})`, opacity: e };
    case "zoom":
      return { transform: `scale(${0.72 + 0.28 * e})`, opacity: e };
    case "drop":
      return {
        transform: `translateY(${r * -0.5 * vh}px) scale(${1 + 0.12 * r})`,
        opacity: e,
      };
    case "fade":
      return { transform: `translateY(${r * 40}px)`, opacity: e };
    default:
      return { transform: `translateY(${r * vh}px)`, opacity: 1 };
  }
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
          el.querySelectorAll<HTMLElement>(
            "[data-reveal], [data-explore-card]",
          ),
        ).map((item, k) => ({
          el: item,
          variant: item.hasAttribute("data-explore-card")
            ? "card"
            : item.dataset.variant || "up",
          top: offsetWithin(item, inner),
          k,
        }));
        items.forEach(({ el: item, variant }) => {
          item.style.transformOrigin = ORIGIN[variant] || "";
        });
        return {
          el,
          inner,
          effect: (el.dataset.effect as SceneEffect) || "rise",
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

    const setItems = (seg: Seg, p: number, offset: number) => {
      seg.items.forEach((it) => {
        const stagger = clamp((p - 0.12 - it.k * 0.06) / 0.5);
        const onScreen = clamp(
          (view - 10 - (it.top - offset)) / (view * 0.18),
        );
        const q = Math.min(stagger, onScreen);
        it.el.style.opacity = String(q);
        it.el.style.transform = q >= 1 ? "none" : itemStyle(it.variant, q);
        it.el.classList.toggle("is-visible", q > 0.6);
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
          const look = enterStyle(s.effect, p, vh);
          style.visibility = "visible";
          style.transform = p >= 1 ? "none" : look.transform;
          style.boxShadow = p < 1 && look.edge ? look.edge : "";
          // While a scene is moving it reads as a card: rounded corners over
          // the dark backdrop (Sir, 2026-12-01: the incoming scene needs
          // contrast with the one it covers).
          style.borderRadius = p < 1 && j > 0 ? "14px" : "";
          stage.toggleAttribute("data-moving", p < 1 && j > 0);
          style.backfaceVisibility = look.flip && p < 1 ? "hidden" : "";
          style.opacity = String(look.opacity);
          s.inner.style.transform = `translateY(${-offset}px)`;
          setItems(s, p, offset);
          emit(s, s.dwell ? clamp((y - s.dwellStart) / s.dwell) : 1);
          s.el.toggleAttribute("inert", false);
          // The scene underneath recedes while this one comes in.
          const prev = segs[j - 1];
          if (prev) {
            if (p < 1) {
              const e = ease(p);
              const fades =
                s.effect === "zoom" ||
                s.effect === "zoom-out" ||
                s.effect === "fade" ||
                s.effect === "drop";
              prev.el.style.visibility = "visible";
              prev.el.style.transform = `scale(${1 - 0.08 * e})`;
              prev.el.style.opacity = String(fades ? 1 - e : 1 - 0.6 * e);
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
