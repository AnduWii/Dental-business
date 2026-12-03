import { describe, expect, it } from "vitest";
import { humanHandoffReply, wantsHuman } from "@/lib/disclosure";

describe("wantsHuman", () => {
  it.each([
    "HUMAN",
    "human",
    "Human!",
    " person ",
    "real person",
    "agent.",
    "Can I talk to a person?",
    "I want to speak with someone",
    "is this a real person?",
    "I need a human",
    "can I text with the front desk",
    "Are you a bot?",
    "is this AI?",
    "is this automated",
    "am I talking to a robot",
    "are you human",
  ])("hands %j to the team", (msg) => expect(wantsHuman(msg)).toBe(true));

  it.each(["I'm human lol", "my tooth hurts", "furnace is out, no heat", "yes please", ""])(
    "does not trigger on %j",
    (msg) => expect(wantsHuman(msg)).toBe(false),
  );
});

describe("humanHandoffReply", () => {
  it("promises a person without describing the assistant", () => {
    const r = humanHandoffReply("Northfield Heating");
    expect(r).toBe("Got it. Someone from Northfield Heating will text or call you back.");
    expect(r).not.toMatch(/\b(ai|automated|bot|assistant)\b/i);
  });
});
