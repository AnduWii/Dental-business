// =====================================================================
// AI intake engine
//
// One narrow job: hold a short, friendly SMS conversation that captures
//   1. the caller's name
//   2. the reason for calling
//   3. how urgent it is
//   4. whether they want to book
//   5. if they want to book, the day and time they'd prefer (a preference
//      only; a staff member offers and confirms the real slot)
// ...in whatever language the caller writes in, then hand off to the human front desk. This is NOT an AI receptionist:
// it never books, never quotes prices, never gives clinical advice.
//
// It is provider-agnostic (OpenAI by default, Anthropic optional) and
// degrades to a deterministic scripted flow when no API key is configured
// or the LLM call fails, so the product keeps working no matter what.
// =====================================================================
import { env } from "@/lib/env";
import { fetchWithTimeout, withRetry } from "@/lib/retry";
import type { BookingIntent, UrgencyLevel } from "@/lib/types";
import type { Slot } from "@/lib/booking";
import { isValidEmail } from "@/lib/validation";
import { MAX_SMS_LENGTH } from "@/lib/constants";

export interface IntakeTurn {
  role: "patient" | "assistant";
  body: string;
}

export interface IntakeContext {
  clinicName: string;
  history: IntakeTurn[];
  current: {
    caller_name: string | null;
    reason: string | null;
    urgency_level: UrgencyLevel;
    booking_intent: BookingIntent;
    // Optional so callers that predate migration 0006 still type-check.
    preferred_time?: string | null;
  };
  // Present only when the clinic has appointment requests turned on.
  booking?: {
    slots: Slot[]; // open times the AI may offer (nothing else)
    pendingLabel: string | null; // a request already waiting on the clinic
    confirmedLabel?: string | null; // an appointment the clinic already confirmed
    hasEmail: boolean; // patient already gave an email
    requestedByOthers?: Slot[]; // reserved first by someone else (waitlist if picked)
    offeredLabel?: string | null; // a waitlisted time that just opened up for them
  };
}

export interface IntakeResult {
  reply: string;
  fields: {
    caller_name: string | null;
    reason: string | null;
    urgency_level: UrgencyLevel;
    booking_intent: BookingIntent;
    preferred_time: string | null;
    intake_complete: boolean;
    email: string | null; // newly given email, validated
    requested_slot: string | null; // ISO start picked from booking.slots, validated
    decline_offer: boolean; // said no to a freed time we offered them
  };
  emergency: boolean;
}

const URGENCY_VALUES: UrgencyLevel[] = ["unknown", "low", "medium", "high", "emergency"];
// Intents where the caller wants an appointment, so we ask when suits them.
const BOOKING_INTENTS: BookingIntent[] = ["new_patient", "existing_patient", "reschedule"];
export function wantsBooking(intent: BookingIntent): boolean {
  return BOOKING_INTENTS.includes(intent);
}

const INTENT_VALUES: BookingIntent[] = [
  "unknown",
  "new_patient",
  "existing_patient",
  "reschedule",
  "question",
  "not_interested",
];

// Safety net: flag obvious emergencies (medical, dental, or danger in a home)
// regardless of what the model says.
const EMERGENCY_PATTERNS =
  /(can'?t breathe|cannot breathe|trouble breathing|swelling.*(throat|eye|breath|swallow)|knocked out|knocked-out|severe bleeding|won'?t stop bleeding|broke my jaw|broken jaw|face is swollen|unconscious|passed out|not breathing|chest pain|heart attack|having a stroke|seizure|overdose|(smell|smells like|smelling) gas|gas leak|carbon monoxide|(house|kitchen|building|furnace|panel) is on fire)/i;

export function detectEmergencyText(text: string): boolean {
  return EMERGENCY_PATTERNS.test(text);
}

// Sent when a caller describes an emergency and no better 911 instruction is
// already in the reply.
export const EMERGENCY_REPLY =
  "This sounds urgent. If anyone is in danger or it's a medical emergency, please call 911 or go " +
  "to the nearest emergency room now. I'm alerting our team right away.";

