// =====================================================================
// POST /api/twilio/voice
//
// Fires when a clinic's UNANSWERED call is forwarded to its Twilio number
// (the clinic sets carrier "forward on no-answer/busy" → this number).
// We log the missed call, text the caller back instantly, open a
// conversation, then play a short greeting and take a voicemail. The
// recording's transcript arrives later at /api/twilio/recording.
// =====================================================================
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendSms, validateTwilioSignature, missedCallTwiml, voicemailTwiml } from "@/lib/twilio";
import { isValidE164 } from "@/lib/validation";
import { pushToClinic } from "@/lib/push";
import { env } from "@/lib/env";
import { withAutomatedNotice } from "@/lib/disclosure";
import { shouldResumeAutopilot } from "@/lib/autopilot";
import { textBackLimitReached } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

const xml = (body: string) =>
  new NextResponse(body, { headers: { "Content-Type": "text/xml" } });

export async function POST(req: NextRequest) {
  // --- parse + verify it's really Twilio ---
  const form = await req.formData();
  const params: Record<string, string> = {};
  form.forEach((v, k) => (params[k] = typeof v === "string" ? v : ""));

  const url = `${env.appUrl()}/api/twilio/voice`;
  const valid = validateTwilioSignature(req.headers.get("x-twilio-signature"), url, params);
  if (!valid && process.env.NODE_ENV === "production") {
    return new NextResponse("Invalid signature", { status: 403 });
  }

  const caller = params.From; // original patient's number (preserved by forwarding)
  const twilioNumber = params.To; // the clinic's Catchline number
  const callSid = params.CallSid;
  const forwardedFrom = params.ForwardedFrom || null; // the clinic line that forwarded

  const admin = createAdminClient();

  // --- which clinic owns this number? ---
  const { data: clinic } = await admin
    .from("clinics")
    .select("*")
    .eq("twilio_number", twilioNumber)
    .maybeSingle();

  if (!clinic) {
    // Unknown number, be polite and hang up.
    return xml(missedCallTwiml("our office"));
  }

  // --- idempotency: same CallSid already handled? ---
  if (callSid) {
    const { data: existing } = await admin
      .from("call_events")
      .select("id, textback_sent")
      .eq("twilio_call_sid", callSid)
      .maybeSingle();
    if (existing?.textback_sent) return xml(missedCallTwiml(clinic.name));
  }

  // --- upsert the patient ---
  const { data: patient } = await admin
    .from("patients")
    .upsert(
      { clinic_id: clinic.id, phone: caller, last_contact_at: new Date().toISOString() },
      { onConflict: "clinic_id,phone" },
    )
    .select("*")
    .single();

  // --- reuse an open conversation or start a new one ---
  let conversationId: string | null = null;
  const { data: openConvo } = await admin
    .from("conversations")
    .select("id, mode, last_message_at, updated_at")
    .eq("clinic_id", clinic.id)
    .eq("patient_id", patient!.id)
    .in("status", ["active", "needs_attention"])
    .order("last_message_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (openConvo) {
    conversationId = openConvo.id;
    // A thread staff took over long ago goes back to autopilot, so the
    // patient's reply to this text-back gets answered (src/lib/autopilot.ts).
    if (shouldResumeAutopilot(openConvo, clinic.ai_enabled)) {
      await admin
        .from("conversations")
        .update({ mode: "ai", status: "active" })
        .eq("id", openConvo.id);
    }
  } else {
    const { data: convo } = await admin
      .from("conversations")
      .insert({
        clinic_id: clinic.id,
        patient_id: patient!.id,
        status: "active",
        mode: clinic.ai_enabled ? "ai" : "human",
      })
      .select("id")
      .single();
    conversationId = convo!.id;
  }

  // --- log the missed call (audit + sales proof) ---
  await admin.from("call_events").insert({
    clinic_id: clinic.id,
    patient_id: patient!.id,
    conversation_id: conversationId,
    twilio_call_sid: callSid || null,
    from_number: caller,
    to_number: twilioNumber,
    forwarded_from: forwardedFrom,
    status: "missed",
    textback_sent: false,
  });

  // --- text the caller back instantly (unless they've opted out or the
  //     caller ID is hidden, which leaves nothing valid to text) ---
  let textbackSent = false;
  const textable = isValidE164(caller);
  // Caller ID can be faked, so repeat calls must not flood that number.
  const tooMany = textable && (await textBackLimitReached(admin, patient!.id));
  if (!patient!.opted_out && textable && !tooMany) {
    const message = clinic.textback_message.replaceAll("{{clinic}}", clinic.name).trim();
    // With autopilot off, staff write every reply, so the line would be untrue.
    const body = clinic.ai_enabled ? withAutomatedNotice(message) : message;
    try {
      const msg = await sendSms({
        to: caller,
        from: clinic.twilio_number!,
        messagingServiceSid: clinic.twilio_messaging_service_sid || undefined,
        body,
      });
      textbackSent = true;
      await admin.from("messages").insert({
        clinic_id: clinic.id,
        conversation_id: conversationId,
        direction: "outbound",
        sender: "system",
        body,
        twilio_sid: msg.sid,
        status: msg.status,
      });
      await admin
        .from("call_events")
        .update({ textback_sent: true })
        .eq("twilio_call_sid", callSid);
    } catch (err) {
      console.error("[voice] text-back failed:", err);
    }
  }

  // --- surface in the dashboard feed and as a pop-up (the SMS page waits for a reply) ---
  const missedBody = textbackSent
    ? `Missed call from ${caller}. Text-back sent.`
    : `Missed call from ${caller}. No text-back sent${
        patient!.opted_out ? " (patient opted out)" : !textable ? " (caller ID hidden)" : tooMany ? " (already texted several times this hour)" : ""
      }.`;
  await pushToClinic({
    clinicId: clinic.id,
    type: "missed_call",
    title: "Missed call",
    body: missedBody,
    conversationId,
  });
  await admin.from("notifications").insert({
    clinic_id: clinic.id,
    conversation_id: conversationId,
    type: "missed_call",
    channel: "dashboard",
    title: "Missed call",
    body: missedBody,
    status: "sent",
  });

  return xml(
    voicemailTwiml(clinic.name, {
      textbackSent,
      callbackUrl: `${env.appUrl()}/api/twilio/recording`,
    }),
  );
}
