"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";
import { sanitizeText, normalizePhone, isValidEmail, LIMITS } from "@/lib/validation";
import { logAudit } from "@/lib/audit";
import { sendSms } from "@/lib/twilio";
import { emailPatient } from "@/lib/notify";
import { normalizeCalendarUrl } from "@/lib/calendar";
import { parseRoster, ROSTER_ROWS } from "@/lib/roster";
import { releaseSlot } from "@/lib/waitlist";
import { requireClinicMember } from "@/lib/auth";
import {
  WEEKDAYS,
  confirmationText,
  declinedText,
  formatSlot,
  movedTimeUnavailableText,
  parseHours,
  parseLocalDateTime,
} from "@/lib/booking";
import type { Appointment, Clinic, Patient } from "@/lib/types";

// Appointment-request + front-desk schedule settings from the shared settings form. Saved in a
// separate update so the rest of the form still saves before migration 0007
// is applied (the columns won't exist yet and this update just fails).
async function saveBookingSettings(
  admin: ReturnType<typeof createAdminClient>,
  clinicId: string,
  formData: FormData,
): Promise<string | null> {
  if (formData.get("booking_form") !== "1") return null;
  const hours: Record<string, [string, string]> = {};
  for (const day of WEEKDAYS) {
    const open = String(formData.get(`hours_${day}_open`) || "");
    const close = String(formData.get(`hours_${day}_close`) || "");
    if (open && close) hours[day] = [open, close];
  }
  const slot = Number(formData.get("slot_minutes"));
  const rawUrl = String(formData.get("calendar_ics_url") || "").trim();
  const calendarUrl = rawUrl ? normalizeCalendarUrl(rawUrl) : null;
  const { error } = await admin
    .from("clinics")
    .update({
      booking_enabled: formData.get("booking_enabled") === "on",
      booking_hours: parseHours(hours),
      slot_minutes: Number.isFinite(slot) && slot >= 15 && slot <= 240 ? Math.round(slot) : 60,
      calendar_ics_url: calendarUrl,
      notify_schedule: parseRoster(
        Array.from({ length: ROSTER_ROWS }, (_, i) => ({
          name: sanitizeText(formData.get(`roster_${i}_name`), 60),
          days: WEEKDAYS.filter((d) => formData.get(`roster_${i}_${d}`) === "on"),
          start: String(formData.get(`roster_${i}_start`) || ""),
          end: String(formData.get(`roster_${i}_end`) || ""),
          phone: normalizePhone(formData.get(`roster_${i}_phone`)),
          email: String(formData.get(`roster_${i}_email`) || "").trim(),
        })),
      ),
    })
    .eq("id", clinicId);
  if (error) {
    console.error("[settings] booking settings not saved (migration 0007?):", error.message);
    return "Appointment settings were not saved. Please try again.";
  }
  if (rawUrl && !calendarUrl) {
    return "Everything else was saved, but the calendar link was not. Paste the private https or webcal address.";
  }
  return null;
}

// What the settings form shows next to its Save button.
export type SaveResult = { ok: true; warning?: string } | { ok: false; error: string };

function settingsResult(
  mainError: { message: string } | null,
  bookingProblem: string | null,
): SaveResult {
  if (mainError) {
    console.error("[settings] clinic settings not saved:", mainError.message);
    return { ok: false, error: "Settings were not saved. Please try again." };
  }
  return bookingProblem ? { ok: true, warning: bookingProblem } : { ok: true };
}

