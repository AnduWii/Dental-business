"use client";

import { useTransition } from "react";
import { resetPilotAsAdmin, startPilotAsAdmin } from "@/app/admin/clinic-actions";
import { PILOT_DAYS, PILOT_GRACE_DAYS, type PilotState } from "@/lib/pilot";

// The admin's pilot switch for one clinic: a "Start official pilot" button
// while nothing has started, otherwise the pilot's status. Starting asks
// first and spells out what happens on day 14. Reset undoes a mistaken start.
export function PilotControl({
  clinicId,
  clinicName,
  state,
  label,
  endsIfStartedToday,
  hasNumber,
  showReset = false,
}: {
  clinicId: string;
  clinicName: string;
  state: PilotState;
  label: string;
  endsIfStartedToday: string;
  hasNumber: boolean;
  showReset?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const canStart = state === "not_started" || state === "ended";

  function onStart() {
    const msg =
      `${state === "ended" ? "Restart" : "Start"} the ${PILOT_DAYS}-day pilot for "${clinicName}" now?\n\n` +
      `It ends on ${endsIfStartedToday}. No card is taken. After that, their dashboard asks them to ` +
      `subscribe before they can use it, and their text line pauses ${PILOT_GRACE_DAYS} days later ` +
      "if they haven't." +
      (hasNumber ? "" : "\n\nThis clinic has no Catchline number yet, so nothing will reach them until it does.");
    if (!window.confirm(msg)) return;
    startTransition(async () => {
      const r = await startPilotAsAdmin(clinicId);
      if (!r.ok) window.alert(`Could not start the pilot: ${r.error}`);
    });
  }

  function onReset() {
    if (!window.confirm(`Clear the pilot dates for "${clinicName}"? They will never be asked to pay until you start it again.`)) return;
    startTransition(async () => {
      const r = await resetPilotAsAdmin(clinicId);
      if (!r.ok) window.alert(`Could not reset the pilot: ${r.error}`);
    });
  }

  const tone = state === "ended" ? "text-amber-800" : state === "payment_problem" ? "text-red-700" : "text-slate-600";

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {state !== "not_started" ? <span className={`text-xs font-medium ${tone}`}>{label}</span> : null}
      {canStart ? (
        <button
          type="button"
          disabled={pending}
          onClick={onStart}
          className="rounded-md border border-brand-600 px-2.5 py-1 text-xs font-semibold text-brand-700 transition-colors duration-150 hover:bg-brand-50 disabled:opacity-60"
        >
          {pending ? "Starting..." : state === "ended" ? "Restart pilot" : "Start official pilot"}
        </button>
      ) : null}
      {showReset && state !== "not_started" && state !== "paying" && state !== "payment_problem" ? (
        <button
          type="button"
          disabled={pending}
          onClick={onReset}
          className="text-xs font-medium text-slate-600 underline underline-offset-2 transition-colors duration-150 hover:text-slate-900 disabled:opacity-60"
        >
          Reset pilot
        </button>
      ) : null}
    </span>
  );
}
