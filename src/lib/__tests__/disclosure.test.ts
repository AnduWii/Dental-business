import { describe, expect, it } from "vitest";
import { AUTOMATED_NOTICE, withAutomatedNotice, handoffLanguage, humanHandoffReply, wantsHuman } from "@/lib/disclosure";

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

describe("handoff in other languages", () => {
  it.each([
    ["Je veux parler à une personne", "fr"],
    ["Êtes-vous un robot ?", "fr"],
    ["est-ce que je peux parler avec quelqu'un", "fr"],
    ["Quiero hablar con una persona", "es"],
    ["¿Eres un robot?", "es"],
    ["Posso falar com alguém?", "pt"],
    ["Você é um robô?", "pt"],
    ["Vorrei parlare con una persona", "it"],
  ])("hands %j to the team in %s", (msg, lang) => {
    expect(wantsHuman(msg)).toBe(true);
    expect(handoffLanguage(msg)).toBe(lang);
  });

  it.each(["Mi caldaia è rotta", "J'ai mal à une dent", "Tengo dolor de muelas", "Estou com dor"])(
    "does not trigger on %j",
    (msg) => expect(wantsHuman(msg)).toBe(false),
  );

  it("confirms the handoff in the caller's language", () => {
    expect(humanHandoffReply("Northfield", "fr")).toContain("Northfield");
    expect(humanHandoffReply("Northfield", "es")).toMatch(/^Entendido/);
    for (const lang of ["fr", "es", "pt", "it"] as const) {
      expect(humanHandoffReply("X", lang)).not.toMatch(/\u2014|\b(ia|ai|bot|robot|robô)\b/i);
    }
  });
});

describe("withAutomatedNotice", () => {
  it("adds the line once, whatever the clinic wrote", () => {
    const once = withAutomatedNotice("Hi, this is Northfield. How can we help? ");
    expect(once).toBe(`Hi, this is Northfield. How can we help? ${AUTOMATED_NOTICE}`);
    expect(withAutomatedNotice(once)).toBe(once);
  });
});
