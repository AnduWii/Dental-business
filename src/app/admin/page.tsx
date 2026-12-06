import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { BRAND } from "@/lib/constants";
import { ClinicRowMenu } from "@/components/ClinicRowMenu";
import { WebhookPanel } from "@/components/WebhookPanel";
import type { Clinic } from "@/lib/types";

export const dynamic = "force-dynamic";

async function countFor(
  admin: ReturnType<typeof createAdminClient>,
  table: "conversations" | "call_events",
  clinicId: string,
  extra?: (q: any) => any,
) {
  let q = admin.from(table).select("*", { count: "exact", head: true }).eq("clinic_id", clinicId);
  if (extra) q = extra(q);
  const { count } = await q;
  return count ?? 0;
}

export default async function AdminPage() {
  // Gate: must be signed in AND a platform admin.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isAdminEmail(user.email)) redirect("/dashboard");

  // Cross-tenant read via the service role (RLS bypassed, admins only).
  const admin = createAdminClient();
  const { data: clinics } = await admin
    .from("clinics")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<Clinic[]>();

  const rows = await Promise.all(
    (clinics ?? []).map(async (c) => ({
      clinic: c,
      conversations: await countFor(admin, "conversations", c.id),
      leads: await countFor(admin, "conversations", c.id, (q) => q.eq("intake_complete", true)),
      missed: await countFor(admin, "call_events", c.id),
    })),
  );

  // Website contact-form messages (saved to the audit log by /api/contact).
  const { data: contactRows } = await admin
    .from("audit_log")
    .select("created_at, metadata")
    .eq("action", "contact.submit")
    .order("created_at", { ascending: false })
    .limit(25);

  const totals = rows.reduce(
    (a, r) => ({
      clinics: a.clinics + 1,
      conversations: a.conversations + r.conversations,
      leads: a.leads + r.leads,
      missed: a.missed + r.missed,
    }),
    { clinics: 0, conversations: 0, leads: 0, missed: 0 },
  );

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex shrink-0 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/catchline-mark-2026-12.png" alt="" className="h-7 w-auto" />
            <span className="text-lg font-semibold text-brand-700">{BRAND.name}</span>
            <span className="rounded-full bg-slate-900 px-2 py-0.5 text-xs font-medium text-white">
              Admin
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm sm:gap-4">
            <Link href="/dashboard" className="whitespace-nowrap py-2 text-slate-600 hover:text-slate-900">
              <span className="sm:hidden">Dashboard</span>
              <span className="hidden sm:inline">My dashboard</span>
            </Link>
            <form action="/auth/signout" method="post">
              <button className="whitespace-nowrap py-2 text-slate-500 hover:text-slate-700">Sign out</button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="text-xl font-semibold text-slate-900">Platform overview</h1>
        <p className="mt-1 break-all text-sm text-slate-500">Signed in as {user.email}</p>

        {/* Totals */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Clinics" value={totals.clinics} />
          <Stat label="Conversations" value={totals.conversations} />
          <Stat label="Leads captured" value={totals.leads} />
          <Stat label="Missed calls" value={totals.missed} />
        </div>

        {/* Clinics table */}
        {/* No overflow-hidden here: the row menus must be able to overhang the
            container. Corners are rounded on the head cells instead. */}
        {/* Phones: one card per clinic (audit 2026-12-06, finding 5). */}
        <ul className="mt-8 space-y-3 sm:hidden">
          {rows.length === 0 ? (
            <li className="rounded-lg border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-400">
              No clinics yet.{" "}
              <Link href="/onboarding" className="text-brand-600 underline">
                Create one
              </Link>
              .
            </li>
          ) : (
            rows.map((r) => (
              <li key={r.clinic.id} className="rounded-lg border border-slate-200 bg-white p-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/admin/clinics/${r.clinic.id}`}
                      className="break-words font-medium text-brand-700 hover:underline"
                    >
                      {r.clinic.name}
                    </Link>
                    <p className="mt-0.5 text-xs capitalize text-slate-500">
                      {r.clinic.subscription_status}, added {formatDateTime(r.clinic.created_at)}
                    </p>
                  </div>
                  <ClinicRowMenu
                    clinicId={r.clinic.id}
                    clinicName={r.clinic.name}
                    hasNumber={Boolean(r.clinic.twilio_number)}
                  />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <MiniStat label="Conversations" value={r.conversations} />
                  <MiniStat label="Leads" value={r.leads} />
                  <MiniStat label="Missed" value={r.missed} />
                </dl>
              </li>
            ))
          )}
        </ul>

        <div className="mt-8 hidden rounded-lg border border-slate-200 bg-white sm:block">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="rounded-tl-lg px-4 py-3 font-medium">Clinic</th>
                <th className="px-4 py-3 font-medium">Plan</th>
                <th className="px-4 py-3 font-medium">Conversations</th>
                <th className="px-4 py-3 font-medium">Leads</th>
                <th className="px-4 py-3 font-medium">Missed</th>
                <th className="px-4 py-3 font-medium">Added</th>
                <th className="rounded-tr-lg px-2 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No clinics yet.{" "}
                    <Link href="/onboarding" className="text-brand-600 underline">
                      Create one
                    </Link>
                    .
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.clinic.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium">
                      <Link href={`/admin/clinics/${r.clinic.id}`} className="text-brand-700 hover:underline">
                        {r.clinic.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-600">
                      {r.clinic.subscription_status}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.conversations}</td>
                    <td className="px-4 py-3 text-slate-600">{r.leads}</td>
                    <td className="px-4 py-3 text-slate-600">{r.missed}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDateTime(r.clinic.created_at)}</td>
                    <td className="px-2 py-3 text-right">
                      <ClinicRowMenu
                        clinicId={r.clinic.id}
                        clinicName={r.clinic.name}
                        hasNumber={Boolean(r.clinic.twilio_number)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <WebhookPanel />

        <section className="mt-8 rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Website messages</h2>
          <p className="mt-1 text-sm text-slate-500">
            From the contact form, newest first. Each one is also emailed to the team inbox when
            email is set up.
          </p>
          {(contactRows ?? []).length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">No messages yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {(contactRows ?? []).map((r, i) => {
                const m = (r.metadata || {}) as Record<string, string | null>;
                return (
                  <li key={i} className="py-3 text-sm">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-medium text-slate-900">
                        {m.name} {m.clinic ? <span className="text-slate-500">, {m.clinic}</span> : null}
                      </span>
                      <span className="text-xs text-slate-500">{formatDateTime(r.created_at)}</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      <a href={`mailto:${m.email}`} className="break-all underline">{m.email}</a>
                      {m.phone ? `, ${m.phone}` : ""}, {m.topic}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">{m.message}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-2xl font-semibold text-slate-900">{value}</p>
      <p className="mt-1 text-sm text-slate-500">{label}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse rounded-md bg-slate-50 px-2 py-2">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-base font-semibold text-slate-900">{value}</dd>
    </div>
  );
}
