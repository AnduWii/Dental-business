// =====================================================================
// AI disclosure + "reply HUMAN" opt-out
//
// RCDSO's AI in Dentistry guidance (effective 2025-09-18, recommendation 11)
// says to tell people when they are talking to AI rather than a person, and
// recommendation 14 says to accommodate patients who want no AI. So whenever
// the automated intake is on, the first text says so and offers a way out.
// =====================================================================

export const AI_DISCLOSURE =
  "This is an automated text assistant. Reply HUMAN anytime to reach our team.";

// A reply that is only a request for a person (punctuation allowed).
export const HUMAN_WORDS = /^\s*(human|person|a person|real person|agent|staff|someone real)[\s.!]*$/i;

export function wantsHuman(body: string): boolean {
  return HUMAN_WORDS.test(body);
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
