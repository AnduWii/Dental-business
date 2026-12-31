import { describe, expect, it } from "vitest";
import {
  DEFAULT_MONTHLY_PRICE_CENTS,
  formatPrice,
  linePausedForPayment,
  monthlyPriceCents,
  mustPayToContinue,
  parsePriceToCents,
  pilotDaysLeft,
  pilotEndsAt,
  pilotLabel,
  pilotState,
} from "@/lib/pilot";

const day = 24 * 60 * 60 * 1000;
const start = new Date("2027-01-05T15:00:00Z");
const ends = pilotEndsAt(start).toISOString();

describe("official pilot", () => {
  it("ends 14 days after it starts", () => {
    expect(ends).toBe("2027-01-19T15:00:00.000Z");
  });

  it("never blocks a clinic whose pilot was never started", () => {
    const c = { subscription_status: "pilot" as const, pilot_ends_at: null };
    expect(pilotState(c)).toBe("not_started");
    expect(mustPayToContinue(c)).toBe(false);
    expect(linePausedForPayment(c, new Date("2030-01-01"))).toBe(false);
  });

  it("runs until the end date, then asks for payment", () => {
    const c = { subscription_status: "pilot" as const, pilot_ends_at: ends };
    expect(pilotState(c, new Date(start.getTime() + day))).toBe("running");
    expect(pilotDaysLeft(c, new Date(start.getTime() + day))).toBe(13);
    expect(mustPayToContinue(c, new Date(start.getTime() + 13.9 * day))).toBe(false);
    expect(mustPayToContinue(c, new Date(start.getTime() + 14 * day))).toBe(true);
  });

  it("keeps the line on for 3 days after an unpaid pilot, then pauses it", () => {
    const c = { subscription_status: "pilot" as const, pilot_ends_at: ends };
    expect(linePausedForPayment(c, new Date(start.getTime() + 16.9 * day))).toBe(false);
    expect(linePausedForPayment(c, new Date(start.getTime() + 17 * day))).toBe(true);
  });

  it("stops blocking as soon as the clinic is paying", () => {
    const c = { subscription_status: "active" as const, pilot_ends_at: ends };
    const later = new Date(start.getTime() + 40 * day);
    expect(pilotState(c, later)).toBe("paying");
    expect(mustPayToContinue(c, later)).toBe(false);
    expect(linePausedForPayment(c, later)).toBe(false);
  });

  it("leaves Stripe payment problems to the existing banner", () => {
    for (const s of ["paused", "canceled"] as const) {
      const c = { subscription_status: s, pilot_ends_at: ends };
      expect(pilotState(c)).toBe("payment_problem");
      expect(mustPayToContinue(c)).toBe(false);
    }
  });
});

describe("pilot labels", () => {
  it("says where each clinic stands, in the clinic's timezone", () => {
    const base = { timezone: "America/Toronto" };
    expect(pilotLabel({ ...base, subscription_status: "pilot", pilot_ends_at: null })).toBe("Pilot not started");
    expect(
      pilotLabel({ ...base, subscription_status: "pilot", pilot_ends_at: ends }, new Date(start.getTime() + 5 * day)),
    ).toBe("Pilot, 9 days left (ends Jan 19)");
    expect(
      pilotLabel({ ...base, subscription_status: "pilot", pilot_ends_at: ends }, new Date(start.getTime() + 15 * day)),
    ).toBe("Pilot ended Jan 19, payment due");
    expect(
      pilotLabel({ ...base, subscription_status: "pilot", pilot_ends_at: ends }, new Date(start.getTime() + 18 * day)),
    ).toBe("Pilot ended Jan 19, payment due, line paused");
    expect(pilotLabel({ ...base, subscription_status: "active", pilot_ends_at: ends })).toBe("Paying");
  });
});

describe("agreed monthly price", () => {
  it("parses what an admin types", () => {
    expect(parsePriceToCents("150")).toBe(15000);
    expect(parsePriceToCents("$149.50")).toBe(14950);
    expect(parsePriceToCents("1,200")).toBe(120000);
    expect(parsePriceToCents("99 CAD")).toBe(9900);
  });

  it("refuses nonsense", () => {
    for (const bad of ["", "abc", "-5", "0", "0.5", "12.345", "20000"]) {
      expect(parsePriceToCents(bad)).toBeNull();
    }
  });

  it("falls back to the default price and formats it", () => {
    expect(monthlyPriceCents({})).toBe(DEFAULT_MONTHLY_PRICE_CENTS);
    expect(monthlyPriceCents({ monthly_price_cents: 12000 })).toBe(12000);
    expect(formatPrice(15000)).toBe("$150");
    expect(formatPrice(14950)).toBe("$149.50");
  });
});
