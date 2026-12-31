"use server";

// Admin-only clinic actions for getting a clinic live: start its official
// pilot, set the price agreed with it, and buy its Catchline number in one
// click. Every action checks the admin allow-list and writes the audit log.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";
import { logAudit } from "@/lib/audit";
import { env } from "@/lib/env";
import { getTwilioClient } from "@/lib/twilio";
import { webhookTargets } from "@/lib/webhooks";
import { pilotEndsAt, parsePriceToCents, formatPrice } from "@/lib/pilot";
import { areaCodeFrom, provisionNumber, type ProvisionClient } from "@/lib/provision";
import type { Clinic } from "@/lib/types";

export interface AdminResult {
  ok: boolean;
  error?: string;
  message?: string;
}

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user && isAdminEmail(user.email) ? user : null;
}

function refresh(clinicId: string) {
  revalidatePath("/admin");
  revalidatePath(`/admin/clinics/${clinicId}`);
}

const fail = (e: unknown): AdminResult => ({ ok: false, error: e instanceof Error ? e.message : String(e) });

// Start (or restart) the 14-day pilot now. No card is taken; the clinic is
// asked to pay when it ends.
export async function startPilotAsAdmin(clinicId: string): Promise<AdminResult> {
  try {
    const user = await requireAdmin();
    if (!user) return { ok: false, error: "Not authorized." };
    const admin = createAdminClient();
    const { data: clinic, error } = await admin
      .from("clinics")
      .select("id, subscription_status")
      .eq("id", clinicId)
      .maybeSingle();
    if (error) return { ok: false, error: error.message };
    if (!clinic) return { ok: false, error: "Clinic not found." };
    if (clinic.subscription_status === "active") {
      return { ok: false, error: "This clinic already has a paid subscription." };
    }

    const ends = pilotEndsAt(new Date()).toISOString();
    const { error: upErr } = await admin
      .from("clinics")
      .update({ subscription_status: "pilot", pilot_ends_at: ends })
      .eq("id", clinicId);
    if (upErr) return { ok: false, error: upErr.message };

    await logAudit({ clinicId, actorEmail: user.email, action: "admin.pilot_start", target: ends });
    refresh(clinicId);
    return { ok: true, message: ends };
  } catch (e) {
    return fail(e);
  }
}

// Undo a pilot started by mistake: the clinic goes back to "not started" and
// is never asked to pay.
export async function resetPilotAsAdmin(clinicId: string): Promise<AdminResult> {
  try {
    const user = await requireAdmin();
    if (!user) return { ok: false, error: "Not authorized." };
    const admin = createAdminClient();
    const { error } = await admin
      .from("clinics")
      .update({ pilot_ends_at: null })
      .eq("id", clinicId)
      .eq("subscription_status", "pilot");
    if (error) return { ok: false, error: error.message };
    await logAudit({ clinicId, actorEmail: user.email, action: "admin.pilot_reset", target: clinicId });
    refresh(clinicId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// Save the monthly price agreed with the clinic (CAD). Empty clears it back
// to the default.
export async function setPriceAsAdmin(formData: FormData): Promise<AdminResult> {
  try {
    const user = await requireAdmin();
    if (!user) return { ok: false, error: "Not authorized." };
    const clinicId = String(formData.get("clinic_id") || "");
    if (!clinicId) return { ok: false, error: "No clinic selected." };
    const raw = String(formData.get("monthly_price") || "").trim();
    const cents = raw ? parsePriceToCents(raw) : null;
    if (raw && cents === null) {
      return { ok: false, error: "Enter a monthly price between $1 and $10,000, for example 150." };
    }

    const admin = createAdminClient();
    const { error } = await admin.from("clinics").update({ monthly_price_cents: cents }).eq("id", clinicId);
    if (error) {
      const missing = /monthly_price_cents/.test(error.message);
      return {
        ok: false,
        error: missing
          ? "Apply migration 0008_pilot_billing.sql in Supabase first, then save the price again."
          : error.message,
      };
    }
    await logAudit({
      clinicId,
      actorEmail: user.email,
      action: "admin.price_set",
      target: cents === null ? "default" : formatPrice(cents),
    });
    refresh(clinicId);
    return { ok: true, message: cents === null ? "Price reset to the default." : `Saved ${formatPrice(cents)} a month.` };
  } catch (e) {
    return fail(e);
  }
}

// Buy a Canadian local number for the clinic, point both webhooks at this
// app, and save it as the clinic's Catchline number.
export async function provisionNumberAsAdmin(formData: FormData): Promise<AdminResult> {
  try {
    const user = await requireAdmin();
    if (!user) return { ok: false, error: "Not authorized." };
    const clinicId = String(formData.get("clinic_id") || "");
    const admin = createAdminClient();
    const { data: clinic, error } = await admin
      .from("clinics")
      .select("*")
      .eq("id", clinicId)
      .maybeSingle<Clinic>();
    if (error) return { ok: false, error: error.message };
    if (!clinic) return { ok: false, error: "Clinic not found." };
    if (clinic.twilio_number) {
      return { ok: false, error: `This clinic already has ${clinic.twilio_number}. Nothing was bought.` };
    }

    const targets = webhookTargets(env.appUrl());
    const wanted = areaCodeFrom(formData.get("area_code")) ?? areaCodeFrom(clinic.notify_phone);
    const twilio = getTwilioClient();
    const client: ProvisionClient = {
      async search(code) {
        const found = await twilio.availablePhoneNumbers("CA").local.list({
          areaCode: Number(code),
          voiceEnabled: true,
          smsEnabled: true,
          limit: 3,
        });
        return found.map((n) => n.phoneNumber);
      },
      async buy({ phoneNumber, friendlyName, targets: t }) {
        const n = await twilio.incomingPhoneNumbers.create({
          phoneNumber,
          friendlyName,
          voiceUrl: t.voiceUrl,
          voiceMethod: "POST",
          smsUrl: t.smsUrl,
          smsMethod: "POST",
        });
        return { phoneNumber: n.phoneNumber, sid: n.sid };
      },
    };

    const bought = await provisionNumber(client, {
      wantedAreaCode: wanted,
      friendlyName: `Catchline: ${clinic.name}`.slice(0, 64),
      targets,
    });

    // Whatever happens next, the number is bought: always audit it.
    await logAudit({
      clinicId,
      actorEmail: user.email,
      action: "admin.number_provision",
      target: `${bought.phoneNumber} (${bought.sid})`,
    });

    const { error: saveErr } = await admin
      .from("clinics")
      .update({ twilio_number: bought.phoneNumber })
      .eq("id", clinicId);
    if (saveErr) {
      return {
        ok: false,
        error: `Bought ${bought.phoneNumber} and pointed it at the app, but could not save it to the clinic (${saveErr.message}). Paste it into the Catchline phone number field below.`,
      };
    }

    refresh(clinicId);
    const note = bought.usedFallback && wanted ? ` Nothing was free in ${wanted}, so this is a ${bought.areaCode} number.` : "";
    return { ok: true, message: `Bought ${bought.phoneNumber}, webhooks set, saved to the clinic.${note}` };
  } catch (e) {
    return fail(e);
  }
}
