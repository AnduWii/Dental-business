// =====================================================================
// POST /api/twilio/sms
//
// Fires on every inbound text from a patient. We store it, and, unless a
// human has taken over, run the AI intake, reply, capture the lead, and
// page the clinic when there's something worth acting on.
// =====================================================================
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendSms, validateTwilioSignature, EMPTY_TWIML } from "@/lib/twilio";
import { detectEmergencyText, EMERGENCY_REPLY, runIntake, type IntakeTurn } from "@/lib/ai/intake";
import { notifyClinic } from "@/lib/notify";
import { AUTOMATED_NOTICE, handoffLanguage, humanHandoffReply, withAutomatedNotice } from "@/lib/disclosure";
import { FIRST_REPLY_TITLE } from "@/lib/alert-level";
import { autoReplyLimitReached, LIMIT_HOLDING_REPLY } from "@/lib/ratelimit";
import { sanitizeText, LIMITS } from "@/lib/validation";
import { isStartRequest, isStopRequest } from "@/lib/optout";
import { env } from "@/lib/env";
import { loadBookingContext } from "@/lib/availability";
import { formatSlot, waitlistedText } from "@/lib/booking";
import { shouldResumeAutopilot } from "@/lib/autopilot";
import { clearOwnWaitlist, joinWaitlist, releaseSlot } from "@/lib/waitlist";
import { leadSummary } from "@/lib/summary";
import type { Clinic, Conversation, Message } from "@/lib/types";

export const dynamic = "force-dynamic";

