// =====================================================================
// POST /api/twilio/recording
//
// Two Twilio callbacks land here, both set by voicemailTwiml():
//   1. The <Record> action, right after the caller finishes (or hangs up).
//      We mark the call as a voicemail and end the call.
//   2. The transcribeCallback, usually within a minute or two. We add the
//      transcript to the patient's conversation as an inbound message,
//      pull out name / reason / urgency, and page the front desk.
// The patient is NOT texted again here: they already got the text-back.
// =====================================================================
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateTwilioSignature, HANGUP_TWIML, EMPTY_TWIML } from "@/lib/twilio";
import { runIntake, type IntakeTurn } from "@/lib/ai/intake";
import { notifyClinic } from "@/lib/notify";
import { voicemailMessageBody } from "@/lib/voicemail";
import { env } from "@/lib/env";
import type { CallEvent, Clinic, Conversation, Message } from "@/lib/types";

export const dynamic = "force-dynamic";

const xml = (body: string) =>
  new NextResponse(body, { headers: { "Content-Type": "text/xml" } });

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const params: Record<string, string> = {};
  form.forEach((v, k) => (params[k] = typeof v === "string" ? v : ""));

  const url = `${env.appUrl()}/api/twilio/recording`;
  const valid = validateTwilioSignature(req.headers.get("x-twilio-signature"), url, params);
  if (!valid && process.env.NODE_ENV === "production") {
    return new NextResponse("Invalid signature", { status: 403 });
  }

  const callSid = params.CallSid;
  const isTranscription = Boolean(params.TranscriptionSid || params.TranscriptionStatus);
  const admin = createAdminClient();

  const { data: call } = callSid
    ? await admin
        .from("call_events")
        .select("*")
        .eq("twilio_call_sid", callSid)
        .maybeSingle<CallEvent>()
    : { data: null };

  // --- 1) <Record> action: mark the voicemail, end the call ---
  if (!isTranscription) {
    if (call && Number(params.RecordingDuration || 0) > 0) {
      await admin.from("call_events").update({ status: "voicemail" }).eq("id", call.id);
    }
    return xml(HANGUP_TWIML);
  }

  // --- 2) Transcription callback ---
  if (!call || !call.conversation_id) return xml(EMPTY_TWIML);

  const { data: clinic } = await admin
    .from("clinics")
    .select("*")
    .eq("id", call.clinic_id)
    .maybeSingle<Clinic>();
  if (!clinic) return xml(EMPTY_TWIML);

  const body = voicemailMessageBody(params.TranscriptionStatus, params.TranscriptionText);

  // Store the transcript; RecordingSid dedupes Twilio retries.
  const { error: insertErr } = await admin.from("messages").insert({
    clinic_id: clinic.id,
    conversation_id: call.conversation_id,
    direction: "inbound",
    sender: "patient",
    body,
    twilio_sid: params.RecordingSid || params.TranscriptionSid || null,
    status: "received",
  });
  if (insertErr && insertErr.code === "23505") return xml(EMPTY_TWIML);

  await admin.from("call_events").update({ status: "voicemail" }).eq("id", call.id);

  const { data: conversation } = await admin
    .from("conversations")
    .select("*")
    .eq("id", call.conversation_id)
    .maybeSingle<Conversation>();
  if (!conversation) return xml(EMPTY_TWIML);

  // --- pull lead fields out of the voicemail (reply is discarded, never sent) ---
  let emergency = false;
  let callerName = conversation.caller_name;
  let reason = conversation.reason;
  if (params.TranscriptionStatus === "completed") {
    const { data: history } = await admin
      .from("messages")
      .select("direction, body")
      .eq("conversation_id", conversation.id)
      .order("created_at", { ascending: false })
      .limit(40);
    const turns: IntakeTurn[] = [...(history || [])].reverse().map(
      (m: Pick<Message, "direction" | "body">) => ({
        role: m.direction === "inbound" ? "patient" : "assistant",
        body: m.body,
      }),
    );
    try {
      const result = await runIntake({
        clinicName: clinic.name,
        history: turns,
        current: {
          caller_name: conversation.caller_name,
          reason: conversation.reason,
          urgency_level: conversation.urgency_level,
          booking_intent: conversation.booking_intent,
        },
      });
      emergency = result.emergency;
      callerName = result.fields.caller_name;
      reason = result.fields.reason;
      await admin
        .from("conversations")
        .update({
          caller_name: result.fields.caller_name,
          reason: result.fields.reason,
          urgency_level: result.fields.urgency_level,
          booking_intent: result.fields.booking_intent,
          intake_complete: result.fields.intake_complete,
        })
        .eq("id", conversation.id);
      if (result.fields.caller_name && call.patient_id) {
        await admin
          .from("patients")
          .update({ name: result.fields.caller_name })
          .eq("id", call.patient_id)
          .is("name", null);
      }
    } catch (err) {
      console.error("[recording] intake extraction failed:", err);
    }
  }

  // A voicemail always needs a person to follow up.
  await admin
    .from("conversations")
    .update({ status: "needs_attention" })
    .eq("id", conversation.id);

  const who = callerName || call.from_number || "A caller";
  await notifyClinic({
    clinic,
    conversationId: conversation.id,
    type: emergency ? "emergency" : "new_message",
    title: emergency ? "Possible emergency (voicemail)" : "New voicemail",
    body: `${who}${reason ? `, ${reason}` : ""}. ${body.slice(0, 200)}`,
  });

  return xml(EMPTY_TWIML);
}