// Pull a plausible name out of a free-text reply ("thanks, I'm Andrew" ->
// "Andrew"). Used by the scripted fallback only; the LLM path extracts names
// itself. Returns null when the text doesn't look like it contains a name,
// so the script re-asks instead of storing garbage.
export function extractName(text: string): string | null {
  let t = text.trim();
  // Drop leading pleasantries.
  t = t.replace(/^(thanks|thank you|thx|hi|hey|hello|good (morning|afternoon|evening))[,.!\s]*/i, "");
  // Prefer whatever follows an introduction phrase.
  const intro = t.match(/(?:i'?m|it'?s|this is|my name'?s|my name is|call me|name is)\s+(.+)/i);
  if (intro) t = intro[1];
  // Keep word characters only, then cap at three words (first, middle, last).
  t = t.replace(/[^a-z' -]/gi, " ").replace(/\s+/g, " ").trim();
  if (!t) return null;
  const words = t.split(" ").slice(0, 3);
  // Obvious non-names mean the patient answered something else; don't capture.
  if (/^(yes|yeah|yep|no|nope|ok|okay|sure|thanks|please)$/i.test(words[0])) return null;
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ").slice(0, 60) || null;
}

export function bookingRules(booking: NonNullable<IntakeContext["booking"]>): string[] {
  const lines = [
    ``,
    `APPOINTMENT REQUESTS (this clinic lets you take requests):`,
    `- If they want an appointment, ask what day and time suits them, then offer up to 3 times`,
    `  from AVAILABLE TIMES below that best match. Never offer or accept a time not on the list.`,
    `  Morning means before 12 PM, afternoon 12 PM to 5 PM, evening after 5 PM.`,
    `- If they ask for other, later or earlier times, or another day, read the WHOLE list again`,
    `  and offer the next best matches you have not offered yet (for "later", times after the`,
    `  ones you offered on that day, then the next days). Only say nothing else is open when no`,
    `  listed time fits what they asked for. Never call a time the latest if a later one is listed.`,
    `- When they pick one, set requested_slot to that time's exact ISO value and tell them you've`,
    `  sent the request to the clinic and it is NOT booked until the clinic confirms it by text.`,
    `  Never say an appointment is booked or confirmed.`,
    `- If nothing on the list works, say a team member will follow up to find a time.`,
    `- Otherwise leave requested_slot null.`,
  ];
  if (!booking.hasEmail) {
    lines.push(
      `- After a time is requested, ask once if they'd also like the confirmation and future`,
      `  updates by email. If they give an email address, set email to it. Otherwise email is null.`,
    );
  } else {
    lines.push(`- We already have their email. Set email to null unless they give a new one.`);
  }
  if (booking.confirmedLabel) {
    lines.push(
      `- The clinic already CONFIRMED their appointment for ${booking.confirmedLabel}. If they want to`,
      `  change it, offer times from AVAILABLE TIMES that match what they ask for (that confirmed`,
      `  time itself is not on the list). When they pick one, set requested_slot to it and tell them`,
      `  you've sent the change to the clinic, their ${booking.confirmedLabel} appointment stays as it`,
      `  is until the clinic confirms the new time by text. If they want to cancel, tell them you've`,
      `  let the team know and they will confirm the cancellation. Never say it is changed or canceled.`,
    );
  }
  if (booking.pendingLabel) {
    lines.push(
      `- They already have a request for ${booking.pendingLabel} waiting on the clinic. Only set`,
      `  requested_slot if they clearly want a different time.`,
    );
  }
  if (booking.offeredLabel) {
    lines.push(
      `- We just told them ${booking.offeredLabel} opened up. If they say yes, set requested_slot to`,
      `  that time's ISO value from AVAILABLE TIMES. Set decline_offer to true ONLY when, reading the`,
      `  whole conversation, their latest message is clearly turning down that offered time (for`,
      `  example the offer was the last thing asked and they said no, or they said they don't want`,
      `  that time anymore). A "no" to anything else (email, another question) is NOT a decline.`,
      `  If unsure, ask them to confirm whether they still want ${booking.offeredLabel}. When they`,
      `  do decline, thank them and ask if another time would work.`,
    );
  }
  lines.push(``, `AVAILABLE TIMES, every open time for the next week, grouped by day (time = ISO value):`);
  if (booking.slots.length === 0) lines.push(`(none in the next week)`);
  let day = "";
  for (const s of booking.slots) {
    // Labels look like "Fri, Dec 18, 2:30 PM": the day is everything before the last comma.
    const cut = s.label.lastIndexOf(", ");
    const slotDay = cut > 0 ? s.label.slice(0, cut) : s.label;
    const time = cut > 0 ? s.label.slice(cut + 2) : s.label;
    if (slotDay !== day) {
      day = slotDay;
      lines.push(`${day}:`);
    }
    lines.push(`- ${time} = ${s.iso}`);
  }
  const others = booking.requestedByOthers ?? [];
  if (others.length) {
    lines.push(
      ``,
      `ALREADY REQUESTED BY ANOTHER PATIENT (never offer these; if the patient specifically asks`,
      `for one, set requested_slot to its ISO value and the system will handle it):`,
    );
    for (const s of others) lines.push(`- ${s.label} = ${s.iso}`);
  }
  return lines;
}

function systemPrompt(clinicName: string, booking?: IntakeContext["booking"]): string {
  return [
    `You are the text-message intake assistant for ${clinicName}, a dental clinic.`,
    `A patient just called and no one could pick up, so you're texting them back.`,
    ``,
    `YOUR ONLY GOAL is to collect, conversationally and warmly:`,
    `  1. the caller's name`,
    `  2. the reason they're calling`,
    `  3. how urgent it is`,
    `  4. whether they'd like to book an appointment`,
    `  5. if they want to book: what day and time would suit them best`,
    `Then tell them a team member will text or call them back shortly.`,
    ``,
    `LANGUAGE:`,
    `- Always reply in the language the caller writes in (for example French, Spanish, Portuguese,`,
    `  Italian, German, Polish, Russian, Ukrainian, Punjabi, Hindi, Urdu, Gujarati, Tamil, Bengali,`,
    `  Mandarin, Cantonese, Tagalog, Vietnamese, Korean, Japanese, Arabic, Persian, Turkish, Greek).`,
    `  If they switch languages, switch with them. Match their script (e.g. Punjabi in Gurmukhi,`,
    `  Chinese in the characters they use). If a message is too short to tell, keep the language`,
    `  of the conversation so far, otherwise English.`,
    `- Use the same tone and rules in every language: short, warm, plain, no em dashes.`,
    `- The stored fields (caller_name, reason, preferred_time) are read by the team, so write reason`,
    `  and preferred_time in ENGLISH no matter what language the caller uses. Keep caller_name as`,
    `  they wrote it.`,
    ``,
    `RULES:`,
    `- You are texting. Keep every reply short (1-2 sentences), friendly and natural.`,
    `- Do not describe yourself or say what you are. Never claim to be a person or a staff member,`,
    `  and never give yourself a name. If asked who or what you are, say a team member will text or call them shortly.`,
    `- Ask ONE thing at a time. Don't interrogate.`,
    `- NEVER give medical or dental advice, diagnose, or suggest treatment.`,
    ...(booking
      ? [
          `- NEVER quote prices. NEVER confirm an appointment; only the clinic can (see APPOINTMENT`,
          `  REQUESTS below). Only offer times from AVAILABLE TIMES.`,
        ]
      : [
          `- NEVER quote prices and NEVER confirm, offer or suggest a specific appointment date or time.`,
          `  The front desk does that.`,
        ]),
    `- Once they say they want to book, ask what day and time would work best for them, and say`,
    `  the team will confirm. Their answer is only a preference: do not say it is booked, held or`,
    `  available. Save it in preferred_time as a short English summary, for example`,
    `  "Today, afternoon", "Tue or Wed morning", "Weekdays after 5pm", "Any time". If they don't`,
    `  want to book, or it is an emergency, skip this question and leave preferred_time null.`,
    `- If it sounds like a real emergency (severe bleeding that won't stop, facial swelling`,
    `  affecting breathing or swallowing, trauma, a knocked-out tooth, loss of consciousness),`,
    `  tell them to call 911 or go to the nearest emergency room now, and say you're alerting`,
    `  the clinic immediately. Set urgency_level to "emergency".`,
    `- Once you have name + reason + urgency + booking intent (and, if they want to book, their`,
    `  preferred day and time), set intake_complete to true and send a brief closing message in`,
    `  their language ("Thanks {name}, someone from our team will text or call you back shortly`,
    `  to confirm a time.").`,
    `- Write plainly. Do not use em dashes; use commas, periods, or parentheses instead.`,
    `- Don't repeat questions you already have answers to.`,
    ...(booking
      ? bookingRules(booking)
      : [`- Always set email and requested_slot to null and decline_offer to false.`]),
  ].join("\n");
}

// JSON shape both providers must return.
const SCHEMA_FIELDS = {
  reply: "string, the text message to send back to the patient",
  caller_name: "string or null, the patient's name once known",
  reason: "string or null, short summary of why they're calling",
  urgency_level: `one of ${URGENCY_VALUES.join(", ")}`,
  booking_intent: `one of ${INTENT_VALUES.join(", ")}`,
  preferred_time: "string or null, the day and time they'd prefer, a short English summary",
  intake_complete: "boolean, true once name, reason, urgency, booking intent (and a preferred time if booking) are known",
  email: "string or null, an email address the patient just gave",
  requested_slot: "string or null, the exact ISO value of the available time they picked",
  decline_offer: "boolean, true only if they turned down a freed time we offered them",
};

// A preference, not a booking: keep it short and single-line for the banner.
function cleanTime(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").trim().slice(0, 80);
  return t || null;
}

function coerce(raw: any, ctx: IntakeContext): IntakeResult {
  const urgency: UrgencyLevel = URGENCY_VALUES.includes(raw?.urgency_level)
    ? raw.urgency_level
    : ctx.current.urgency_level;
  const intent: BookingIntent = INTENT_VALUES.includes(raw?.booking_intent)
    ? raw.booking_intent
    : ctx.current.booking_intent;

  const lastPatient = [...ctx.history].reverse().find((t) => t.role === "patient");
  const emergency =
    urgency === "emergency" ||
    (lastPatient ? detectEmergencyText(lastPatient.body) : false);

  let reply =
    String(raw?.reply || "").trim().slice(0, MAX_SMS_LENGTH) ||
    "Thanks for your message, someone from our team will get back to you shortly.";
  // The site and Terms say emergencies are told to call 911, so don't leave it
  // to the model.
  if (emergency && !/911/.test(reply)) reply = EMERGENCY_REPLY;

  return {
    reply,
    fields: {
      caller_name: raw?.caller_name ?? ctx.current.caller_name,
      reason: raw?.reason ?? ctx.current.reason,
      urgency_level: emergency ? "emergency" : urgency,
      booking_intent: intent,
      preferred_time: cleanTime(raw?.preferred_time) ?? ctx.current.preferred_time ?? null,
      intake_complete: Boolean(raw?.intake_complete),
      email: typeof raw?.email === "string" && isValidEmail(raw.email.trim()) ? raw.email.trim() : null,
      requested_slot:
        typeof raw?.requested_slot === "string" &&
        [...(ctx.booking?.slots ?? []), ...(ctx.booking?.requestedByOthers ?? [])].some(
          (s) => s.iso === raw.requested_slot,
        )
          ? raw.requested_slot
          : null,
      decline_offer: Boolean(ctx.booking?.offeredLabel) && raw?.decline_offer === true,
    },
    emergency,
  };
}

// ---------------------------------------------------------------------
// OpenAI (default), chat completions with strict structured output.
// ---------------------------------------------------------------------
async function runOpenAI(ctx: IntakeContext, key: string): Promise<IntakeResult> {
  const messages = [
    { role: "system", content: systemPrompt(ctx.clinicName, ctx.booking) },
    ...ctx.history.map((t) => ({
      role: t.role === "patient" ? "user" : "assistant",
      content: t.body,
    })),
  ];

  const res = await fetchWithTimeout("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: env.aiModel(),
      temperature: 0.3,
      messages,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "intake",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              reply: { type: "string" },
              caller_name: { type: ["string", "null"] },
              reason: { type: ["string", "null"] },
              urgency_level: { type: "string", enum: URGENCY_VALUES },
              booking_intent: { type: "string", enum: INTENT_VALUES },
              preferred_time: { type: ["string", "null"] },
              intake_complete: { type: "boolean" },
              email: { type: ["string", "null"] },
              requested_slot: { type: ["string", "null"] },
              decline_offer: { type: "boolean" },
            },
            required: [
              "reply",
              "caller_name",
              "reason",
              "urgency_level",
              "booking_intent",
              "preferred_time",
              "intake_complete",
              "email",
              "requested_slot",
              "decline_offer",
            ],
          },
        },
      },
    }),
  });

  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return coerce(JSON.parse(data.choices[0].message.content), ctx);
}

