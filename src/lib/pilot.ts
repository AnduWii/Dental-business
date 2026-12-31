// =====================================================================
// Official pilot and the payment that follows it
//
// An admin starts a clinic's 14-day pilot from /admin when the clinic is
// hooked up (no card asked for). When it ends, the clinic's dashboard shows a
// payment page instead of the inbox until they subscribe through Stripe.
// The text line keeps running for a short grace period after the pilot ends,
// so callers are never dropped the minute the pilot runs out, then pauses
// until they pay. Clinics whose pilot was never started are never blocked.
// Pure functions, so the rules are pinned by tests.
// =====================================================================
import type { Clinic } from "@/lib/types";

export const PILOT_DAYS = 14;
// Days the phone and text line keeps working after an unpaid pilot ends.
export const PILOT_GRACE_DAYS = 3;
// Used when an admin has not set an agreed price for the clinic.
export const DEFAULT_MONTHLY_PRICE_CENTS = 15000;

const DAY_MS = 24 * 60 * 60 * 1000;

type PilotFields = Pick<Clinic, "subscription_status" | "pilot_ends_at">;

export type PilotState =
  | "not_started" // a pilot clinic nobody has started the clock for
  | "running"
  | "ended" // pilot over, not paid yet
  | "paying" // active subscription
  | "payment_problem" // paused or canceled in Stripe
  ;

export function pilotEndsAt(start: Date): Date {
  return new Date(start.getTime() + PILOT_DAYS * DAY_MS);
}

export function pilotState(clinic: PilotFields, now: Date = new Date()): PilotState {
  if (clinic.subscription_status === "active") return "paying";
  if (clinic.subscription_status === "paused" || clinic.subscription_status === "canceled")
    return "payment_problem";
  if (!clinic.pilot_ends_at) return "not_started";
  const ends = new Date(clinic.pilot_ends_at);
  if (Number.isNaN(ends.getTime())) return "not_started";
  return now < ends ? "running" : "ended";
}

// The dashboard shows the payment page instead of the app.
export function mustPayToContinue(clinic: PilotFields, now: Date = new Date()): boolean {
  return pilotState(clinic, now) === "ended";
}

// When the grace period runs out and the line pauses.
export function linePausesAt(clinic: PilotFields): Date | null {
  if (!clinic.pilot_ends_at) return null;
  const ends = new Date(clinic.pilot_ends_at);
  if (Number.isNaN(ends.getTime())) return null;
  return new Date(ends.getTime() + PILOT_GRACE_DAYS * DAY_MS);
}

// Calls and texts get no automatic answer until the clinic pays.
export function linePausedForPayment(clinic: PilotFields, now: Date = new Date()): boolean {
  if (pilotState(clinic, now) !== "ended") return false;
  const pauses = linePausesAt(clinic);
  return Boolean(pauses && now >= pauses);
}

// Days left in a running pilot, rounded up, for labels ("3 days left").
export function pilotDaysLeft(clinic: PilotFields, now: Date = new Date()): number | null {
  if (pilotState(clinic, now) !== "running") return null;
  const ends = new Date(clinic.pilot_ends_at as string).getTime();
  return Math.max(1, Math.ceil((ends - now.getTime()) / DAY_MS));
}

// "Jan 14" in the clinic's own timezone (the server runs in UTC).
export function formatPilotDate(iso: string | Date, timeZone = "America/Toronto"): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  try {
    return d.toLocaleDateString("en-CA", { month: "short", day: "numeric", timeZone });
  } catch {
    return d.toLocaleDateString("en-CA", { month: "short", day: "numeric", timeZone: "America/Toronto" });
  }
}

// One short status line for admin screens.
export function pilotLabel(clinic: PilotFields & { timezone?: string }, now: Date = new Date()): string {
  const tz = clinic.timezone || "America/Toronto";
  const state = pilotState(clinic, now);
  switch (state) {
    case "not_started":
      return "Pilot not started";
    case "running": {
      const left = pilotDaysLeft(clinic, now) ?? 0;
      return `Pilot, ${left} ${left === 1 ? "day" : "days"} left (ends ${formatPilotDate(clinic.pilot_ends_at as string, tz)})`;
    }
    case "ended":
      return `Pilot ended ${formatPilotDate(clinic.pilot_ends_at as string, tz)}, payment due` +
        (linePausedForPayment(clinic, now) ? ", line paused" : "");
    case "paying":
      return "Paying";
    case "payment_problem":
      return clinic.subscription_status === "canceled" ? "Canceled" : "Payment needed";
  }
}

// "$150" or "$149.50" from cents. CAD is implied everywhere on the site.
export function formatPrice(cents: number): string {
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}

// Parse an admin-entered monthly price ("150", "$149.50", "1,200") into cents.
// Returns null for anything that isn't a sane price ($1 to $10,000).
export function parsePriceToCents(input: unknown): number | null {
  const raw = String(input ?? "").replace(/[$,\s]/g, "").replace(/cad$/i, "");
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const cents = Math.round(Number(raw) * 100);
  return cents >= 100 && cents <= 1_000_000 ? cents : null;
}

export function monthlyPriceCents(clinic: { monthly_price_cents?: number | null }): number {
  const c = clinic.monthly_price_cents;
  return typeof c === "number" && c >= 100 ? c : DEFAULT_MONTHLY_PRICE_CENTS;
}
