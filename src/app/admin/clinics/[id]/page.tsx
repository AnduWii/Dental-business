import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/auth";
import { updateClinicAsAdmin } from "@/app/(dashboard)/actions";
import { ClinicSettingsForm } from "@/components/ClinicSettingsForm";
import { env } from "@/lib/env";
import { formatPhone, timeAgo } from "@/lib/format";
import { PilotControl } from "@/components/PilotControl";
import { AdminActionForm } from "@/components/AdminActionForm";
import { provisionNumberAsAdmin, setPriceAsAdmin } from "@/app/admin/clinic-actions";
import { areaCodeFrom } from "@/lib/provision";
import {
  formatPilotDate,
  formatPrice,
  monthlyPriceCents,
  pilotEndsAt,
  pilotLabel,
  pilotState,
} from "@/lib/pilot";
import type { Clinic, ConversationWithPatient } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminClinicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isAdminEmail(user.email)) redirect("/dashboard");

  // Admin reads any clinic via the service role (not a member → bypass RLS).
  const admin = createAdminClient();
  const { data: clinic } = await admin
    .from("clinics")
    .select("*")
    .eq("id", id)
    .maybeSingle<Clinic>();
  if (!clinic) notFound();

  const { data: convos } = await admin
    .from("conversations")
    .select("*, patient:patients(*)")
    .eq("clinic_id", clinic.id)
    .order("last_message_at", { ascending: false })
    .limit(10)
    .returns<ConversationWithPatient[]>();

  const recent = convos ?? [];
  const now = new Date();

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <div>
            <Link href="/admin" className="text-sm text-slate-500 hover:text-slate-700">
              ← Back to Admin
            </Link>
            <h1 className="text-lg font-semibold text-slate-900">{clinic.name}</h1>
          </div>
          <span className="rounded-full bg-slate-900 px-2 py-0.5 text-xs font-medium text-white">
            Admin
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-8 px-6 py-8">
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Recent conversations
          </h2>
          {recent.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">No conversations yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {recent.map((c) => (
                <li key={c.id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="font-medium text-slate-900">
                      {c.caller_name || c.patient?.name || formatPhone(c.patient?.phone)}
                    </span>
                    <span className="shrink-0 text-slate-400">{timeAgo(c.last_message_at)}</span>
                  </div>
                  <p className="truncate text-slate-600">{c.reason || "-"}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Get them live</h2>

          <div className="mt-4">
            <p className="text-sm font-medium text-slate-700">Official pilot</p>
            <div className="mt-1.5">
              <PilotControl
                clinicId={clinic.id}
                clinicName={clinic.name}
                state={pilotState(clinic, now)}
                label={pilotLabel(clinic, now)}
                endsIfStartedToday={formatPilotDate(pilotEndsAt(now), clinic.timezone)}
                hasNumber={Boolean(clinic.twilio_number)}
                showReset
              />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Start it the day their forwarding is on. No card is taken. When it ends, their
              dashboard asks them to subscribe at the price below.
            </p>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-5">
            <p className="text-sm font-medium text-slate-700">Catchline number</p>
            {clinic.twilio_number ? (
              <p className="mt-1.5 text-sm text-slate-700">
                {formatPhone(clinic.twilio_number)}{" "}
                <span className="text-slate-600">(change it in the settings below)</span>
              </p>
            ) : (
              <AdminActionForm
                action={provisionNumberAsAdmin}
                buttonLabel="Buy a number"
                pendingLabel="Buying..."
                confirmMessage={`Buy a Canadian number for "${clinic.name}"? It costs about $1.15 a month on the Twilio account, and both webhooks are set automatically.`}
              >
                <input type="hidden" name="clinic_id" value={clinic.id} />
                <label className="mt-1.5 block text-xs text-slate-600" htmlFor="area_code">
                  Area code (blank uses the front-desk mobile&apos;s, then nearby Toronto codes)
                </label>
                <input
                  id="area_code"
                  name="area_code"
                  inputMode="numeric"
                  maxLength={3}
                  defaultValue={areaCodeFrom(clinic.notify_phone) ?? ""}
                  placeholder="647"
                  className="mt-1 w-24 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </AdminActionForm>
            )}
          </div>

          <div className="mt-5 border-t border-slate-100 pt-5">
            <AdminActionForm action={setPriceAsAdmin} buttonLabel="Save price" pendingLabel="Saving...">
              <input type="hidden" name="clinic_id" value={clinic.id} />
              <label className="block text-sm font-medium text-slate-700" htmlFor="monthly_price">
                Agreed monthly price (CAD)
              </label>
              <input
                id="monthly_price"
                name="monthly_price"
                defaultValue={clinic.monthly_price_cents ? String(clinic.monthly_price_cents / 100) : ""}
                placeholder={String(monthlyPriceCents({}) / 100)}
                className="mt-1 w-32 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
              <p className="mt-1.5 text-xs text-slate-600">
                They will be charged {formatPrice(monthlyPriceCents(clinic))} a month. Blank means the
                default.
              </p>
            </AdminActionForm>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Configure this clinic (free setup)
          </h2>
          <ClinicSettingsForm clinic={clinic} action={updateClinicAsAdmin} appUrl={env.appUrl()} />
        </section>
      </div>
    </main>
  );
}
