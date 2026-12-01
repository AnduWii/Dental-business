import { describe, expect, it } from "vitest";
import { wantsHuman } from "@/lib/disclosure";

describe("wantsHuman", () => {
  it.each([
    "real person",
    "Can I talk to a person?",
    "I want to speak with someone",
    "is this a real person?",
    "I need a human",
    "can I text with the front desk",
  ])("treats %j as a request for a person", (msg) => expect(wantsHuman(msg)).toBe(true));

  it.each(["HUMAN", "human", "agent.", "staff", "I'm human lol", "my tooth hurts", "I cracked a molar at lunch", "yes please", ""])(
    "does not trigger on %j",
    (msg) => expect(wantsHuman(msg)).toBe(false),
  );
});
