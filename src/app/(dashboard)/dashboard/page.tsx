import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getDashboardContext } from "@/lib/auth";
import { RealtimeRefresher } from "@/components/RealtimeRefresher";
import { UrgencyBadge, StatusBadge, ModeBadge, IntentBadge } from "@/components/ui/badges";
import { KeyFigure } from "@/components/ui/KeyFigure";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatPhone, timeAgo } from "@/lib/format";
import type { ConversationWithPatient } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function InboxPage() {
  const { clinic } = await getDashboardContext();
  const supabase = await createClient();

  const { data: conversations, error } = await supabase
    .from("conversations")
    .select("*, patient:patients(*)")
    .order("last_message_at", { ascending: false })
    .limit(100)
    .returns<ConversationWithPatient[]>();

  // An outage must not look like an empty inbox: show the error page instead.
  if (error) throw new Error(`inbox load failed: ${error.message}`);
  // Urgent conversations still waiting on the team come first, then newest first.
  const waitingUrgent = (c: { status: string; urgency_level: string }) =>
    c.status === "needs_attention" && ["emergency", "high"].includes(c.urgency_level) ? 0 : 1;
  const list = [...(conversations ?? [])].sort((a, b) => waitingUrgent(a) - waitingUrgent(b));
  const needsAttention = list.filter((c) => c.status === "needs_attention").length;
  const active = list.filter((c) => c.status === "active").length;
  const leadsCaptured = list.filter((c) => c.intake_complete).length;

  return (
    <div className="flex h-full flex-col">
      <RealtimeRefresher table="conversations" clinicId={clinic!.id} />

      <header className="border-b border-slate-200 bg-white px-8 py-5">
        <h1 className="text-xl font-semibold text-brand-900">Inbox</h1>
        {list.length > 0 ? (
          <div className="mt-4">
            <KeyFigure
              value={needsAttention}
              tone={needsAttention > 0 ? "attention" : "quiet"}
              caption={
                needsAttention === 0
                  ? "conversations waiting on your team"
                  : needsAttention === 1
                    ? "conversation needs your team"
                    : "conversations need your team"
              }
            >
              {active} still with autopilot. {leadsCaptured} of the {list.length}{" "}
              {list.length === 100 ? "latest " : ""}conversations became leads.
            </KeyFigure>
          </div>
        ) : (
          <p className="mt-1 text-sm text-slate-500">Every caller conversation, newest first.</p>
        )}
      </header>

      <div className="scroll-area flex-1 overflow-y-auto bg-slate-50 px-8 py-6">
        {list.length === 0 ? (
          <EmptyState
            title="No conversations yet"
            body="Missed calls forwarded to your Catchline number show up here as text conversations."
            actionHref="/settings"
            actionLabel="Set up call forwarding"
          />
        ) : (
          <ul className="space-y-2">
            {list.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/conversations/${c.id}`}
                  className="block rounded-lg border border-slate-200 bg-white p-4 transition-colors duration-150 hover:border-brand-400"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {c.caller_name || c.patient?.name || formatPhone(c.patient?.phone)}
                        </span>
                        {c.urgency_level !== "unknown" && <UrgencyBadge level={c.urgency_level} />}
                      </div>
                      <p className="mt-1 truncate text-sm text-slate-600">
                        {c.reason || "No reason captured yet"}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <StatusBadge status={c.status} />
                        <ModeBadge mode={c.mode} />
                        <IntentBadge intent={c.booking_intent} />
                      </div>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">
                      {timeAgo(c.last_message_at)}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

