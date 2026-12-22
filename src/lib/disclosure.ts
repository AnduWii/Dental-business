// =====================================================================
// Automated-replies line and "ask for a person" handoff
//
// Owner decision (2026-12-22, replacing 2026-12-03): the first text says the
// replies are automated. Two rules stay fixed:
//   1. The assistant never claims to be a person or uses a human name.
//   2. Anyone who asks for a person, or asks whether they are talking to a
//      person or a bot, is handed to the team at once (no answer either way).
// =====================================================================

export const AUTOMATED_NOTICE =
  "You're texting with an automated assistant. Our team can step in at any time.";

// Adds the line unless the message already has it, so a clinic's own wording
// can't leave it out.
export function withAutomatedNotice(body: string): string {
  const text = body.trim();
  return text.includes(AUTOMATED_NOTICE) ? text : `${text} ${AUTOMATED_NOTICE}`.trim();
}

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

// The same asks in the most common other languages texted in Ontario.
// The AI replies in the caller's language; this keeps the handoff working
// in those languages too (and in the scripted fallback).
const OTHER_LANGUAGES: Record<Exclude<HandoffLanguage, "en">, RegExp> = {
  // No \b next to accented letters: JS treats them as non-word characters.
  fr: /\b(parler|discuter)\s+(à|a|avec)\s+(une?\s+)?(vraie?\s+)?(personne|humain|quelqu'?un|employ)|(êtes|etes)[-\s]vous\s+(un\s+|une\s+)?(robot|bot|humain|personne|ia)|\bvraie\s+personne/i,
  es: /\bhablar\s+con\s+(una\s+|un\s+)?(persona|humano|alguien|empleado)|\b(eres|es)\s+(un\s+|una\s+)?(robot|bot|humano|persona|ia)\b|\bpersona\s+real\b/i,
  pt: /\bfalar\s+com\s+(uma\s+|um\s+)?(pessoa|humano|algu|atendente)|(^|\s)(é|e|voc[êe]\s+é)\s+(um\s+)?(rob[ôo]|bot|humano)|\bpessoa\s+real\b/i,
  it: /\bparlare\s+con\s+(una\s+|un\s+)?(persona|umano|qualcuno|operatore)|\bsei\s+(un\s+)?(robot|bot|umano)\b|\bpersona\s+vera\b/i,
};

export type HandoffLanguage = "en" | "fr" | "es" | "pt" | "it";

// Which language the ask was in, or null if it isn't a handoff ask.
export function handoffLanguage(body: string): HandoffLanguage | null {
  if (HUMAN_WORDS.test(body) || HUMAN_PHRASES.test(body)) return "en";
  for (const [lang, re] of Object.entries(OTHER_LANGUAGES)) {
    if (re.test(body)) return lang as HandoffLanguage;
  }
  return null;
}

export function wantsHuman(body: string): boolean {
  return handoffLanguage(body) !== null;
}

export function humanHandoffReply(clinicName: string, lang: HandoffLanguage = "en"): string {
  switch (lang) {
    case "fr":
      return `C'est noté. Quelqu'un de ${clinicName} vous écrira ou vous appellera.`;
    case "es":
      return `Entendido. Alguien de ${clinicName} le escribirá o le llamará.`;
    case "pt":
      return `Entendido. Alguém da ${clinicName} vai mandar mensagem ou ligar para você.`;
    case "it":
      return `Ricevuto. Qualcuno di ${clinicName} le scriverà o la chiamerà.`;
    default:
      return `Got it. Someone from ${clinicName} will text or call you back.`;
  }
}
