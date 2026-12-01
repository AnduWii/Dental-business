// =====================================================================
// "Ask for a person" handoff
//
// The automated first-text notice ("This is an automated text assistant.")
// was removed at the owner's request on 2026-12-01. A patient who asks for a
// person in plain words is still handed to staff (RCDSO AI guidance rec 14).
// =====================================================================

// A plain-language ask for a person: "can I talk to a person", "speak with
// someone real", "I want a human", "is this a real person?". There is no
// "reply HUMAN" keyword (removed at the owner's request, 2026-12-01).
const HUMAN_PHRASES =
  /\b(talk|speak|chat|text)\s+(to|with)\s+(a\s+|an\s+|the\s+|someone\s+)?(real\s+)?(human|person|someone|somebody|staff|receptionist|front desk)\b|\b(want|need)\s+(a\s+)?(real\s+)?(human|person)\b|\breal\s+person\b/i;

export function wantsHuman(body: string): boolean {
  return HUMAN_PHRASES.test(body);
}

export function humanHandoffReply(clinicName: string): string {
  return `Got it. Someone from ${clinicName} will text or call you back.`;
}
