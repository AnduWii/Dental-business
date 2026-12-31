import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PaymentLanding } from "@/components/PaymentLanding";
import { stripeConfigured } from "@/lib/stripe";
import { BillingActions } from "@/components/BillingActions";
import { KeyFigure } from "@/components/ui/KeyFigure";
import { BRAND } from "@/lib/constants";
import {
  PILOT_DAYS,
  formatPilotDate,
  formatPrice,
  linePausedForPayment,
  linePausesAt,
  monthlyPriceCents,
} from "@/lib/pilot";
import type { Clinic } from "@/lib/types";

// Shown in place of the dashboard once a clinic's official pilot has ended and
// it has not subscribed. Leads with what the pilot caught, then the price and
// one button. This is the first time the clinic is asked for a card.
export async function PilotPaywall({ clinic }: { clinic: Clinic }) {
  const tz = clinic.timezone || "America/Toronto";
  const ends = new Date(clinic.pilot_ends_at as string);
  const started = new Date(ends.getTime() - PILOT_DAYS * 24 * 60 * 60 * 1000).toISOString();

  // Clinic-scoped reads (RLS). A failed count throws to error.tsx rather than
  // telling the clinic its pilot caught nothing.
  const supabase = await createClient();
  const [calls, leads] = await Promise.all([
    supabase
      .from("call_events")
      .select("*", { count: "exact", head: true })
      .eq("clinic_id", clinic.id)
      .eq("textback_sent", true)
      .gte("occurred_at", started)
      .lte("occurred_at", ends.toISOString()),
    supabase
      .from("conversations")
      .select("*", { count: "exact", head: true })
      .eq("clinic_id", clinic.id)
      .eq("intake_complete", true)
      .gte("created_at", started)
      .lte("created_at", ends.toISOString()),
  ]);
  if (calls.error) throw new Error(`pilot call count failed: ${calls.error.message}`);
  if (leads.error) throw new Error(`pilot lead count failed: ${leads.error.message}`);
  return (
    <PilotPaywallView
      clinic={clinic}
      started={started}
      missed={calls.count ?? 0}
      captured={leads.count ?? 0}
    />
  );
}

// The screen itself, from numbers already loaded.
export function PilotPaywallView({
  clinic,
  started,
  missed,
  captured,
}: {
  clinic: Clinic;
  started: string;
  missed: number;
  captured: number;
}) {
  const tz = clinic.timezone || "America/Toronto";
  const ends = new Date(clinic.pilot_ends_at as string);
  const price = formatPrice(monthlyPriceCents(clinic));
  const paused = linePausedForPayment(clinic);
  const pausesOn = linePausesAt(clinic);

  return (
    <div className="scroll-area h-full overflow-y-auto bg-slate-50">
      <div className="mx-auto max-w-2xl px-8 py-12">
        <Suspense fallback={null}>
          <PaymentLanding />
        </Suspense>
        <h1 className="text-2xl font-semibold text-brand-900">Your pilot has ended</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
          Your {PILOT_DAYS} days ran from {formatPilotDate(started, tz)} to {formatPilotDate(ends, tz)}.
          Subscribe to keep your inbox and keep texting back the calls you miss.
        </p>

        <div className="mt-8 rounded-lg border border-slate-200 bg-white px-6 py-5">
          <KeyFigure
            value={missed}
            tone={missed > 0 ? "default" : "quiet"}
            caption={missed === 1 ? "missed call texted back" : "missed calls texted back"}
          >
            {captured === 0
              ? "No caller finished the full intake during the pilot."
              : `${captured} ${captured === 1 ? "caller" : "callers"} left their name and reason for your team.`}
          </KeyFigure>
        </div>

        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6">
          <p className="text-lg font-semibold text-brand-900">
            {price} CAD a month
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            No contract. Cancel any time from Billing.
          </p>
          <p
            className={`mt-4 rounded-md px-4 py-3 text-sm leading-relaxed ${
              paused ? "bg-amber-50 text-amber-900" : "bg-slate-50 text-slate-700"
            }`}
          >
            {paused
              ? "Your text line is paused, so missed callers are not getting a text back. It turns back on as soon as you subscribe."
              : `Your text line keeps answering missed callers until ${pausesOn ? formatPilotDate(pausesOn, tz) : "soon"}. Subscribe before then so nothing stops.`}
          </p>
          <div className="mt-6">
            {stripeConfigured() ? (
              <BillingActions hasCustomer={Boolean(clinic.stripe_customer_id)} />
            ) : (
              <p className="text-sm leading-relaxed text-slate-700">
                Online payment is not switched on yet. Call{" "}
                <a href={BRAND.phoneHref} className="font-medium underline underline-offset-2">
                  {BRAND.phone}
                </a>{" "}
                or email{" "}
                <a href={`mailto:${BRAND.supportEmail}`} className="font-medium underline underline-offset-2">
                  {BRAND.supportEmail}
                </a>{" "}
                and we will set it up with you.
              </p>
            )}
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-600">
          Payments are processed by Stripe. We never see or store your card details.
        </p>
      </div>
    </div>
  );
}
