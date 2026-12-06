import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getDashboardContext } from "@/lib/auth";
import { RealtimeRefresher } from "@/components/RealtimeRefresher";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatPhone, formatDateTime } from "@/lib/format";
import type { CallEvent, Patient } from "@/lib/types";

export const dynamic = "force-dynamic";

type Row = CallEvent & { patient: Patient | null };

export default async function MissedCallsPage() {
  const { clinic } = await getDashboardContext();
  const supabase = await createClient();

  const { data: calls } = await supabase
    .from("call_events")
    .select("*, patient:patients(*)")
    .order("occurred_at", { ascending: false })
    .limit(200)
    .returns<Row[]>();

  const list = calls ?? [];
  // Count "today" in the clinic's timezone, not the server's (Vercel runs UTC,
  // so late-evening calls would otherwise roll into tomorrow).
  const tz = clinic!.timezone || "America/Toronto";
  const dayInTz = (d: string | number) => new Date(d).toLocaleDateString("en-CA", { timeZone: tz });
  const today = list.filter((c) => dayInTz(c.occurred_at) === dayInTz(Date.now())).length;

  return (
    <div className="flex h-full flex-col">
      <RealtimeRefresher table="conversations" clinicId={clinic!.id} />
      <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-8 sm:py-5">
        <h1 className="text-xl font-semibold text-brand-900">Missed calls</h1>
        <p className="mt-2 text-sm text-slate-600">
          <strong>{today}</strong> today, <strong>{list.length}</strong> recorded.
        </p>
      </header>

      <div className="scroll-area flex-1 overflow-y-auto bg-slate-50 px-4 py-5 sm:px-8 sm:py-6">
        {list.length === 0 ? (
          <EmptyState
            title="No missed calls yet"
            body="Unanswered calls forwarded to Catchline show up here, with whether the text-back went out."
            actionHref="/settings"
            actionLabel="Check your phone setup"
          />
        ) : (
          <>
          {/* Phones: one card per call. From `sm` up: the table. */}
          <ul className="space-y-2 sm:hidden">
            {list.map((c) => {
              const inner = (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0 break-words font-medium">
                      {c.patient?.name || formatPhone(c.from_number)}
                    </span>
                    {c.textback_sent ? (
                      <span className="shrink-0 text-xs font-medium text-green-700">Text-back sent</span>
                    ) : (
                      <span className="shrink-0 text-xs text-slate-400">No text-back</span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-3 text-sm text-slate-600">
                    <span>{formatDateTime(c.occurred_at)}</span>
                    {c.conversation_id ? <span className="text-brand-600">View</span> : null}
                  </div>
                </>
              );
              return (
                <li key={c.id}>
                  {c.conversation_id ? (
                    <Link
                      href={`/conversations/${c.conversation_id}`}
                      className="block rounded-lg border border-slate-200 bg-white p-4 transition-colors duration-150 hover:border-brand-400"
                    >
                      {inner}
                    </Link>
                  ) : (
                    <div className="rounded-lg border border-slate-200 bg-white p-4">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
          <table className="hidden w-full overflow-hidden rounded-lg sm:table border border-slate-200 bg-white text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Caller</th>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Text-back</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium">
                    {c.patient?.name || formatPhone(c.from_number)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDateTime(c.occurred_at)}</td>
                  <td className="px-4 py-3">
                    {c.textback_sent ? (
                      <span className="text-green-700">Sent</span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {c.conversation_id && (
                      <Link
                        href={`/conversations/${c.conversation_id}`}
                        className="text-brand-600 hover:underline"
                      >
                        View
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </>
        )}
      </div>
    </div>
  );
}
