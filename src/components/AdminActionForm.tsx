"use client";

import { useState, useTransition } from "react";
import type { AdminResult } from "@/app/admin/clinic-actions";

// A small admin form that runs one server action, shows "Working..." while
// it runs, then says what happened next to the button. An optional confirm
// message is asked first (used before anything that costs money).
export function AdminActionForm({
  action,
  buttonLabel,
  pendingLabel,
  confirmMessage,
  className = "",
  children,
}: {
  action: (formData: FormData) => Promise<AdminResult>;
  buttonLabel: string;
  pendingLabel: string;
  confirmMessage?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<AdminResult | null>(null);

  function submit(formData: FormData) {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setResult(null);
    startTransition(async () => {
      try {
        setResult(await action(formData));
      } catch {
        setResult({ ok: false, error: "That did not go through. Check your connection and try again." });
      }
    });
  }

  return (
    <form action={submit} className={className}>
      {children}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? pendingLabel : buttonLabel}
        </button>
        {result ? (
          <p
            role="status"
            aria-live="polite"
            className={`text-sm font-medium ${result.ok ? "text-emerald-700" : "text-red-700"}`}
          >
            {result.ok ? result.message ?? "Done" : result.error}
          </p>
        ) : null}
      </div>
    </form>
  );
}
