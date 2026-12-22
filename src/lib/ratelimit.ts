// Abuse & cost control. Twilio signature validation already blocks spoofed
// webhooks; this caps how much money/SMS a single conversation can burn if a
// caller (or a loop) keeps texting. DB-backed so it holds across serverless
// instances. When the cap trips we stop the AI, flag the thread for a human,
// and let staff continue manually.
import type { SupabaseClient } from "@supabase/supabase-js";

export const AUTO_REPLY_WINDOW_MIN = 60;
export const MAX_AUTO_REPLIES_PER_WINDOW = 20;

// Sent once when the cap trips, so the caller is never left on read.
export const LIMIT_HOLDING_REPLY =
  "Thanks for your patience. A team member will pick this up and text you back shortly.";

export const MAX_TEXT_BACKS_PER_WINDOW = 3;

// Missed-call texts already sent to this caller in the window.
export async function textBackLimitReached(
  admin: SupabaseClient,
  patientId: string,
  windowMin = AUTO_REPLY_WINDOW_MIN,
): Promise<boolean> {
  const { count } = await admin
    .from("call_events")
    .select("id", { count: "exact", head: true })
    .eq("patient_id", patientId)
    .eq("textback_sent", true)
    .gte("occurred_at", new Date(Date.now() - windowMin * 60_000).toISOString());
  return (count ?? 0) >= MAX_TEXT_BACKS_PER_WINDOW;
}

// How many AI/system messages we've sent on this conversation in the window.
export async function autoRepliesInWindow(
  admin: SupabaseClient,
  conversationId: string,
  windowMin = AUTO_REPLY_WINDOW_MIN,
): Promise<number> {
  let since = new Date(Date.now() - windowMin * 60_000).toISOString();
  // A staff text (a confirmation, a takeover reply) means a person is on the
  // thread: only count automated replies sent after it.
  const { data: lastStaff } = await admin
    .from("messages")
    .select("created_at")
    .eq("conversation_id", conversationId)
    .eq("sender", "staff")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ created_at: string }>();
  if (lastStaff?.created_at) since = lastStaff.created_at;
  const { count } = await admin
    .from("messages")
    .select("*", { count: "exact", head: true })
    .eq("conversation_id", conversationId)
    .eq("direction", "outbound")
    .in("sender", ["ai", "system"])
    .gte("created_at", since);
  return count ?? 0;
}

export async function autoReplyLimitReached(
  admin: SupabaseClient,
  conversationId: string,
): Promise<boolean> {
  return (await autoRepliesInWindow(admin, conversationId)) >= MAX_AUTO_REPLIES_PER_WINDOW;
}
