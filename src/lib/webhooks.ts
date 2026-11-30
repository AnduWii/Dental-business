// =====================================================================
// Twilio webhook targets for every clinic number
//
// Each clinic has its own Twilio number, and each number must point its
// voice and SMS webhooks at this app's public URL. When the domain changes,
// every number has to be re-pointed; the admin page does it in one click
// using these helpers. Pure functions here, so the planning logic is tested.
// =====================================================================

export interface WebhookTargets {
  voiceUrl: string;
  smsUrl: string;
}

// The live config Twilio reports for one number.
export interface NumberConfig {
  phoneNumber: string;
  voiceUrl: string | null;
  voiceMethod: string | null;
  smsUrl: string | null;
  smsMethod: string | null;
  voiceApplicationSid?: string | null;
  smsApplicationSid?: string | null;
}

export type RepointStatus = "ok" | "needs_update" | "not_in_account";

export interface RepointRow {
  clinicName: string;
  phoneNumber: string;
  status: RepointStatus;
  currentVoiceUrl: string | null;
  currentSmsUrl: string | null;
  note?: string;
}

// Turn the app URL into the two webhook URLs. Refuses anything Twilio could
// not reach (no https, localhost), so a bad env var can never re-point the
// live numbers at a dead address.
export function webhookTargets(appUrl: string): WebhookTargets {
  const base = appUrl.trim().replace(/\/+$/, "");
  let u: URL;
  try {
    u = new URL(base);
  } catch {
    throw new Error(`NEXT_PUBLIC_APP_URL is not a valid URL: "${appUrl}"`);
  }
  if (u.protocol !== "https:") {
    throw new Error(`NEXT_PUBLIC_APP_URL must start with https:// (got "${appUrl}")`);
  }
  if (/^(localhost|127\.|0\.0\.0\.0)/.test(u.hostname)) {
    throw new Error("NEXT_PUBLIC_APP_URL points at localhost; Twilio cannot reach it");
  }
  if (u.pathname !== "/" && u.pathname !== "") {
    throw new Error(`NEXT_PUBLIC_APP_URL must be the bare site address with no path (got "${appUrl}")`);
  }
  return { voiceUrl: `${base}/api/twilio/voice`, smsUrl: `${base}/api/twilio/sms` };
}

// Compare one number's live config with the targets.
export function planNumber(
  clinicName: string,
  phoneNumber: string,
  live: NumberConfig | null,
  targets: WebhookTargets,
): RepointRow {
  if (!live) {
    return {
      clinicName,
      phoneNumber,
      status: "not_in_account",
      currentVoiceUrl: null,
      currentSmsUrl: null,
      note: "This number is not in the Twilio account in Vercel's TWILIO_ACCOUNT_SID.",
    };
  }
  const ok =
    live.voiceUrl === targets.voiceUrl &&
    live.smsUrl === targets.smsUrl &&
    (live.voiceMethod || "POST").toUpperCase() === "POST" &&
    (live.smsMethod || "POST").toUpperCase() === "POST" &&
    !live.voiceApplicationSid &&
    !live.smsApplicationSid;
  const notes: string[] = [];
  if (live.voiceApplicationSid || live.smsApplicationSid) {
    notes.push("A TwiML App was attached; re-pointing detaches it so the webhooks apply.");
  }
  return {
    clinicName,
    phoneNumber,
    status: ok ? "ok" : "needs_update",
    currentVoiceUrl: live.voiceUrl,
    currentSmsUrl: live.smsUrl,
    note: notes.length ? notes.join(" ") : undefined,
  };
}
