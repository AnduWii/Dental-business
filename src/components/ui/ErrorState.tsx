"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

// What a page shows when its data could not load (an error.tsx boundary).
// Says what happened in plain words and offers Retry.
// Never shows a raw exception. The reference lets us find it in the logs.
export function ErrorState({
  title = "We couldn't reach your data",
  body = "Check your connection and try again. If it keeps happening, tell us and we'll look right away.",
  digest,
  reset,
}: {
  title?: string;
  body?: string;
  digest?: string;
  reset: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  // Server Component errors need a fresh render from the server, not just a
  // reset of the client boundary.
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <div className="mx-auto mt-24 max-w-[34em] px-8 text-center" role="alert">
      <p className="text-lg font-semibold text-slate-800">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{body}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
        <button
          type="button"
          onClick={retry}
          disabled={pending}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-700 disabled:opacity-60"
        >
          {pending ? "Trying again..." : "Try again"}
        </button>
        <a
          href="/contact"
          className="text-sm font-medium text-slate-600 underline-offset-4 transition-colors duration-150 hover:text-slate-900 hover:underline"
        >
          Still not working? Tell us
        </a>
      </div>
      {digest ? <p className="mt-6 text-xs text-slate-400">Reference {digest}</p> : null}
    </div>
  );
}
