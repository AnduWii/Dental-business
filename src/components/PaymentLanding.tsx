"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

// Stripe sends the clinic back here (?status=success) a moment before its
// webhook marks them as paying. Instead of showing the payment screen again,
// say so and re-check every few seconds until it lands (about a minute max).
export function PaymentLanding() {
  const params = useSearchParams();
  const router = useRouter();
  const justPaid = params.get("status") === "success";
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    if (!justPaid) return;
    let tries = 0;
    const t = setInterval(() => {
      tries += 1;
      if (tries > 20) {
        clearInterval(t);
        setGaveUp(true);
        return;
      }
      router.refresh();
    }, 3000);
    return () => clearInterval(t);
  }, [justPaid, router]);

  if (!justPaid) return null;
  return (
    <p role="status" className="mb-6 rounded-md bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
      {gaveUp
        ? "Stripe has your payment but has not confirmed it to us yet. Refresh in a minute, or contact us if this stays."
        : "Payment received. Turning your dashboard back on..."}
    </p>
  );
}
