import { describe, expect, it } from "vitest";
import { alertLevel } from "@/lib/push";
import { PATTERNS } from "@/lib/alert-sounds";

describe("alertLevel", () => {
  it("rings loudest for emergencies", () => expect(alertLevel("emergency")).toBe("emergency"));
  it("rings like a phone for missed calls and leads", () => {
    expect(alertLevel("missed_call")).toBe("call");
    expect(alertLevel("new_lead")).toBe("call");
  });
  it("chimes softly for patient replies", () => expect(alertLevel("new_message")).toBe("message"));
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

  it("uses the North American ring tones for a missed call", () => {
    expect(PATTERNS.call.every(([f1, f2]) => f1 === 440 && f2 === 480)).toBe(true);
  });
});
