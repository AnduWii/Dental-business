// First come, first served on appointment times. A time someone else already
// reserved puts the later patient on that time's waitlist. When the time frees
// up (staff decline it, or the first patient moves to another time), the
// longest-waiting patient is told it opened up, by text and by email if they
// gave one. Only one patient is offered at a time; if they don't take it,
// it stays open for anyone.
import type { SupabaseClient } from "@supabase/supabase-js";
import { formatSlot, slotOpenedText } from "@/lib/booking";
import { sendSms } from "@/lib/twilio";
import { emailPatient } from "@/lib/notify";
import type { Appointment, Clinic, Patient } from "@/lib/types";

export async function joinWaitlist(
  admin: SupabaseClient,
  args: {
    clinicId: string;
    patientId: string;
    conversationId: string;
    startAt: string;
    durationMinutes: number;
  },
): Promise<void> {
  const { data: existing } = await admin
    .from("appointments")
    .select("id")
    .eq("conversation_id", args.conversationId)
    .eq("start_at", args.startAt)
    .in("status", ["waitlisted", "offered"])
    .limit(1);
  if (existing && existing.length) return;
  const { error } = await admin.from("appointments").insert({
    clinic_id: args.clinicId,
    patient_id: args.patientId,
    conversation_id: args.conversationId,
    requested_start: args.startAt,
    start_at: args.startAt,
    duration_minutes: args.durationMinutes,
    status: "waitlisted",
  });
  if (error) console.error("[waitlist] join failed:", error.message);
}

// A patient got a time: their own waitlist/offer rows for it are done.
export async function clearOwnWaitlist(
  admin: SupabaseClient,
  conversationId: string,
  startAt: string,
): Promise<void> {
  await admin
    .from("appointments")
    .update({ status: "canceled" })
    .eq("conversation_id", conversationId)
    .eq("start_at", startAt)
    .in("status", ["waitlisted", "offered"]);
}

// `startAt` was just freed. Offer it to the first patient waiting for it.
export async function releaseSlot(
  admin: SupabaseClient,
  clinic: Clinic,
  startAt: string,
): Promise<void> {
  try {
    if (new Date(startAt).getTime() <= Date.now() + 60 * 60_000) return; // too late to offer

    // Someone else may already have taken it.
    const { data: live } = await admin
      .from("appointments")
      .select("id")
      .eq("clinic_id", clinic.id)
      .eq("start_at", startAt)
      .in("status", ["pending", "confirmed"])
      .limit(1);
    if (live && live.length) return;

    const { data: next } = await admin
      .from("appointments")
      .select("*")
      .eq("clinic_id", clinic.id)
      .eq("start_at", startAt)
      .eq("status", "waitlisted")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle<Appointment>();
    if (!next) return;

    await admin.from("appointments").update({ status: "offered" }).eq("id", next.id);

    const { data: patient } = await admin
      .from("patients")
      .select("*")
      .eq("id", next.patient_id)
      .maybeSingle<Patient>();
    if (!patient || patient.opted_out) return;

    const label = formatSlot(startAt, clinic.timezone);
    const body = slotOpenedText(clinic.name, label);

    if (clinic.twilio_number) {
      try {
        const msg = await sendSms({
          to: patient.phone,
          from: clinic.twilio_number,
          messagingServiceSid: clinic.twilio_messaging_service_sid || undefined,
          body,
        });
        if (next.conversation_id) {
          await admin.from("messages").insert({
            clinic_id: clinic.id,
            conversation_id: next.conversation_id,
            direction: "outbound",
            sender: "ai",
            body,
            twilio_sid: msg.sid,
            status: msg.status,
          });
        }
      } catch (err) {
        console.error("[waitlist] offer text failed:", err);
      }
    }
    if (patient.email) {
      await emailPatient(patient.email, `${label} opened up at ${clinic.name}`, body);
    }
  } catch (err) {
    console.error("[waitlist] release failed:", err);
  }
}