// Create the clinic + owner profile during onboarding.
export async function createClinic(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const name = sanitizeText(formData.get("name"), LIMITS.clinicName);
  if (!name) return;

  const notifyEmailRaw = String(formData.get("notify_email") || user.email || "");

  const admin = createAdminClient();
  // One clinic per login: never re-point an existing member at a new clinic.
  const { data: existing, error: existingErr } = await admin
    .from("profiles")
    .select("clinic_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (existingErr) throw new Error(`Could not check your account: ${existingErr.message}`);
  if (existing?.clinic_id) redirect("/dashboard");

  const { data: clinic, error } = await admin
    .from("clinics")
    .insert({
      name,
      timezone: sanitizeText(formData.get("timezone"), 64) || "America/Toronto",
      notify_phone: normalizePhone(formData.get("notify_phone")),
      notify_email: isValidEmail(notifyEmailRaw) ? notifyEmailRaw : null,
    })
    .select("id")
    .single();
  if (error || !clinic) throw new Error(error?.message || "Could not create clinic");

  await admin.from("profiles").upsert({
    user_id: user.id,
    clinic_id: clinic.id,
    full_name: sanitizeText(formData.get("full_name"), LIMITS.name) || null,
    role: "owner",
  });

  await logAudit({
    clinicId: clinic.id,
    actorEmail: user.email,
    action: "clinic.create",
    target: clinic.id,
  });

  redirect("/dashboard");
}

// Update clinic settings. The Catchline number and Messaging Service SID are
// not saved from here: they route every caller's messages, so only a platform
// admin sets them (updateClinicAsAdmin).
export async function updateSettings(formData: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("clinic_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile?.clinic_id) redirect("/onboarding");

  const notifyEmailRaw = String(formData.get("notify_email") || "");

  const { error: mainError } = await admin
    .from("clinics")
    .update({
      name: sanitizeText(formData.get("name"), LIMITS.clinicName),
      notify_phone: normalizePhone(formData.get("notify_phone")),
      notify_email: isValidEmail(notifyEmailRaw) ? notifyEmailRaw : null,
      textback_message: sanitizeText(formData.get("textback_message"), 600),
      ai_enabled: formData.get("ai_enabled") === "on",
      timezone: sanitizeText(formData.get("timezone"), 64) || "America/Toronto",
    })
    .eq("id", profile.clinic_id);
  const bookingProblem = mainError ? null : await saveBookingSettings(admin, profile.clinic_id, formData);

  await logAudit({
    clinicId: profile.clinic_id,
    actorEmail: user.email,
    action: "clinic.settings_update",
    target: profile.clinic_id,
  });

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return settingsResult(mainError, bookingProblem);
}

// Admin edits ANY clinic's settings (hybrid model: you do "free setup" for a
// clinic that owns its own dashboard). Gated to platform admins.
export async function updateClinicAsAdmin(formData: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) redirect("/login");

  const clinicId = String(formData.get("clinic_id") || "");
  if (!clinicId) return { ok: false, error: "No clinic selected." };

  const admin = createAdminClient();
  const notifyEmailRaw = String(formData.get("notify_email") || "");

  const { error: mainError } = await admin
    .from("clinics")
    .update({
      name: sanitizeText(formData.get("name"), LIMITS.clinicName),
      twilio_number: normalizePhone(formData.get("twilio_number")),
      twilio_messaging_service_sid: sanitizeText(formData.get("twilio_messaging_service_sid"), 64) || null,
      notify_phone: normalizePhone(formData.get("notify_phone")),
      notify_email: isValidEmail(notifyEmailRaw) ? notifyEmailRaw : null,
      textback_message: sanitizeText(formData.get("textback_message"), 600),
      ai_enabled: formData.get("ai_enabled") === "on",
      timezone: sanitizeText(formData.get("timezone"), 64) || "America/Toronto",
    })
    .eq("id", clinicId);
  const bookingProblem = mainError ? null : await saveBookingSettings(admin, clinicId, formData);

  await logAudit({
    clinicId,
    actorEmail: user.email,
    action: "admin.clinic_settings_update",
    target: clinicId,
  });

  revalidatePath(`/admin/clinics/${clinicId}`);
  return settingsResult(mainError, bookingProblem);
}

// Admin deletes a clinic (used to clean up test/duplicate clinics). The schema
// cascades: patients, conversations, messages, call events, and notifications
// go with it; owner profiles get clinic_id set to null (they can onboard
// again); audit rows are untouched and keep the clinic id as history
// (migration 0004 removed their FK, the append-only trigger forbids updates).
// Never throws: returns { ok, error } so the UI can show what went wrong
// instead of crashing to the generic application-error page.
export async function deleteClinicAsAdmin(
  clinicId: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !isAdminEmail(user.email)) return { ok: false, error: "Not authorized." };
    if (!clinicId) return { ok: false, error: "Missing clinic id." };

    const admin = createAdminClient();
    const { data: clinic } = await admin
      .from("clinics")
      .select("id, name")
      .eq("id", clinicId)
      .maybeSingle();
    if (!clinic) return { ok: true };

    // Log first: the audit row's clinic_id is set null by the delete, but the
    // action and target name survive.
    await logAudit({
      clinicId,
      actorEmail: user.email,
      action: "admin.clinic_delete",
      target: clinic.name,
    });

    const { error } = await admin.from("clinics").delete().eq("id", clinicId);
    if (error) return { ok: false, error: error.message };

    revalidatePath("/admin");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (err) {
    console.error("[admin] clinic delete failed:", err);
    return { ok: false, error: err instanceof Error ? err.message : "Delete failed." };
  }
}

