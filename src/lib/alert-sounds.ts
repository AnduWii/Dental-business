// Ringtones for dashboard alerts, synthesized with the Web Audio API (no
// audio files). Browser only. Browsers block sound until the user has
// clicked something on the page, so call unlockAlertSound() from a click.
//
//   emergency: a loud two-tone alarm, three bursts (pain, swelling, 911 cases)
//   lead:      a loud phone ring, three double-rings (a new lead's first text)
//   call:      a phone-style double ring (missed call)
//   message:   one soft chime (later replies, intake summaries)
// Which alert gets which sound: src/lib/alert-level.ts.
import type { AlertLevel } from "@/lib/alert-level";
export type { AlertLevel } from "@/lib/alert-level";

// Pattern of [frequency Hz, second frequency Hz or 0, start s, length s, volume].
type Note = [number, number, number, number, number];

export const PATTERNS: Record<AlertLevel, Note[]> = {
  emergency: [0, 1, 2].flatMap((burst) =>
    [0, 1, 2, 3].map((i): Note => [i % 2 ? 660 : 880, 0, burst * 1.4 + i * 0.25, 0.22, 0.5]),
  ),
  // A new lead: the same ring tones, louder, three double-rings (about 4s),
  // so it is heard across a busy front desk.
  lead: [0, 1, 2].flatMap((cycle): Note[] => [
    [440, 480, cycle * 1.5, 0.45, 0.7],
    [440, 480, cycle * 1.5 + 0.6, 0.45, 0.7],
  ]),
  // North American ring cadence: 440 + 480 Hz, two short rings.
  call: [
    [440, 480, 0, 0.4, 0.35],
    [440, 480, 0.6, 0.4, 0.35],
  ],
  message: [
    [880, 0, 0, 0.18, 0.25],
    [1320, 0, 0.12, 0.3, 0.2],
  ],
};

let ctx: AudioContext | null = null;

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  return ctx;
}

export async function unlockAlertSound(): Promise<boolean> {
  const c = context();
  if (!c) return false;
  if (c.state === "suspended") await c.resume();
  return c.state === "running";
}

// Buzz the device too where the browser allows it (Android Chrome; iPhone
// browsers have no vibration API, so iPhones rely on the push alert).
export const VIBRATION: Record<AlertLevel, number[]> = {
  emergency: [400, 150, 400, 150, 400, 150, 400],
  lead: [500, 200, 500, 200, 500, 200, 500],
  call: [250, 120, 250],
  message: [120],
};

export function vibrateAlert(level: AlertLevel): void {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(VIBRATION[level]);
  } catch {}
}

export function playAlert(level: AlertLevel): void {
  const c = context();
  if (!c || c.state !== "running") return;
  const t0 = c.currentTime + 0.02;
  for (const [f1, f2, start, len, vol] of PATTERNS[level]) {
    const gain = c.createGain();
    gain.connect(c.destination);
    gain.gain.setValueAtTime(0, t0 + start);
    gain.gain.linearRampToValueAtTime(vol, t0 + start + 0.02);
    gain.gain.setValueAtTime(vol, t0 + start + len - 0.04);
    gain.gain.linearRampToValueAtTime(0, t0 + start + len);
    for (const f of [f1, f2].filter(Boolean)) {
      const osc = c.createOscillator();
      // Square cuts through room noise; triangle is a fuller ring than sine.
      osc.type = level === "emergency" ? "square" : level === "lead" ? "triangle" : "sine";
      osc.frequency.value = f;
      osc.connect(gain);
      osc.start(t0 + start);
      osc.stop(t0 + start + len + 0.02);
    }
  }
}
