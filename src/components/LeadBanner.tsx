import { UrgencyBadge } from "@/components/ui/badges";
import type { UrgencyLevel } from "@/lib/types";

// The key facts of a lead, pinned over the text thread (owner, 2026-12-07):
// when they'd like to come in, how urgent it is, and why they called. Fills
// in as the intake captures each one (the page refreshes on realtime).
// The preferred time is the caller's preference only; staff confirm the slot.
export function LeadBanner({
  preferredTime,
  urgency,
  reason,
}: {
  preferredTime: string | null | undefined;
  urgency: UrgencyLevel;
  reason: string | null;
}) {
  const emergency = urgency === "emergency";
  return (
    <div
      className={`flex flex-wrap items-center gap-x-6 gap-y-2 border-b px-6 py-3 text-sm ${
        emergency ? "border-red-200 bg-red-50" : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-baseline gap-2">
        <span className="text-slate-500">Preferred time</span>
        <span className={preferredTime ? "font-medium text-brand-900" : "text-slate-400"}>
          {preferredTime || "Not given yet"}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-slate-500">Urgency</span>
        <UrgencyBadge level={urgency} />
      </div>
      <div className="flex min-w-0 flex-1 items-baseline gap-2">
        <span className="shrink-0 text-slate-500">Reason</span>
        <span className={`truncate ${reason ? "font-medium text-brand-900" : "text-slate-400"}`} title={reason || undefined}>
          {reason || "Not given yet"}
        </span>
      </div>
    </div>
  );
}
