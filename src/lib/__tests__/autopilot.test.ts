import { describe, expect, it } from "vitest";
import { AUTOPILOT_RESET_HOURS, shouldResumeAutopilot } from "@/lib/autopilot";

const now = new Date("2026-12-17T20:00:00Z");
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();

describe("shouldResumeAutopilot", () => {
  it("resumes a human-mode thread that has been quiet past the reset window", () => {
    const convo = { mode: "human", last_message_at: hoursAgo(30), updated_at: hoursAgo(30) };
    expect(shouldResumeAutopilot(convo, true, now)).toBe(true);
  });

  it("keeps a thread staff are still handling", () => {
    const convo = { mode: "human", last_message_at: hoursAgo(2), updated_at: hoursAgo(2) };
    expect(shouldResumeAutopilot(convo, true, now)).toBe(false);
  });

  it("counts a recent takeover even when the last message is old", () => {
    // Staff pressed Take over 10 minutes ago on a thread quiet for days.
    const convo = { mode: "human", last_message_at: hoursAgo(72), updated_at: hoursAgo(0.2) };
    expect(shouldResumeAutopilot(convo, true, now)).toBe(false);
  });

  it("resets exactly at the window", () => {
    const t = hoursAgo(AUTOPILOT_RESET_HOURS);
    expect(shouldResumeAutopilot({ mode: "human", last_message_at: t, updated_at: t }, true, now)).toBe(true);
  });

  it("never turns autopilot on for a clinic that switched it off", () => {
    const convo = { mode: "human", last_message_at: hoursAgo(100), updated_at: hoursAgo(100) };
    expect(shouldResumeAutopilot(convo, false, now)).toBe(false);
  });

  it("leaves autopilot threads alone", () => {
    const convo = { mode: "ai", last_message_at: hoursAgo(100), updated_at: hoursAgo(100) };
    expect(shouldResumeAutopilot(convo, true, now)).toBe(false);
  });
});
