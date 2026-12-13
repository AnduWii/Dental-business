// Paging the clinic. The "pager" half of the product: when a lead is captured
// (or an emergency is detected), the front desk gets an SMS, an optional email,
// and a row in the dashboard notifications feed. Server only.
import { createAdminClient } from "@/lib/supabase/admin";
import { sendSms } from "@/lib/twilio";
import { env } from "@/lib/env";
import { onDutyContacts, parseRoster } from "@/lib/roster";
import type { Clinic, NotificationType } from "@/lib/types";
import { pushToClinic } from "@/lib/push";

interface NotifyArgs {
  clinic: Clinic;
  conversationId: string;
  type: NotificationType;
  title: string;
  body: string;
  // false = dashboard + device alerts only, no SMS page (used for the
  // first-text ring, so the desk isn't texted twice for one lead).
  sms?: boolean;
}

export async function notifyClinic({ clinic, conversationId, type, title, body, sms = true }: NotifyArgs) {
  const admin = createAdminClient();

  // 1) Always record an in-dashboard notification.
  await admin.from("notifications").insert({
    clinic_id: clinic.id,
    conversation_id: conversationId,
    type,
    channel: "dashboard",
    title,
    body,
    status: "sent",
  });

  // 1b) Pop-up alert on every phone/computer that turned alerts on.
  await pushToClinic({ clinicId: clinic.id, type, title, body, conversationId });

  // Who is on the front desk right now (schedule in Settings), else the default contact.
  const contacts = onDutyContacts(parseRoster(clinic.notify_schedule), clinic.timezone, new Date(), {
    phone: clinic.notify_phone,
    email: clinic.notify_email,
  });

  // 2) SMS page to the front desk (the core "pager" alert).
  for (const { phone } of contacts) {
    if (!sms || !phone || !clinic.twilio_number) continue;
    const smsBody = `${title}\n${body}\n\nOpen: ${env.appUrl()}/conversations/${conversationId}`;
    try {
      await sendSms({
        to: phone,
        from: clinic.twilio_number,
        messagingServiceSid: clinic.twilio_messaging_service_sid || undefined,
        body: smsBody,
      });
      await admin.from("notifications").insert({
        clinic_id: clinic.id,
        conversation_id: conversationId,
        type,
        channel: "sms",
        title,
        body,
        status: "sent",
      });
    } catch (err) {
      console.error("[notify] SMS page failed:", err);
      await admin.from("notifications").insert({
        clinic_id: clinic.id,
        conversation_id: conversationId,
        type,
        channel: "sms",
        title,
        body,
        status: "failed",
      });
    }
  }

  // 3) Optional email page (only if Resend is configured).
  const resendKey = env.resendKey();
  for (const { email } of contacts) {
    if (!resendKey || !email) continue;
    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendKey}` },
        body: JSON.stringify({
          from: env.notifyFromEmail(),
          to: email,
          subject: title,
          text: `${body}\n\nOpen the conversation: ${env.appUrl()}/conversations/${conversationId}`,
        }),
      });
      await admin.from("notifications").insert({
        clinic_id: clinic.id,
        conversation_id: conversationId,
        type,
        channel: "email",
        title,
        body,
        status: "sent",
      });
    } catch (err) {
      console.error("[notify] email page failed:", err);
    }
  }
}

// Email a patient (appointment confirmations). Only when Resend is configured
// and the patient gave an email. Returns whether it was sent.
export async function emailPatient(to: string, subject: string, text: string): Promise<boolean> {
  const resendKey = env.resendKey();
  if (!resendKey || !to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendKey}` },
      body: JSON.stringify({ from: env.notifyFromEmail(), to, subject, text }),
    });
    return res.ok;
  } catch (err) {
    console.error("[notify] patient email failed:", err);
    return false;
  }
}
