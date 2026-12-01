// Website contact form: validation and the email body. Pure functions so the
// rules are tested; the API route (src/app/api/contact/route.ts) does the I/O.
import { isValidEmail, normalizePhone, sanitizeText } from "@/lib/validation";

export const CONTACT_TOPICS = [
  "Starting a pilot",
  "Pricing",
  "Privacy and patient data",
  "Phone setup and forwarding",
  "Something else",
] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export interface ContactSubmission {
  name: string;
  email: string;
  clinic: string;
  phone: string | null;
  topic: ContactTopic;
  message: string;
}

export const CONTACT_LIMITS = { name: 120, clinic: 120, message: 3000, minMessage: 5 } as const;

export type ContactResult =
  | { ok: true; value: ContactSubmission }
  | { ok: false; error: string; field?: keyof ContactSubmission };

export function parseContact(raw: Record<string, unknown>): ContactResult {
  const name = sanitizeText(raw.name, CONTACT_LIMITS.name);
  const email = sanitizeText(raw.email, 254).toLowerCase();
  const clinic = sanitizeText(raw.clinic, CONTACT_LIMITS.clinic);
  const phoneRaw = sanitizeText(raw.phone, 40);
  const message = sanitizeText(raw.message, CONTACT_LIMITS.message);
  const topic = (CONTACT_TOPICS as readonly string[]).includes(String(raw.topic))
    ? (raw.topic as ContactTopic)
    : "Something else";

  if (!name) return { ok: false, error: "Please enter your name.", field: "name" };
  if (!isValidEmail(email))
    return { ok: false, error: "Please enter a valid email address.", field: "email" };
  if (message.length < CONTACT_LIMITS.minMessage)
    return { ok: false, error: "Please write a short message.", field: "message" };
  let phone: string | null = null;
  if (phoneRaw) {
    phone = normalizePhone(phoneRaw);
    if (!phone) return { ok: false, error: "That phone number doesn't look right.", field: "phone" };
  }
  return { ok: true, value: { name, email, clinic, phone, topic, message } };
}

export function contactEmail(s: ContactSubmission): { subject: string; text: string } {
  const subject = `Website question: ${s.topic}${s.clinic ? ` (${s.clinic})` : ""}`;
  const text = [
    `Name: ${s.name}`,
    `Email: ${s.email}`,
    `Clinic: ${s.clinic || "not given"}`,
    `Phone: ${s.phone || "not given"}`,
    `Topic: ${s.topic}`,
    "",
    s.message,
    "",
    "Sent from the contact form on catchlineservices.com. Reply to this email to answer them.",
  ].join("\n");
  return { subject, text };
}
