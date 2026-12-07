// Which ringtone an alert gets. Shared by the dashboard (AlertCenter), the
// Web Push sender (src/lib/push.ts) and the service worker's vibration
// patterns. Safe to import on the client: no server code here.
//
//   emergency: a loud alarm (pain, swelling, 911 cases)
//   lead:      the loud ring. Fires ONCE per lead, on the caller's first
//              text, so a new lead is never missed and staff aren't rung on
//              every message after that.
//   call:      a phone-style double ring (missed call)
//   message:   a soft chime (later replies, intake summaries)
import type { NotificationType } from "@/lib/types";

export type AlertLevel = "emergency" | "lead" | "call" | "message";

// Title of the alert sent on a caller's first text. The dashboard and push
// sender key the loud ring off it, so change it here only.
export const FIRST_REPLY_TITLE = "New lead texting";

export function alertLevel(type: NotificationType | string, title?: string | null): AlertLevel {
  if (type === "emergency") return "emergency";
  if (title === FIRST_REPLY_TITLE) return "lead";
  if (type === "missed_call") return "call";
  return "message";
}
