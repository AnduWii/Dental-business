// =====================================================================
// AI disclosure + "ask for a person" opt-out
//
// RCDSO's AI in Dentistry guidance (effective 2025-09-18, recommendation 11)
// says to tell people when they are talking to AI rather than a person, and
// recommendation 14 says to accommodate patients who want no AI. So whenever
// the automated intake is on, the first text says so and offers a way out.
// =====================================================================

export const AI_DISCLOSURE = "This is an automated text assistant.";

// A plain-language ask for a person: "can I talk to a person", "speak with
// someone real", "I want a human", "is this a real person?". There is no
// "reply HUMAN" keyword (removed at the owner's request, 2026-12-01).
const HUMAN_PHRASES =
  /\b(talk|speak|chat|text)\s+(to|with)\s+(a\s+|an\s+|the\s+|someone\s+)?(real\s+)?(human|person|someone|somebody|staff|receptionist|front desk)\b|\b(want|need)\s+(a\s+)?(real\s+)?(human|person)\b|\breal\s+person\b/i;

export function wantsHuman(body: string): boolean {
  return HUMAN_PHRASES.test(body);
}

// Append the disclosure to the clinic's first text-back when the AI intake is
// on. Skipped if the clinic's own message already discloses it.
export function withDisclosure(text: string, aiEnabled: boolean): string {
  const t = text.trim();
  if (!aiEnabled || /automated/i.test(t)) return t;
  return `${t} ${AI_DISCLOSURE}`;
}

export function humanHandoffReply(clinicName: string): string {
  return `Got it. Someone from ${clinicName} will text or call you back.`;
}
