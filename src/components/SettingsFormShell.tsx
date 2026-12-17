"use client";

// Client wrapper for the clinic settings form, so the Save button can show
// "Saving...", then "Settings saved" (or what went wrong) next to it. The
// form fields stay server-rendered; only this shell and the button run here.
import { createContext, useContext, useEffect, useState, useTransition } from "react";
import type { SaveResult } from "@/app/(dashboard)/actions";

type SaveState = { pending: boolean; result: SaveResult | null };
const SaveContext = createContext<SaveState>({ pending: false, result: null });

export function SettingsFormShell({
  action,
  className,
  children,
}: {
  action: (formData: FormData) => Promise<SaveResult>;
  className?: string;
  children: React.ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<SaveResult | null>(null);

  // A plain success note fades after a few seconds; warnings and errors stay
  // until the next save so they can be read.
  useEffect(() => {
    if (!result?.ok || result.warning) return;
    const t = setTimeout(() => setResult(null), 4000);
    return () => clearTimeout(t);
  }, [result]);

  function submit(formData: FormData) {
    setResult(null);
    startTransition(async () => {
      try {
        setResult(await action(formData));
      } catch {
        setResult({ ok: false, error: "Settings were not saved. Check your connection and try again." });
      }
    });
  }

  return (
    <SaveContext.Provider value={{ pending, result }}>
      <form action={submit} className={className}>
        {children}
      </form>
    </SaveContext.Provider>
  );
}

export function SaveSettingsButton() {
  const { pending, result } = useContext(SaveContext);
  const tone = !result ? "" : !result.ok ? "text-red-700" : result.warning ? "text-amber-800" : "text-emerald-700";
  const text = !result
    ? ""
    : !result.ok
      ? result.error
      : result.warning ?? "Settings saved";

  return (
    <div className="flex flex-wrap items-center gap-4">
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-brand-600 px-6 py-3 font-medium text-white transition-colors duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Saving..." : "Save settings"}
      </button>
      <p role="status" aria-live="polite" className={`text-sm font-medium transition-opacity duration-150 ${tone}`}>
        {text}
      </p>
    </div>
  );
}
