// First come, first served on appointment times. A time someone else already
// reserved puts the later patient on that time's waitlist. When the time frees
// up (staff decline it, or the first patient moves to another time), the
// longest-waiting patient is told it opened up, by text and by email if they
// gave one, with a reply-by time. The time is held for them until then. If
// they don't take it in time, the offer expires (checked every 10 minutes by
// /api/cron/waitlist) and it moves to the next patient in line.
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  formatDeadline,
  formatSlot,
  offerDeadline,
  offerExpiredText,
  slotOpenedText,
} from "@/lib/booking";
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

    // Someone else may already have taken it, or it's already on offer.
    const { data: live } = await admin
      .from("appointments")
      .select("id, status, offer_expires_at")
      .eq("clinic_id", clinic.id)
      .eq("start_at", startAt)
      .in("status", ["pending", "confirmed", "offered"]);
    const held = (live || []).some(
      (a) =>
        a.status !== "offered" ||
        (a.offer_expires_at && new Date(a.offer_expires_at).getTime() > Date.now()),
    );
    if (held) return;

    const now = new Date();
    const deadline = offerDeadline(now, startAt, clinic.timezone);
    if (!deadline) return; // too close to the appointment to offer fairly

    // Longest-waiting patient first; skip anyone who has since opted out.
    for (let i = 0; i < 20; i++) {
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

      const { data: patient } = await admin
        .from("patients")
        .select("*")
        .eq("id", next.patient_id)
        .maybeSingle<Patient>();
      if (!patient || patient.opted_out) {
        await admin.from("appointments").update({ status: "canceled" }).eq("id", next.id);
        continue;
      }

      await admin
        .from("appointments")
        .update({ status: "offered", offer_expires_at: deadline.toISOString() })
        .eq("id", next.id);

      const label = formatSlot(startAt, clinic.timezone);
      const body = slotOpenedText(clinic.name, label, formatDeadline(deadline, now, clinic.timezone));
      await textAndEmail(admin, clinic, patient, next.conversation_id, body, `${label} opened up at ${clinic.name}`);
      return;
    }
  } catch (err) {
    console.error("[waitlist] release failed:", err);
  }
}

async function textAndEmail(
  admin: SupabaseClient,
  clinic: Clinic,
  patient: Patient,
  conversationId: string | null,
  body: string,
  subject: string,
): Promise<void> {
    if (clinic.twilio_number) {
      try {
        const msg = await sendSms({
          to: patient.phone,
          from: clinic.twilio_number,
          messagingServiceSid: clinic.twilio_messaging_service_sid || undefined,
          body,
        });
        if (conversationId) {
          await admin.from("messages").insert({
            clinic_id: clinic.id,
            conversation_id: conversationId,
            direction: "outbound",
            sender: "ai",
            body,
            twilio_sid: msg.sid,
            status: msg.status,
          });
        }
      } catch (err) {
        console.error("[waitlist] text failed:", err);
      }
    }
    if (patient.email) await emailPatient(patient.email, subject, body);
}

// Expire offers past their reply-by time and pass each time to the next
// patient waiting. Run by the cron route. Returns how many expired.
export async function expireOffers(admin: SupabaseClient): Promise<number> {
  const { data: due } = await admin
    .from("appointments")
    .select("*")
    .eq("status", "offered")
    .lt("offer_expires_at", new Date().toISOString())
    .limit(50)
    .returns<Appointment[]>();

  let count = 0;
  for (const appt of due || []) {
    // Conditional update so two overlapping runs can't both process it.
    const { data: claimed } = await admin
      .from("appointments")
      .update({ status: "expired" })
      .eq("id", appt.id)
      .eq("status", "offered")
      .select("id");
    if (!claimed || !claimed.length) continue;
    count++;

    const { data: clinic } = await admin
      .from("clinics")
      .select("*")
      .eq("id", appt.clinic_id)
      .maybeSingle<Clinic>();
    if (!clinic) continue;

    const { data: patient } = await admin
      .from("patients")
      .select("*")
      .eq("id", appt.patient_id)
      .maybeSingle<Patient>();
    if (patient && !patient.opted_out) {
      const label = formatSlot(appt.start_at, clinic.timezone);
      await textAndEmail(
        admin,
        clinic,
        patient,
        appt.conversation_id,
        offerExpiredText(label),
        `${label} at ${clinic.name}`,
      );
    }
    await releaseSlot(admin, clinic, appt.start_at);
  }
  return count;
}
