import { redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/auth";
import { createClinic } from "@/app/(dashboard)/actions";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const { userId, email, isAdmin, clinic } = await getDashboardContext();
  if (!userId) redirect("/login");
  if (clinic) redirect("/dashboard");
  // Platform admins manage clinics from /admin; never make them a new clinic.
  if (isAdmin) redirect("/admin");

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
      <div className="w-full max-w-[460px]">
        <div className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/catchline-mark-2026-12.png" alt="" className="h-[30px] w-auto" />
          <span className="text-[13px] font-semibold uppercase tracking-[0.1em] text-slate-400">
            Step 1 of 2: Set up clinic
          </span>
        </div>
        <h1 className="mt-[18px] text-[27px] font-bold tracking-tight text-brand-900">
          Let&apos;s set up your clinic
        </h1>
        <p className="mt-1.5 text-[15px] text-slate-500">
          Takes about a minute. You&apos;ll connect your phone number next.
        </p>

        <form
          action={createClinic}
          className="mt-[26px] flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
        >
          <Field label="Clinic name" name="name" placeholder="Bright Smile Dental" required />
          <Field label="Your name" name="full_name" placeholder="Dr. Jane Doe" />
          <Field
            label="Front-desk mobile"
            name="notify_phone"
            placeholder="+1 (647) 555-1234"
            hint="We text this number the moment a lead comes in."
            note="(for alerts)"
          />
          <Field
            label="Notification email"
            name="notify_email"
            type="email"
            placeholder="frontdesk@clinic.com"
          />
          <input type="hidden" name="timezone" value="America/Toronto" />
          <button
            type="submit"
            className="mt-1 w-full rounded-md bg-brand-600 px-4 py-3 font-semibold text-white transition-colors duration-150 hover:bg-brand-700"
          >
            Create my dashboard
          </button>
        </form>

        {/* Someone who clicked "Sign in" while already signed in to an account
            with no clinic lands here; show which account it is and a way out. */}
        <form action="/auth/signout" method="post" className="mt-5 text-center text-sm text-slate-500">
          Signed in as <span className="font-medium text-slate-700">{email}</span>. Not you?{" "}
          <button
            type="submit"
            className="font-medium text-brand-600 underline-offset-2 transition-colors duration-150 hover:text-brand-700 hover:underline"
          >
            Sign out
          </button>
        </form>
      </div>
    </main>
  );
}

function Field({
  label,
  name,
  placeholder,
  type = "text",
  required,
  hint,
  note,
}: {
  label: string;
  name: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  hint?: string;
  note?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">
        {label} {note && <span className="font-normal text-slate-400">{note}</span>}
      </label>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none transition-colors duration-150 focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
      />
      {hint && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}