// Staff confirm or decline a pending appointment request. Confirming (with
// the time as requested or changed) texts the patient, and emails them if
// they gave an email and email sending is configured. Declining texts them
// to pick another time; the assistant takes it from there.
async function loadAppointmentForStaff(appointmentId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("clinic_id")
    .eq("user_id", user.id)
    .maybeSingle();
  const { data: appt } = await admin
    .from("appointments")
    .select("*")
    .eq("id", appointmentId)
    .maybeSingle<Appointment>();
  if (!profile?.clinic_id || !appt || appt.clinic_id !== profile.clinic_id) return null;

  const { data: clinic } = await admin
    .from("clinics")
    .select("*")
    .eq("id", appt.clinic_id)
    .single<Clinic>();
  const { data: patient } = await admin
    .from("patients")
    .select("*")
    .eq("id", appt.patient_id)
    .single<Patient>();
  if (!clinic || !patient) return null;
  return { admin, user, appt, clinic, patient };
}

async function textPatient(
  ctx: NonNullable<Awaited<ReturnType<typeof loadAppointmentForStaff>>>,
  body: string,
) {
  const { admin, appt, clinic, patient } = ctx;
  if (patient.opted_out || !clinic.twilio_number) return;
  try {
    const msg = await sendSms({
      to: patient.phone,
      from: clinic.twilio_number,
      messagingServiceSid: clinic.twilio_messaging_service_sid || undefined,
      body,
    });
    if (appt.conversation_id) {
      await admin.from("messages").insert({
        clinic_id: clinic.id,
        conversation_id: appt.conversation_id,
        direction: "outbound",
        sender: "staff",
        body,
        twilio_sid: msg.sid,
        status: msg.status,
      });
    }
  } catch (err) {
    console.error("[appointments] patient text failed:", err);
  }
}

export async function confirmAppointment(formData: FormData) {
  const ctx = await loadAppointmentForStaff(String(formData.get("appointment_id") || ""));
  if (!ctx || ctx.appt.status !== "pending") return;
  const { admin, user, appt, clinic, patient } = ctx;

  const chosen = parseLocalDateTime(String(formData.get("start_local") || ""), clinic.timezone);
  const startAt = chosen ? chosen.toISOString() : appt.start_at;

  // Staff moved it to a time another patient already holds (reserved,
  // confirmed, or on offer from the waitlist): don't double-book. The request
  // is released and the patient is told the time isn't available and can
  // rebook by replying (the assistant takes it from there) or by calling.
  const moved = new Date(startAt).getTime() !== new Date(appt.start_at).getTime();
  let clash = false;
  if (moved) {
    const { data: others } = await admin
      .from("appointments")
      .select("id, status, offer_expires_at")
      .eq("clinic_id", clinic.id)
      .eq("start_at", startAt)
      .neq("id", appt.id)
      .in("status", ["pending", "confirmed", "offered"]);
    clash = (others || []).some(
      (o) =>
        o.status !== "offered" ||
        (o.offer_expires_at && new Date(o.offer_expires_at).getTime() > Date.now()),
    );
  }
  const { error } = clash
    ? { error: { code: "23505", message: "time already held" } }
    : await admin
        .from("appointments")
        .update({ status: "confirmed", start_at: startAt, confirmed_at: new Date().toISOString() })
        .eq("id", appt.id);
  if (error) {
    if (error.code !== "23505") {
      // Throw so staff see the error page with Retry, not a button that did nothing.
      throw new Error(`Couldn't confirm the appointment: ${error.message}`);
    }
    await admin.from("appointments").update({ status: "declined" }).eq("id", appt.id);
    const text = movedTimeUnavailableText(clinic.name, formatSlot(startAt, clinic.timezone));
    await textPatient(ctx, text);
    if (patient.email && !patient.opted_out) {
      await emailPatient(patient.email, `Your appointment request at ${clinic.name}`, text);
    }
    // Let the assistant handle the rebooking by text.
    if (appt.conversation_id && clinic.ai_enabled) {
      await admin
        .from("conversations")
        .update({ mode: "ai", status: "active" })
        .eq("id", appt.conversation_id);
    }
    await releaseSlot(admin, clinic, appt.start_at);
    await logAudit({
      clinicId: clinic.id,
      actorEmail: user.email,
      action: "appointment.move_clash",
      target: appt.id,
    });
    if (appt.conversation_id) revalidatePath(`/conversations/${appt.conversation_id}`);
    revalidatePath("/appointments");
    return;
  }

  // Staff moved it to another time: the original time is free for the waitlist.
  if (moved) {
    await releaseSlot(admin, clinic, appt.start_at);
  }

  // This was a change to an appointment already confirmed on this thread:
  // the old time is replaced, so cancel it and free it for the waitlist.
  if (appt.conversation_id) {
    const { data: replaced } = await admin
      .from("appointments")
      .update({ status: "canceled" })
      .eq("conversation_id", appt.conversation_id)
      .eq("status", "confirmed")
      .neq("id", appt.id)
      .gte("start_at", new Date().toISOString())
      .select("start_at");
    for (const r of replaced || []) await releaseSlot(admin, clinic, r.start_at);
  }

  const label = formatSlot(startAt, clinic.timezone);
  const text = confirmationText(clinic.name, label);
  await textPatient(ctx, text);
  if (patient.email && !patient.opted_out) {
    await emailPatient(patient.email, `Appointment confirmed: ${clinic.name}`, text);
  }
  if (appt.conversation_id) {
    await admin.from("conversations").update({ status: "handled" }).eq("id", appt.conversation_id);
  }

  await logAudit({
    clinicId: clinic.id,
    actorEmail: user.email,
    action: "appointment.confirm",
    target: appt.id,
  });
  if (appt.conversation_id) revalidatePath(`/conversations/${appt.conversation_id}`);
  revalidatePath("/appointments");
}

