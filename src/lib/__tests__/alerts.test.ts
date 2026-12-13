import { describe, expect, it } from "vitest";
import { alertLevel } from "@/lib/push";
import { PATTERNS, VIBRATION } from "@/lib/alert-sounds";
import { FIRST_REPLY_TITLE } from "@/lib/alert-level";

describe("alertLevel", () => {
  it("rings loudest for emergencies", () => expect(alertLevel("emergency")).toBe("emergency"));
  it("rings loudly once per lead, on the first text only", () => {
    expect(alertLevel("new_lead", FIRST_REPLY_TITLE)).toBe("lead");
    expect(alertLevel("new_message", FIRST_REPLY_TITLE)).toBe("lead");
    // The intake summary that follows is a soft chime, not a second ring.
    expect(alertLevel("new_lead", "New patient lead")).toBe("message");
  });
  it("rings like a phone for missed calls", () => expect(alertLevel("missed_call")).toBe("call"));
  it("chimes softly for later replies", () => expect(alertLevel("new_message")).toBe("message"));
});

describe("alert sound patterns", () => {
  const length = (lvl: keyof typeof PATTERNS) =>
    Math.max(...PATTERNS[lvl].map(([, , start, len]) => start + len));

  it("makes the emergency alarm the longest and loudest", () => {
    expect(length("emergency")).toBeGreaterThan(length("call"));
    expect(length("call")).toBeGreaterThan(length("message"));
    const loudest = (lvl: keyof typeof PATTERNS) => Math.max(...PATTERNS[lvl].map((n) => n[4]));
    expect(loudest("emergency")).toBeGreaterThan(loudest("message"));
  });

  it("makes the new-lead ring loud and long, and buzzes longest", () => {
    expect(length("lead")).toBeGreaterThan(length("call"));
    const loudest = (lvl: keyof typeof PATTERNS) => Math.max(...PATTERNS[lvl].map((n) => n[4]));
    expect(loudest("lead")).toBeGreaterThan(loudest("call"));
    const buzz = (lvl: keyof typeof VIBRATION) => VIBRATION[lvl].reduce((a, b) => a + b, 0);
    expect(buzz("lead")).toBeGreaterThan(buzz("call"));
  });

  it("uses the North American ring tones for a missed call and a lead", () => {
    expect(PATTERNS.lead.every(([f1, f2]) => f1 === 440 && f2 === 480)).toBe(true);
    expect(PATTERNS.call.every(([f1, f2]) => f1 === 440 && f2 === 480)).toBe(true);
  });
});
