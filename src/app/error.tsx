"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/ErrorState";

// Catches failures above the dashboard's own boundary: the dashboard shell
// (loading the signed-in clinic), /admin, onboarding and the public pages.
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app] page failed to load:", error);
  }, [error]);

  return (
    <main className="min-h-screen bg-slate-50 py-8">
      <ErrorState
        digest={error.digest}
        reset={reset}
      />
    </main>
  );
}