export async function declineAppointment(formData: FormData) {
  const ctx = await loadAppointmentForStaff(String(formData.get("appointment_id") || ""));
  if (!ctx || ctx.appt.status !== "pending") return;
  const { admin, user, appt, clinic } = ctx;

  const { error: declineErr } = await admin
    .from("appointments")
    .update({ status: "declined" })
    .eq("id", appt.id);
  // Never text "we can't do that time" when the decline didn't save.
  if (declineErr) throw new Error(`Couldn't decline the appointment: ${declineErr.message}`);
  await textPatient(ctx, declinedText(clinic.name, formatSlot(appt.start_at, clinic.timezone)));
  // The time is free again: offer it to the first patient waiting for it.
  await releaseSlot(admin, clinic, appt.start_at);

  await logAudit({
    clinicId: clinic.id,
    actorEmail: user.email,
    action: "appointment.decline",
    target: appt.id,
  });
  if (appt.conversation_id) revalidatePath(`/conversations/${appt.conversation_id}`);
  revalidatePath("/appointments");
}

// Clinic staff permanently delete one conversation: its messages, appointment
// requests and alerts go with it. The patient's contact record and the missed
// call log stay (the call log just loses its link to the thread). Any live
// appointment hold is released, so a patient waiting for that time is offered it.
export async function deleteConversation(
  conversationId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const admin = createAdminClient();
  const member = await requireClinicMember(admin, user.id, String(conversationId || ""));
  if (!member) return { ok: false, error: "This conversation was not found." };
  const { clinic, conversation } = member;

  const { data: live } = await admin
    .from("appointments")
    .select("start_at")
    .eq("conversation_id", conversation.id)
    .in("status", ["pending", "confirmed", "offered"]);

  // Alerts quote the patient's messages, so they go too (they would otherwise
  // survive with their link to the conversation cleared).
  await admin.from("notifications").delete().eq("conversation_id", conversation.id);

  const { error } = await admin
    .from("conversations")
    .delete()
    .eq("id", conversation.id)
    .eq("clinic_id", clinic.id);
  if (error) {
    console.error("[conversations] delete failed:", error.message);
    return { ok: false, error: "The conversation could not be deleted. Please try again." };
  }

  for (const a of live ?? []) await releaseSlot(admin, clinic, a.start_at);

  await logAudit({
    clinicId: clinic.id,
    actorEmail: user.email,
    action: "conversation.delete",
    target: conversation.id,
  });

  revalidatePath("/dashboard");
  revalidatePath("/appointments");
  revalidatePath("/notifications");
  return { ok: true };
}
