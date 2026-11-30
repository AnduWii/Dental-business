"use client";

import { useState, useTransition } from "react";
import { checkWebhooks, repointWebhooks, type WebhookReport } from "@/app/admin/webhook-actions";

// Admin panel: check where every clinic's Twilio number sends calls and texts,
// and re-point them all at the current site address in one click.
export function WebhookPanel() {
  const [report, setReport] = useState<WebhookReport | null>(null);
  const [pending, startTransition] = useTransition();

  const needs = report?.rows?.filter((r) => r.status === "needs_update").length ?? 0;

  function onCheck() {
    startTransition(async () => setReport(await checkWebhooks()));
  }

  function onRepoint() {
    if (!report?.targets) return;
    const ok = window.confirm(
      `Re-point ${needs} number(s) to:\n\n${report.targets.voiceUrl}\n${report.targets.smsUrl}\n\n` +
        "Only do this once the site loads at that address. Live calls and texts follow immediately.",
    );
    if (!ok) return;
    startTransition(async () => setReport(await repointWebhooks()));
  }

  return (
    <section className="mt-8 rounded-lg border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Phone number webhooks</h2>
          <p className="mt-1 max-w-xl text-sm text-slate-500">
            Every clinic number must send calls and texts to this site. After a domain change,
            update NEXT_PUBLIC_APP_URL in Vercel, redeploy, then check and re-point here.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onCheck}
            disabled={pending}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 disabled:opacity-50"
          >
            {pending ? "Working…" : "Check numbers"}
          </button>
          <button
            onClick={onRepoint}
            disabled={pending || needs === 0}
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-700 disabled:opacity-40"
          >
            Re-point {needs > 0 ? `${needs} number${needs === 1 ? "" : "s"}` : "numbers"}
          </button>
        </div>
      </div>

      {report?.error && <p className="mt-4 text-sm text-red-700">Error: {report.error}</p>}

      {report?.targets && (
        <p className="mt-4 text-xs text-slate-500">
          Target: <span className="font-mono">{report.targets.voiceUrl}</span> and{" "}
          <span className="font-mono">{report.targets.smsUrl}</span>
        </p>
      )}

      {report?.updated !== undefined && (
        <p className="mt-2 text-sm text-slate-700">
          Re-pointed {report.updated} number{report.updated === 1 ? "" : "s"}.
          {report.failed && report.failed.length > 0 &&
            ` Failed: ${report.failed.map((f) => `${f.phoneNumber} (${f.error})`).join(", ")}`}
        </p>
      )}

      {report?.rows && (
        <table className="mt-4 w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="py-2 font-medium">Clinic</th>
              <th className="py-2 font-medium">Number</th>
              <th className="py-2 font-medium">Status</th>
              <th className="py-2 font-medium">Calls currently go to</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {report.rows.length === 0 && (
              <tr>
                <td colSpan={4} className="py-4 text-slate-400">
                  No clinic has a Catchline number yet.
                </td>
              </tr>
            )}
            {report.rows.map((r) => (
              <tr key={r.phoneNumber}>
                <td className="py-2 text-slate-900">{r.clinicName}</td>
                <td className="py-2 font-mono text-slate-600">{r.phoneNumber}</td>
                <td className="py-2">
                  {r.status === "ok" && <span className="text-emerald-700">Correct</span>}
                  {r.status === "needs_update" && <span className="text-amber-700">Needs update</span>}
                  {r.status === "not_in_account" && <span className="text-red-700">Not found</span>}
                  {r.note && <div className="text-xs text-slate-500">{r.note}</div>}
                </td>
                <td className="break-all py-2 font-mono text-xs text-slate-500">
                  {r.currentVoiceUrl || "none"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
