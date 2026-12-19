import type { ReactNode } from "react";

// The one number a page leads with (docs/15, "One key number"). Big and dark,
// with its meaning beside it, and the supporting facts as a quieter sentence
// underneath. Replaces rows of equal stat cards, where nothing led the eye.
// "tone" only colors the number when it asks for action (amber is status).
export function KeyFigure({
  value,
  caption,
  tone = "default",
  children,
}: {
  value: ReactNode;
  caption: ReactNode;
  tone?: "default" | "attention" | "quiet";
  children?: ReactNode;
}) {
  const valueColor =
    tone === "attention" ? "text-amber-700" : tone === "quiet" ? "text-slate-400" : "text-brand-900";
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className={`text-[44px] font-semibold leading-none tracking-tight tabular-nums ${valueColor}`}>
          {value}
        </span>
        <span className="text-base font-medium text-brand-900">{caption}</span>
      </p>
      {children ? <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{children}</p> : null}
    </div>
  );
}
