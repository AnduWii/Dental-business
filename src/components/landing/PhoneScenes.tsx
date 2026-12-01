// Phone visuals drawn in the site's own style (added 2026-12-01, in place of
// a stock photo Sir rejected). Static, decorative, and built from the same
// palette, type and borders as the rest of the page: no shadow past
// shadow-sm, no glow, no blur.

function PhoneFrame({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className="relative w-full max-w-[17.5rem] rounded-[2.25rem] border border-slate-300 bg-white p-2.5 shadow-sm"
    >
      <div className="overflow-hidden rounded-[1.75rem] border border-slate-200">
        <div className="flex items-center justify-between bg-slate-50 px-5 pt-3 text-[11px] font-medium text-slate-500">
          <span>12:40</span>
          <span className="h-1.5 w-12 rounded-full bg-slate-200" aria-hidden="true" />
          <span className="font-mono">5G</span>
        </div>
        {children}
      </div>
    </div>
  );
}

/** The front desk's side: the page they get once intake is done.
 *  Mirrors the real paging text in src/lib/notify.ts. */
export function DeskPagePhone() {
  return (
    <PhoneFrame label="A text message to the front desk saying: New patient lead, Sam Lee, cleaning this month, ready to book">
      <div className="min-h-[25rem] bg-slate-50 px-4 pb-6 pt-6">
        <p className="text-center text-[12px] font-medium text-slate-500">Front desk phone</p>
        <p className="mt-1 text-center font-mono text-[10px] text-slate-400">Today 12:41</p>
        <div className="mt-5 max-w-[92%] rounded-lg rounded-bl-sm border border-slate-200 bg-white px-3.5 py-3 text-[13px] leading-snug text-brand-900">
          <p className="font-semibold">New patient lead</p>
          <p className="mt-1 text-slate-700">Sam Lee, cleaning this month (ready to book)</p>
          <p className="mt-2 break-all text-brand-600">Open: catchlineservices.com/conversations/…</p>
        </div>
        <div className="mt-3 max-w-[92%] rounded-lg rounded-bl-sm border border-red-200 bg-white px-3.5 py-3 text-[13px] leading-snug text-brand-900">
          <p className="font-semibold text-red-800">Possible emergency</p>
          <p className="mt-1 text-slate-700">Maria Alvarez: cracked molar, in pain</p>
        </div>
        <p className="mt-5 text-center text-[11px] text-slate-400">Example data</p>
      </div>
    </PhoneFrame>
  );
}
