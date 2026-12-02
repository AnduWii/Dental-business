// Web Push: phone and desktop pop-up alerts for clinic staff. Server only.
//
// Degrades by env like the rest of the app: with no VAPID keys set, push is
// simply off and the SMS page + dashboard sound still work. Requires
// migration 0005 (push_subscriptions).
import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import type { NotificationType } from "@/lib/types";

export type AlertLevel = "emergency" | "call" | "message";

// How loud each kind of alert should be. Shared with the in-page sounds.
export function alertLevel(type: NotificationType): AlertLevel {
  if (type === "emergency") return "emergency";
  if (type === "new_message") return "message";
  return "call"; // missed_call, new_lead
}

export function pushConfigured(): boolean {
  return Boolean(env.vapidPublicKey() && env.vapidPrivateKey());
}

let configured = false;
function setup() {
  if (configured) return;
  webpush.setVapidDetails(env.vapidSubject(), env.vapidPublicKey()!, env.vapidPrivateKey()!);
  configured = true;
}

// Never throws: a failed push must not break a webhook.
export async function pushToClinic(args: {
  clinicId: string;
  type: NotificationType;
  title: string;
  body: string;
  conversationId?: string | null;
}): Promise<void> {
  if (!pushConfigured()) return;
  try {
    setup();
    const admin = createAdminClient();
    const { data: subs } = await admin
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("clinic_id", args.clinicId);
    if (!subs?.length) return;

    const level = alertLevel(args.type);
    const payload = JSON.stringify({
      title: args.title,
      body: args.body,
      level,
      url: args.conversationId ? `/conversations/${args.conversationId}` : "/notifications",
      tag: args.conversationId || undefined,
    });

    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            payload,
            { TTL: 60 * 60, urgency: level === "emergency" ? "high" : "normal" },
          );
        } catch (err: unknown) {
          const code = (err as { statusCode?: number }).statusCode;
          // 404/410: the browser dropped this subscription; forget it.
          if (code === 404 || code === 410) {
            await admin.from("push_subscriptions").delete().eq("id", s.id);
          } else {
            console.error("[push] send failed:", code, err);
          }
        }
      }),
    );
  } catch (err) {
    console.error("[push] pushToClinic failed:", err);
  }
}
