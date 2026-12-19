import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getDashboardContext } from "@/lib/auth";
import { RealtimeRefresher } from "@/components/RealtimeRefresher";
import { EmptyState } from "@/components/ui/EmptyState";
import { KeyFigure } from "@/components/ui/KeyFigure";
import { formatPhone } from "@/lib/format";
import { formatSlot } from "@/lib/booking";
import type { Appointment, Patient } from "@/lib/types";

export const dynamic = "force-dynamic";

type Row = Appointment & { patient: Patient | null };

export default async function AppointmentsPage() {
  const { clinic } = await getDashboardContext();
  const supabase = await createClient();
  const tz = clinic!.timezone || "America/Toronto";

  const { data, error } = await supabase
    .from("appointments")
    .select("*, patient:patients(*)")
    .in("status", ["pending", "confirmed", "waitlisted"])
    .gte("start_at", new Date(Date.now() - 86_400_000).toISOString())
    .order("start_at", { ascending: true })
    .limit(200)
    .returns<Row[]>();

  if (error) throw new Error(`appointments load failed: ${error.message}`);
  const list = data ?? [];
  const pending = list.filter((a) => a.status === "pending").length;
  const waiting = list.filter((a) => a.status === "waitlisted").length;

  return (
    <div className="flex h-full flex-col">
      <RealtimeRefresher table="appointments" clinicId={clinic!.id} />
      <header className="border-b border-slate-200 bg-white px-8 py-5">
        <h1 className="text-xl font-semibold text-brand-900">Appointment requests</h1>
        {list.length > 0 ? (
          <div className="mt-4">
            <KeyFigure
              value={pending}
              tone={pending > 0 ? "attention" : "quiet"}
              caption={pending === 1 ? "request waiting for you to confirm" : "requests waiting for you to confirm"}
            >
              {waiting > 0
                ? `${waiting} more ${waiting === 1 ? "caller is" : "callers are"} on a waitlist for a time someone else reserved first.`
                : null}
            </KeyFigure>
          </div>
        ) : (
          <p className="mt-1 text-sm text-slate-500">Times callers asked for, until your team confirms them.</p>
        )}
      </header>

      <div className="scroll-area flex-1 overflow-y-auto bg-slate-50 px-8 py-6">
        {list.length === 0 ? (
          <EmptyState
            title="No appointment requests"
            body="When autopilot takes a request, it shows here until your team confirms it."
            actionHref="/settings"
            actionLabel="Set up appointment requests"
          />
        ) : (
          <table className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Patient</th>
                <th className="px-4 py-3 font-medium">Time</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-medium">
                    {a.patient?.name || formatPhone(a.patient?.phone)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatSlot(a.start_at, tz)}</td>
                  <td className="px-4 py-3">
                    {a.status === "pending" ? (
                      <span className="text-amber-700">Pending</span>
                    ) : a.status === "waitlisted" ? (
                      <span className="text-slate-500">Waitlist</span>
                    ) : (
                      <span className="text-emerald-700">Confirmed</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {a.conversation_id && (
                      <Link
                        href={`/conversations/${a.conversation_id}`}
                        className="text-brand-600 hover:underline"
                      >
                        {a.status === "pending" ? "Review" : "View"}
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
