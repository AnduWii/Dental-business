import { describe, expect, it } from "vitest";
import { AI_DISCLOSURE, wantsHuman, withDisclosure } from "@/lib/disclosure";

describe("withDisclosure", () => {
  it("appends the disclosure when the AI intake is on", () => {
    expect(withDisclosure("Hi, this is Smile Dental. How can we help?", true)).toBe(
      `Hi, this is Smile Dental. How can we help? ${AI_DISCLOSURE}`,
    );
  });

  it("leaves the message alone when the AI intake is off", () => {
    expect(withDisclosure("Hi there.", false)).toBe("Hi there.");
  });

  it("does not double up when the clinic's message already discloses it", () => {
    const own = "Hi, you've reached our automated assistant.";
    expect(withDisclosure(own, true)).toBe(own);
  });

  it("contains no em dash", () => {
    expect(AI_DISCLOSURE).not.toContain("—");
  });
});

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
  ])("treats %j as a request for a person", (msg) => expect(wantsHuman(msg)).toBe(true));

  it.each(["I'm human lol", "my tooth hurts", "I cracked a molar at lunch", "yes please", ""])(
    "does not trigger on %j",
    (msg) => expect(wantsHuman(msg)).toBe(false),
  );
});