// ---------------------------------------------------------------------
// Anthropic (optional), tool use forces a structured result.
// ---------------------------------------------------------------------
async function runAnthropic(ctx: IntakeContext, key: string): Promise<IntakeResult> {
  const res = await fetchWithTimeout("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: env.aiModel(),
      max_tokens: 400,
      system: systemPrompt(ctx.clinicName, ctx.booking),
      messages: ctx.history.map((t) => ({
        role: t.role === "patient" ? "user" : "assistant",
        content: t.body,
      })),
      tool_choice: { type: "tool", name: "capture_intake" },
      tools: [
        {
          name: "capture_intake",
          description: "Record the intake reply and the fields captured so far.",
          input_schema: {
            type: "object",
            properties: {
              reply: { type: "string" },
              caller_name: { type: ["string", "null"] },
              reason: { type: ["string", "null"] },
              urgency_level: { type: "string", enum: URGENCY_VALUES },
              booking_intent: { type: "string", enum: INTENT_VALUES },
              preferred_time: { type: ["string", "null"] },
              intake_complete: { type: "boolean" },
              email: { type: ["string", "null"] },
              requested_slot: { type: ["string", "null"] },
              decline_offer: { type: "boolean" },
            },
            required: ["reply", "urgency_level", "booking_intent", "intake_complete"],
          },
        },
      ],
    }),
  });

  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const tool = (data.content || []).find((c: any) => c.type === "tool_use");
  return coerce(tool?.input ?? {}, ctx);
}

