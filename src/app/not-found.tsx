import Link from "next/link";

// Site-wide 404: a plain message and a way back, instead of the bare
// framework page.
export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-8">
      <div className="max-w-[30em] text-center">
        <h1 className="font-display text-[32px] leading-[1.15] text-brand-900">
          This page isn&apos;t here
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-slate-600">
          The link may be old or mistyped.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          <Link
            href="/"
            className="rounded-md bg-brand-600 px-5 py-2.5 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-brand-700"
          >
            Go to the home page
          </Link>
          <Link
            href="/dashboard"
            className="text-[15px] font-medium text-slate-600 underline-offset-4 transition-colors duration-150 hover:text-slate-900 hover:underline"
          >
            Open your dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
