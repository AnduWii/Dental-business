"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/ErrorState";

// A dashboard page's data failed to load (for example the database is paused
// or unreachable). The sidebar stays; the page area explains and offers Retry,
// instead of showing an empty inbox that looks like "no calls".
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[dashboard] page failed to load:", error);
  }, [error]);

  return <ErrorState digest={error.digest} reset={reset} />;
}
