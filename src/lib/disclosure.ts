// =====================================================================
// "Ask for a person" handoff
//
// Owner decision (2026-12-03): the texts no longer announce that an
// assistant is replying. Two rules stay fixed:
//   1. The assistant never claims to be a person or uses a human name.
//   2. Anyone who asks for a person, or asks whether they are talking to a
//      person or a bot, is handed to the team at once (no answer either way).
// =====================================================================

// A reply that is only a request for a person (punctuation allowed)...
export const HUMAN_WORDS = /^\s*(human|person|a person|real person|agent|staff|someone real)[\s.!?]*$/i;
// ...or a plain-language ask: "can I talk to a person", "I want a human",
// "is this a real person?", "are you a bot?", "is this automated?".
const HUMAN_PHRASES = new RegExp(
  [
    String.raw`\b(talk|speak|chat|text)\s+(to|with)\s+(a\s+|an\s+|the\s+|someone\s+)?(real\s+)?(human|person|someone|somebody|staff|receptionist|front desk)\b`,
    String.raw`\b(want|need)\s+(a\s+)?(real\s+)?(human|person)\b`,
    String.raw`\breal\s+person\b`,
    String.raw`\b(are\s+you|is\s+this|am\s+i\s+(talking|texting|chatting)\s+(to|with))\s+(a\s+|an\s+)?(bot|robot|ai|a\.i\.|automated|machine|computer|human|person|real)\b`,
  ].join("|"),
  "i",
);

export function wantsHuman(body: string): boolean {
  return HUMAN_WORDS.test(body) || HUMAN_PHRASES.test(body);
}

export function humanHandoffReply(clinicName: string): string {
  return `Got it. Someone from ${clinicName} will text or call you back.`;
}
