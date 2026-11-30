"use server";

// Admin-only: check and re-point every clinic's Twilio number at this app's
// current URL (NEXT_PUBLIC_APP_URL). Used after a domain change.
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";
import { logAudit } from "@/lib/audit";
import { env } from "@/lib/env";
import { getTwilioClient } from "@/lib/twilio";
import { planNumber, webhookTargets, type NumberConfig, type RepointRow } from "@/lib/webhooks";

export interface WebhookReport {
  ok: boolean;
  error?: string;
  targets?: { voiceUrl: string; smsUrl: string };
  rows?: RepointRow[];
  updated?: number;
  failed?: { phoneNumber: string; error: string }[];
}

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user && isAdminEmail(user.email) ? user : null;
}

async function loadPlan() {
  const targets = webhookTargets(env.appUrl());
  const admin = createAdminClient();
  const { data: clinics, error } = await admin
    .from("clinics")
    .select("name, twilio_number")
    .not("twilio_number", "is", null);
  if (error) throw new Error(error.message);

  const client = getTwilioClient();
  const rows: (RepointRow & { sid?: string })[] = [];
  for (const c of clinics ?? []) {
    const phone = String(c.twilio_number);
    const found = await client.incomingPhoneNumbers.list({ phoneNumber: phone, limit: 1 });
    const n = found[0];
    const live: NumberConfig | null = n
      ? {
          phoneNumber: n.phoneNumber,
          voiceUrl: n.voiceUrl || null,
          voiceMethod: n.voiceMethod || null,
          smsUrl: n.smsUrl || null,
          smsMethod: n.smsMethod || null,
          voiceApplicationSid: n.voiceApplicationSid || null,
          smsApplicationSid: n.smsApplicationSid || null,
        }
      : null;
    rows.push({ ...planNumber(c.name, phone, live, targets), sid: n?.sid });
  }
  return { targets, rows };
}

// Read-only: show what each number points at now.
export async function checkWebhooks(): Promise<WebhookReport> {
  try {
    if (!(await requireAdmin())) return { ok: false, error: "Not authorized." };
    const { targets, rows } = await loadPlan();
    return { ok: true, targets, rows: rows.map(({ sid: _sid, ...r }) => r) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

// Re-point every number that does not already match.
export async function repointWebhooks(): Promise<WebhookReport> {
  try {
    const user = await requireAdmin();
    if (!user) return { ok: false, error: "Not authorized." };
    const { targets, rows } = await loadPlan();
    const client = getTwilioClient();

    let updated = 0;
    const failed: { phoneNumber: string; error: string }[] = [];
    for (const r of rows) {
      if (r.status !== "needs_update" || !r.sid) continue;
      try {
        await client.incomingPhoneNumbers(r.sid).update({
          voiceUrl: targets.voiceUrl,
          voiceMethod: "POST",
          smsUrl: targets.smsUrl,
          smsMethod: "POST",
          voiceApplicationSid: "",
          smsApplicationSid: "",
        });
        r.status = "ok";
        r.currentVoiceUrl = targets.voiceUrl;
        r.currentSmsUrl = targets.smsUrl;
        updated++;
      } catch (e) {
        failed.push({ phoneNumber: r.phoneNumber, error: e instanceof Error ? e.message : String(e) });
      }
    }

    await logAudit({
      clinicId: null,
      actorEmail: user.email,
      action: "admin.webhooks_repoint",
      target: `${updated} updated, ${failed.length} failed -> ${targets.voiceUrl}`,
    });

    return { ok: failed.length === 0, targets, rows: rows.map(({ sid: _sid, ...r }) => r), updated, failed };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
