// =====================================================================
// AI intake engine
//
// One narrow job: hold a short, friendly SMS conversation that captures
//   1. the caller's name
//   2. the reason for calling
//   3. how urgent it is
//   4. whether they want to book
// ...then hand off to the human front desk. This is NOT an AI receptionist:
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
  };
  // Present only when the clinic has appointment requests turned on.
  booking?: {
    slots: Slot[]; // open times the AI may offer (nothing else)
    pendingLabel: string | null; // a request already waiting on the clinic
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
    intake_complete: boolean;
    email: string | null; // newly given email, validated
    requested_slot: string | null; // ISO start picked from booking.slots, validated
    decline_offer: boolean; // said no to a freed time we offered them
  };
  emergency: boolean;
}

const URGENCY_VALUES: UrgencyLevel[] = ["unknown", "low", "medium", "high", "emergency"];
const INTENT_VALUES: BookingIntent[] = [
  "unknown",
  "new_patient",
  "existing_patient",
  "reschedule",
  "question",
  "not_interested",
];

// Safety net: flag obvious dental emergencies regardless of what the model says.
const EMERGENCY_PATTERNS =
  /(can'?t breathe|cannot breathe|trouble breathing|swelling.*(throat|eye|breath|swallow)|knocked out|knocked-out|severe bleeding|won'?t stop bleeding|broke my jaw|broken jaw|face is swollen|unconscious|passed out)/i;

function detectEmergencyText(text: string): boolean {
  return EMERGENCY_PATTERNS.test(text);
}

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

function bookingRules(booking: NonNullable<IntakeContext["booking"]>): string[] {
  const lines = [
    ``,
    `APPOINTMENT REQUESTS (this clinic lets you take requests):`,
    `- If they want an appointment, ask what day and time suits them, then offer up to 3 times`,
    `  from AVAILABLE TIMES below that best match. Never offer or accept a time not on the list.`,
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
  lines.push(``, `AVAILABLE TIMES (label = ISO value):`);
  if (booking.slots.length === 0) lines.push(`(none in the next week)`);
  for (const s of booking.slots) lines.push(`- ${s.label} = ${s.iso}`);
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
    `Then tell them a team member will text or call them back shortly.`,
    ``,
    `RULES:`,
    `- You are texting. Keep every reply short (1-2 sentences), friendly and natural.`,
    `- You are an automated text assistant, not a receptionist. Never claim to be a person, and never`,
    `  say you answered or took their call. If asked, say you're an automated text assistant and`,
    `  a team member will follow up. Patients can reply HUMAN at any time to reach the team.`,
    `- Ask ONE thing at a time. Don't interrogate.`,
    `- NEVER give medical or dental advice, diagnose, or suggest treatment.`,
    booking
      ? `- NEVER quote prices. NEVER confirm an appointment; only the clinic can (see below).`
      : `- NEVER quote prices and NEVER confirm a specific appointment date or time. The front desk does that.`,
    `- If it sounds like a real emergency (severe bleeding that won't stop, facial swelling`,
    `  affecting breathing or swallowing, trauma, a knocked-out tooth, loss of consciousness),`,
    `  tell them to call 911 or go to the nearest emergency room now, and say you're alerting`,
    `  the clinic immediately. Set urgency_level to "emergency".`,
    `- Once you have name + reason + urgency + booking intent, set intake_complete to true and`,
    `  send a brief closing message ("Thanks {name}, someone from our team will text or call`,
    `  you back shortly to get you booked in.").`,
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
  intake_complete: "boolean, true once name, reason, urgency and booking intent are known",
  email: "string or null, an email address the patient just gave",
  requested_slot: "string or null, the exact ISO value of the available time they picked",
  decline_offer: "boolean, true only if they turned down a freed time we offered them",
};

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

  return {
    reply: String(raw?.reply || "").trim() ||
      "Thanks for your message, someone from our team will get back to you shortly.",
    fields: {
      caller_name: raw?.caller_name ?? ctx.current.caller_name,
      reason: raw?.reason ?? ctx.current.reason,
      urgency_level: emergency ? "emergency" : urgency,
      booking_intent: intent,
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
function runFallback(ctx: IntakeContext): IntakeResult {
  const { current, history } = ctx;
  const lastPatient = [...history].reverse().find((t) => t.role === "patient");
  const lastText = lastPatient?.body?.trim() || "";
  const emergency = detectEmergencyText(lastText) || current.urgency_level === "emergency";

  const fields = { ...current };

  // Naive capture: first patient message after we asked their name = name.
  const askedName = history.some(
    (t) => t.role === "assistant" && /your name|who do we have/i.test(t.body),
  );
  const askedReason = history.some(
    (t) => t.role === "assistant" && /what can we help|reason|calling about/i.test(t.body),
  );

  let caller_name = fields.caller_name;
  let reason = fields.reason;
  if (!caller_name && askedName && lastText && history.length >= 2) caller_name = extractName(lastText);
  else if (!reason && askedReason && lastText) reason = lastText.slice(0, 280);

  if (emergency) {
    return {
      reply:
        "This sounds urgent. If it's a medical emergency please call 911 or go to the nearest " +
        "emergency room now. I'm alerting our team right away.",
      fields: {
        ...fields,
        caller_name,
        reason,
        urgency_level: "emergency",
        intake_complete: true,
        email: null,
        requested_slot: null,
        decline_offer: false,
      },
      emergency: true,
    };
  }

  let reply: string;
  let intake_complete = false;
  if (!caller_name) {
    reply = `Thanks for getting back to us! Who do we have the pleasure of texting with?`;
  } else if (!reason) {
    reply = `Thanks, ${caller_name}! What can we help you with today?`;
  } else if (current.booking_intent === "unknown") {
    reply = `Got it. Would you like us to book you an appointment? (yes / no)`;
    if (/\b(yes|yeah|yep|book|appointment|sure)\b/i.test(lastText))
      fields.booking_intent = "new_patient";
    else if (/\b(no|not|just|question)\b/i.test(lastText)) fields.booking_intent = "question";
  } else {
    reply = `Perfect, thanks, ${caller_name}. Someone from our team will text or call you back shortly to help.`;
    intake_complete = true;
  }

  return {
    reply,
    fields: {
      ...fields,
      caller_name,
      reason,
      intake_complete,
      email: null,
      requested_slot: null,
      decline_offer: false,
    },
    emergency: false,
  };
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