// ---------------------------------------------------------------------
// Deterministic fallback, no LLM. Asks for the next missing field.
// Guarantees the product works even with zero AI configured / API down.
// ---------------------------------------------------------------------
// The scripted fallback never takes appointment requests.
const NO_BOOKING = { email: null, requested_slot: null, decline_offer: false } as const;

function runFallback(ctx: IntakeContext): IntakeResult {
  const { current, history } = ctx;
  const lastPatient = [...history].reverse().find((t) => t.role === "patient");
  const lastText = lastPatient?.body?.trim() || "";
  const emergency = detectEmergencyText(lastText) || current.urgency_level === "emergency";

  const asked = (re: RegExp) => history.some((t) => t.role === "assistant" && re.test(t.body));
  const askedName = asked(/your name|who do we have/i);
  const askedReason = asked(/what can we help|reason|calling about/i);
  const askedBooking = asked(/like us to book/i);
  const askedTime = asked(/day and time/i);

  let caller_name = current.caller_name;
  let reason = current.reason;
  let booking_intent = current.booking_intent;
  let preferred_time = current.preferred_time ?? null;

  // Each inbound text answers exactly one question: the one we asked last.
  if (!caller_name && askedName && lastText && history.length >= 2) {
    caller_name = extractName(lastText);
  } else if (caller_name && !reason && askedReason && lastText) {
    reason = lastText.slice(0, 280);
  } else if (caller_name && reason && booking_intent === "unknown" && askedBooking && lastText) {
    if (/\b(yes|yeah|yep|yup|book|appointment|sure|please)\b/i.test(lastText)) booking_intent = "new_patient";
    else if (/\b(no|nope|not|just|question)\b/i.test(lastText)) booking_intent = "question";
  } else if (wantsBooking(booking_intent) && !preferred_time && askedTime && lastText) {
    preferred_time = cleanTime(lastText);
  }

  const base = { ...current, caller_name, reason, booking_intent, preferred_time };

  if (emergency) {
    return {
      reply: EMERGENCY_REPLY,
      fields: { ...base, urgency_level: "emergency", intake_complete: true, ...NO_BOOKING },
      emergency: true,
    };
  }

  let reply: string;
  let intake_complete = false;
  if (!caller_name) {
    reply = `Thanks for getting back to us! Who do we have the pleasure of texting with?`;
  } else if (!reason) {
    reply = `Thanks, ${caller_name}! What can we help you with today?`;
  } else if (booking_intent === "unknown") {
    reply = `Got it. Would you like us to book you an appointment? (yes / no)`;
  } else if (wantsBooking(booking_intent) && !preferred_time) {
    reply = `Great. What day and time would work best for you? Our team will confirm the exact time.`;
  } else {
    reply = wantsBooking(booking_intent)
      ? `Perfect, thanks, ${caller_name}. Someone from our team will text or call you back shortly to confirm a time.`
      : `Perfect, thanks, ${caller_name}. Someone from our team will text or call you back shortly to help.`;
    intake_complete = true;
  }

  return { reply, fields: { ...base, intake_complete, ...NO_BOOKING }, emergency: false };
}

// ---------------------------------------------------------------------
// Public entry point.
// ---------------------------------------------------------------------
export async function runIntake(ctx: IntakeContext): Promise<IntakeResult> {
  const provider = env.aiProvider();
  try {
    if (provider === "openai") {
      const key = env.openaiKey();
      if (key) return await withRetry(() => runOpenAI(ctx, key), { retries: 1 });
    } else if (provider === "anthropic") {
      const key = env.anthropicKey();
      if (key) return await withRetry(() => runAnthropic(ctx, key), { retries: 1 });
    }
  } catch (err) {
    console.error("[intake] LLM call failed, using fallback:", err);
  }
  return runFallback(ctx);
}