const xml = (body: string) =>
  new NextResponse(body, { headers: { "Content-Type": "text/xml" } });

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const params: Record<string, string> = {};
  form.forEach((v, k) => (params[k] = typeof v === "string" ? v : ""));

  const url = `${env.appUrl()}/api/twilio/sms`;
  const valid = validateTwilioSignature(req.headers.get("x-twilio-signature"), url, params);
  if (!valid && process.env.NODE_ENV === "production") {
    return new NextResponse("Invalid signature", { status: 403 });
  }

  const from = params.From; // patient
  const to = params.To; // clinic Catchline number
  const body = sanitizeText(params.Body, LIMITS.smsBody);
  const messageSid = params.MessageSid || params.SmsSid || null;

  const admin = createAdminClient();

  const { data: clinic } = await admin
    .from("clinics")
    .select("*")
    .eq("twilio_number", to)
    .maybeSingle<Clinic>();
  if (!clinic) return xml(EMPTY_TWIML);

  // --- patient ---
  const { data: patient } = await admin
    .from("patients")
    .upsert(
      { clinic_id: clinic.id, phone: from, last_contact_at: new Date().toISOString() },
      { onConflict: "clinic_id,phone" },
    )
    .select("*")
    .single();

  // --- opt-out / opt-in handling (CASL / TCPA compliance) ---
  if (isStopRequest(body) || (params.OptOutType || "").toUpperCase() === "STOP") {
    await admin.from("patients").update({ opted_out: true }).eq("id", patient!.id);
    return xml(EMPTY_TWIML); // Twilio sends the compliance confirmation itself
  }
  let optedOut = Boolean(patient!.opted_out);
  if (optedOut && isStartRequest(body)) {
    await admin.from("patients").update({ opted_out: false }).eq("id", patient!.id);
    optedOut = false;
  }

  // --- find or open a conversation ---
  let conversation: Conversation;
  const { data: openConvo } = await admin
    .from("conversations")
    .select("*")
    .eq("clinic_id", clinic.id)
    .eq("patient_id", patient!.id)
    .in("status", ["active", "needs_attention", "handled"])
    .order("last_message_at", { ascending: false })
    .limit(1)
    .maybeSingle<Conversation>();

  if (openConvo) {
    conversation = openConvo;
    // Staff took this thread over a while ago and it has gone quiet: the
    // patient is back, so autopilot answers again (src/lib/autopilot.ts).
    if (shouldResumeAutopilot(openConvo, clinic.ai_enabled)) {
      await admin
        .from("conversations")
        .update({ mode: "ai", status: "active" })
        .eq("id", openConvo.id);
      conversation = { ...openConvo, mode: "ai", status: "active" };
    }
  } else {
    const { data: created } = await admin
      .from("conversations")
      .insert({
        clinic_id: clinic.id,
        patient_id: patient!.id,
        status: "active",
        mode: clinic.ai_enabled ? "ai" : "human",
      })
      .select("*")
      .single<Conversation>();
    conversation = created!;
  }

  // --- store inbound message (dedupe on Twilio SID) ---
  const { error: insertErr } = await admin.from("messages").insert({
    clinic_id: clinic.id,
    conversation_id: conversation.id,
    direction: "inbound",
    sender: "patient",
    body,
    twilio_sid: messageSid,
    status: "received",
  });
  // Unique violation => Twilio retried a delivered webhook; stop here.
  if (insertErr && insertErr.code === "23505") return xml(EMPTY_TWIML);

  // Is this the caller's first text in this conversation? That one gets the
  // loud "new lead" ring on every dashboard and device; later texts don't.
  const { count: inboundCount } = await admin
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("conversation_id", conversation.id)
    .eq("direction", "inbound");
  const isFirstReply = inboundCount === 1;
  const who = conversation.caller_name || patient!.name || from;
  const emergencyText = detectEmergencyText(body);

  // --- opted out and still writing: staff see it, but we send nothing ---
  if (optedOut) {
    await admin
      .from("conversations")
      .update({ status: "needs_attention" })
      .eq("id", conversation.id);
    await notifyClinic({
      clinic,
      conversationId: conversation.id,
      type: emergencyText ? "emergency" : "new_message",
      title: emergencyText ? "Possible emergency" : "Message from an opted-out caller",
      body: `${who}: ${body.slice(0, 140)} (Opted out of texts, so please call them.)`,
    });
    return xml(EMPTY_TWIML);
  }

  // --- if a human took over, just page them; never auto-reply ---
  if (conversation.mode === "human" || !clinic.ai_enabled) {
    await admin
      .from("conversations")
      .update({ status: "needs_attention" })
      .eq("id", conversation.id);
    await notifyClinic({
      clinic,
      conversationId: conversation.id,
      type: emergencyText ? "emergency" : isFirstReply ? "new_lead" : "new_message",
      title: emergencyText
        ? "Possible emergency"
        : isFirstReply
          ? FIRST_REPLY_TITLE
          : "New patient reply",
      body: `${who}: ${body.slice(0, 140)}`,
    });
    return xml(EMPTY_TWIML);
  }

  // --- patient asked for a person ("can I talk to someone?"): stop the AI, confirm,
  //     and page the front desk. RCDSO AI guidance, recommendation 14. ---
  const handoffLang = handoffLanguage(body);
  if (handoffLang) {
    await admin
      .from("conversations")
      .update({ status: "needs_attention", mode: "human" })
      .eq("id", conversation.id);
    // Asking for a person must not skip the 911 instruction.
    const reply = emergencyText ? EMERGENCY_REPLY : humanHandoffReply(clinic.name, handoffLang);
    try {
      const msg = await sendSms({
        to: from,
        from: clinic.twilio_number!,
        messagingServiceSid: clinic.twilio_messaging_service_sid || undefined,
        body: reply,
      });
      await admin.from("messages").insert({
        clinic_id: clinic.id,
        conversation_id: conversation.id,
        direction: "outbound",
        sender: "system",
        body: reply,
        twilio_sid: msg.sid,
        status: msg.status,
      });
    } catch (err) {
      console.error("[sms] handoff reply failed:", err);
    }
    await notifyClinic({
      clinic,
      conversationId: conversation.id,
      type: emergencyText ? "emergency" : isFirstReply ? "new_lead" : "new_message",
      title: emergencyText
        ? "Possible emergency"
        : isFirstReply
          ? FIRST_REPLY_TITLE
          : "Patient asked for a person",
      body: `${who} asked for a person. Please text or call them back.`,
    });
    return xml(EMPTY_TWIML);
  }

  // --- abuse / cost guard: if this thread has burned through the auto-reply
  //     budget, stop the AI and hand it to a human ---
  if (await autoReplyLimitReached(admin, conversation.id)) {
    await admin
      .from("conversations")
      .update({ status: "needs_attention", mode: "human" })
      .eq("id", conversation.id);
    const holding = emergencyText ? EMERGENCY_REPLY : LIMIT_HOLDING_REPLY;
    // One last holding text so the caller isn't left on read. The thread is in
    // human mode now, so this can't repeat.
    try {
      const msg = await sendSms({
        to: from,
        from: clinic.twilio_number!,
        messagingServiceSid: clinic.twilio_messaging_service_sid || undefined,
        body: holding,
      });
      await admin.from("messages").insert({
        clinic_id: clinic.id,
        conversation_id: conversation.id,
        direction: "outbound",
        sender: "system",
        body: holding,
        twilio_sid: msg.sid,
        status: msg.status,
      });
    } catch (err) {
      console.error("[sms] limit holding reply failed:", err);
    }
    await notifyClinic({
      clinic,
      conversationId: conversation.id,
      type: emergencyText ? "emergency" : "new_message",
      title: emergencyText ? "Possible emergency" : "Conversation needs a human",
      body: `Auto-reply limit reached for ${conversation.caller_name || from}. Please take over.`,
    });
    return xml(EMPTY_TWIML);
  }

  // --- AI autopilot: build history, run intake ---
  const { data: history } = await admin
    .from("messages")
    .select("direction, body")
    .eq("conversation_id", conversation.id)
    .order("created_at", { ascending: false })
    .limit(40);

  const turns: IntakeTurn[] = [...(history || [])].reverse().map((m: Pick<Message, "direction" | "body">) => ({
    role: m.direction === "inbound" ? "patient" : "assistant",
    body: m.body,
  }));

  // Appointment requests (only when the clinic turned them on).
  const booking = await loadBookingContext(admin, clinic, conversation.id);

  const result = await runIntake({
    clinicName: clinic.name,
    history: turns,
    booking: booking
      ? {
          slots: booking.slots,
          pendingLabel: booking.pendingLabel,
          confirmedLabel: booking.confirmedLabel,
          hasEmail: Boolean(patient!.email),
          requestedByOthers: booking.requestedByOthers,
          offeredLabel: booking.offeredLabel,
        }
      : undefined,
    current: {
      caller_name: conversation.caller_name,
      reason: conversation.reason,
      urgency_level: conversation.urgency_level,
      booking_intent: conversation.booking_intent,
      // undefined until migration 0006 adds the column; intake treats it as null.
      preferred_time: conversation.preferred_time ?? null,
    },
  });

  // --- reserve the requested time as PENDING (staff approve it). First come,
  //     first served: a time someone else already reserved puts this patient
  //     on its waitlist, and they're told it's likely unavailable. ---
  let reply = result.reply;
  let requestedLabel: string | null = null;
  const slot = booking ? result.fields.requested_slot : null;
  const samePending =
    slot && booking?.pending && new Date(booking.pending.start_at).getTime() === new Date(slot).getTime();
  if (booking && slot && !samePending) {
    const label = formatSlot(slot, clinic.timezone);
    let waitlist = booking.requestedByOthers.some((s) => s.iso === slot);
    if (!waitlist) {
      const oldStart = booking.pending?.start_at ?? null;
      const { error: holdErr } = booking.pending
        ? await admin
            .from("appointments")
            .update({ start_at: slot, requested_start: slot })
            .eq("id", booking.pending.id)
        : await admin.from("appointments").insert({
            clinic_id: clinic.id,
            patient_id: patient!.id,
            conversation_id: conversation.id,
            requested_start: slot,
            start_at: slot,
            duration_minutes: booking.slotMinutes,
            status: "pending",
          });
      if (!holdErr) {
        requestedLabel = label;
        await clearOwnWaitlist(admin, conversation.id, slot);
        // Their old time is free again: offer it to whoever was waiting.
        if (oldStart) await releaseSlot(admin, clinic, oldStart);
      } else if (holdErr.code === "23505") {
        waitlist = true; // someone reserved it a moment earlier
      } else {
        console.error("[sms] appointment hold failed:", holdErr.message);
        reply = "Thanks! A team member will text you shortly to lock in a time.";
      }
    }
    if (waitlist) {
      await joinWaitlist(admin, {
        clinicId: clinic.id,
        patientId: patient!.id,
        conversationId: conversation.id,
        startAt: slot,
        durationMinutes: booking.slotMinutes,
      });
      reply = waitlistedText(label);
    }
  }

  // --- they turned down a freed time we offered (or picked another time):
  //     release it now, to the next person waiting or back to open ---
  if (booking?.offer) {
    const offerStart = new Date(booking.offer.start_at).getTime();
    const tookIt = Boolean(requestedLabel && slot && new Date(slot).getTime() === offerStart);
    if (!tookIt && (result.fields.decline_offer || requestedLabel)) {
      const { data: released } = await admin
        .from("appointments")
        .update({ status: "canceled" })
        .eq("id", booking.offer.id)
        .eq("status", "offered")
        .select("id");
      if (released && released.length) await releaseSlot(admin, clinic, booking.offer.start_at);
    }
  }

  // --- save an email the patient gave for confirmations ---
  if (booking && result.fields.email && result.fields.email !== patient!.email) {
    await admin.from("patients").update({ email: result.fields.email }).eq("id", patient!.id);
  }

  // Someone who texted without calling first never got the text-back, so their
  // first automated reply carries the line instead.
  if (!turns.some((t) => t.role === "assistant" && t.body.includes(AUTOMATED_NOTICE))) {
    reply = withAutomatedNotice(reply);
  }

  // --- send the AI reply ---
  try {
    const msg = await sendSms({
      to: from,
      from: clinic.twilio_number!,
      messagingServiceSid: clinic.twilio_messaging_service_sid || undefined,
      body: reply,
    });
    await admin.from("messages").insert({
      clinic_id: clinic.id,
      conversation_id: conversation.id,
      direction: "outbound",
      sender: "ai",
      body: reply,
      twilio_sid: msg.sid,
      status: msg.status,
    });
  } catch (err) {
    console.error("[sms] AI reply send failed:", err);
  }

  // --- persist captured lead fields ---
  const wasComplete = conversation.intake_complete;
  // A text after staff confirmed an appointment (change, cancel, running late)
  // always needs a person to see it.
  const aboutConfirmed = Boolean(booking?.confirmed) && !requestedLabel && !result.emergency;
  const newStatus =
    result.emergency || result.fields.intake_complete || requestedLabel || aboutConfirmed
      ? "needs_attention"
      : "active";

  await admin
    .from("conversations")
    .update({
      caller_name: result.fields.caller_name,
      reason: result.fields.reason,
      urgency_level: result.fields.urgency_level,
      booking_intent: result.fields.booking_intent,
      intake_complete: result.fields.intake_complete,
      status: newStatus,
    })
    .eq("id", conversation.id);

  // Separate write so the main update above keeps working before migration
  // 0006 (preferred_time column) is applied. The error is ignored on purpose.
  if (result.fields.preferred_time && result.fields.preferred_time !== conversation.preferred_time) {
    const { error: timeErr } = await admin
      .from("conversations")
      .update({ preferred_time: result.fields.preferred_time })
      .eq("id", conversation.id);
    if (timeErr) console.warn("[sms] preferred_time not saved (apply migration 0006):", timeErr.message);
  }

  if (result.fields.caller_name && !patient!.name) {
    await admin.from("patients").update({ name: result.fields.caller_name }).eq("id", patient!.id);
  }

  // --- page the clinic on the events that matter ---
  if (result.emergency) {
    await notifyClinic({
      clinic,
      conversationId: conversation.id,
      type: "emergency",
      title: "Possible emergency",
      body: `${result.fields.caller_name || from}: ${result.fields.reason || body.slice(0, 140)}`,
    });
  } else {
    if (isFirstReply) {
      // Ring loudly once per lead. No SMS page yet: the desk gets one text,
      // with the full summary, when the intake finishes (or a time is requested).
      await notifyClinic({
        clinic,
        conversationId: conversation.id,
        type: "new_lead",
        title: FIRST_REPLY_TITLE,
        body: `${who}: ${body.slice(0, 140)}`,
        sms: false,
      });
    }
    if (aboutConfirmed) {
      await notifyClinic({
        clinic,
        conversationId: conversation.id,
        type: "new_message",
        title: `About the ${booking!.confirmedLabel} appointment`,
        body: `${who}: ${body.slice(0, 140)}`,
      });
    }
    if (requestedLabel || (result.fields.intake_complete && !wasComplete)) {
      // Page whoever is on the front desk now with the full summary.
      await notifyClinic({
        clinic,
        conversationId: conversation.id,
        type: "new_lead",
        title: requestedLabel
          ? booking?.confirmedLabel
            ? `Change request (now ${booking.confirmedLabel})`
            : "Appointment request"
          : "New patient lead",
        body: leadSummary({
          name: result.fields.caller_name,
          phone: from,
          reason: result.fields.reason,
          urgency: result.fields.urgency_level,
          intent: result.fields.booking_intent,
          preferredTime: result.fields.preferred_time,
          requestedLabel,
          email: result.fields.email || patient!.email || null,
        }),
      });
    }
  }

  return xml(EMPTY_TWIML);
}
