// Shared clinic settings form. Used by the clinic owner (/settings) and by a
// platform admin editing any clinic (/admin/clinics/[id]). The server action
// is passed in; a hidden clinic_id lets the admin action target a specific
// clinic (the owner action ignores it and uses the session).
import type { Clinic } from "@/lib/types";
import { DEFAULT_HOURS, WEEKDAYS, parseHours } from "@/lib/booking";
import { parseRoster, ROSTER_ROWS } from "@/lib/roster";
import { AUTOMATED_NOTICE } from "@/lib/disclosure";
import type { SaveResult } from "@/app/(dashboard)/actions";
import { SaveSettingsButton, SettingsFormShell } from "@/components/SettingsFormShell";

const DAY_LABEL: Record<(typeof WEEKDAYS)[number], string> = {
  sun: "Sun",
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
};
const INPUT =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";

export function ClinicSettingsForm({
  clinic,
  action,
  appUrl,
  canEditNumber = false,
}: {
  clinic: Clinic;
  action: (formData: FormData) => Promise<SaveResult>;
  appUrl: string;
  // Platform admins only. The clinic's own save ignores these fields.
  canEditNumber?: boolean;
}) {
  const voiceUrl = `${appUrl}/api/twilio/voice`;
  const smsUrl = `${appUrl}/api/twilio/sms`;
  const hours = clinic.booking_hours ? parseHours(clinic.booking_hours) : DEFAULT_HOURS;
  const roster = parseRoster(clinic.notify_schedule);

  return (
    <SettingsFormShell action={action} className="space-y-8">
      <input type="hidden" name="clinic_id" value={clinic.id} />

      <Section title="Clinic">
        <Field label="Clinic name" name="name" defaultValue={clinic.name} required />
        <Field
          label="Timezone"
          name="timezone"
          defaultValue={clinic.timezone}
          hint="For example, America/Toronto"
        />
      </Section>

      <Section title="Phone & SMS">
        {canEditNumber ? (
          <>
            <Field
              label="Catchline phone number"
              name="twilio_number"
              defaultValue={clinic.twilio_number ?? ""}
              placeholder="+16475550100"
              hint="The number missed calls forward to and patients get texts from. Start with +1."
            />
            <Field
              label="Messaging Service SID (optional)"
              name="twilio_messaging_service_sid"
              defaultValue={clinic.twilio_messaging_service_sid ?? ""}
              placeholder="MGxxxxxxxx"
              hint="Leave blank unless we set one up for you."
            />
          </>
        ) : (
          <div>
            <p className="text-sm font-medium text-slate-700">Catchline phone number</p>
            <p className="mt-1 text-sm text-slate-900">{clinic.twilio_number ?? "Not set up yet"}</p>
            <p className="mt-1 text-xs text-slate-500">
              The number missed calls forward to and callers get texts from. We set this for you.
              Contact us to change it.
            </p>
          </div>
        )}
      </Section>

      <Section title="Where we page the front desk">
        <Field
          label="Front-desk mobile"
          name="notify_phone"
          defaultValue={clinic.notify_phone ?? ""}
          placeholder="+16475551234"
        />
        <Field
          label="Notification email"
          name="notify_email"
          type="email"
          defaultValue={clinic.notify_email ?? ""}
        />
      </Section>

      <input type="hidden" name="booking_form" value="1" />
      <Section title="Front-desk schedule">
        <p className="text-sm text-slate-600">
          Page whoever is on the front desk at the time. When nobody listed here is on, the
          front-desk mobile and email above are used. A shift that ends before it starts runs past
          midnight.
        </p>
        {Array.from({ length: ROSTER_ROWS }, (_, i) => {
          const r = roster[i];
          return (
            <fieldset key={i} className="space-y-3 rounded-lg border border-slate-200 p-4">
              <legend className="px-1 font-mono text-xs uppercase tracking-wide text-slate-500">
                Shift {i + 1}
              </legend>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm text-slate-700">
                  Name
                  <input name={`roster_${i}_name`} defaultValue={r?.name ?? ""} className={INPUT} />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-sm text-slate-700">
                    From
                    <input type="time" name={`roster_${i}_start`} defaultValue={r?.start ?? ""} className={INPUT} />
                  </label>
                  <label className="text-sm text-slate-700">
                    To
                    <input type="time" name={`roster_${i}_end`} defaultValue={r?.end ?? ""} className={INPUT} />
                  </label>
                </div>
                <label className="text-sm text-slate-700">
                  Mobile
                  <input name={`roster_${i}_phone`} defaultValue={r?.phone ?? ""} placeholder="+16475551234" className={INPUT} />
                </label>
                <label className="text-sm text-slate-700">
                  Email
                  <input type="email" name={`roster_${i}_email`} defaultValue={r?.email ?? ""} className={INPUT} />
                </label>
              </div>
              <div className="flex flex-wrap gap-3">
                {WEEKDAYS.map((d) => (
                  <label key={d} className="flex items-center gap-1.5 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      name={`roster_${i}_${d}`}
                      defaultChecked={r?.days.includes(d) ?? false}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    {DAY_LABEL[d]}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
      </Section>

      <Section title="Appointment requests">
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            name="booking_enabled"
            defaultChecked={clinic.booking_enabled ?? false}
            className="h-4 w-4 rounded border-slate-300"
          />
          <span className="text-sm text-slate-700">
            Let autopilot offer open times and take appointment requests
          </span>
        </label>
        <p className="text-sm text-slate-600">
          Requests stay pending until your team confirms them. The patient then gets a confirmation
          text, and an email if they gave one.
        </p>
        <Field
          label="Calendar feed (iCal address)"
          name="calendar_ics_url"
          defaultValue={clinic.calendar_ics_url ?? ""}
          placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
          hint="Your calendar's private iCal link, so only free times are offered. Google Calendar: Settings, your calendar, Secret address in iCal format. Outlook: Settings, Calendar, Shared calendars, Publish a calendar, ICS link. Keep it private."
        />
        <Field
          label="Appointment length (minutes)"
          name="slot_minutes"
          type="number"
          defaultValue={String(clinic.slot_minutes ?? 60)}
        />
        <div>
          <p className="text-sm font-medium text-slate-700">Hours to offer</p>
          <p className="mt-1 text-xs text-slate-500">Leave a day blank to never offer it.</p>
          <div className="mt-2 space-y-2">
            {WEEKDAYS.map((d) => (
              <div key={d} className="grid grid-cols-[3rem_1fr_1fr] items-center gap-2">
                <span className="text-sm text-slate-700">{DAY_LABEL[d]}</span>
                <input type="time" name={`hours_${d}_open`} defaultValue={hours[d]?.[0] ?? ""} aria-label={`${DAY_LABEL[d]} opens`} className={INPUT} />
                <input type="time" name={`hours_${d}_close`} defaultValue={hours[d]?.[1] ?? ""} aria-label={`${DAY_LABEL[d]} closes`} className={INPUT} />
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Conversation">
        <div>
          <label className="block text-sm font-medium text-slate-700">First text-back message</label>
          <textarea
            name="textback_message"
            rows={3}
            defaultValue={clinic.textback_message}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
          <p className="mt-1 text-xs text-slate-500">
            Use <code>{"{{clinic}}"}</code> to insert the clinic name. While autopilot is on,
            we add this line to the end: &ldquo;{AUTOMATED_NOTICE}&rdquo;
          </p>
        </div>
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            name="ai_enabled"
            defaultChecked={clinic.ai_enabled}
            className="h-4 w-4 rounded border-slate-300"
          />
          <span className="text-sm text-slate-700">
            Let autopilot reply and capture details automatically
          </span>
        </label>
      </Section>

      <SaveSettingsButton />

      <Section title="Connect the phone (one-time setup)">
        <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-600">
          <li>In Twilio, open this clinic&apos;s number configuration.</li>
          <li>
            Set <strong>A Call Comes In</strong> (Webhook, HTTP POST) to:
            <Code>{voiceUrl}</Code>
          </li>
          <li>
            Set <strong>A Message Comes In</strong> (Webhook, HTTP POST) to:
            <Code>{smsUrl}</Code>
          </li>
          <li>
            On the clinic&apos;s real line, enable <em>conditional call forwarding</em> (forward on
            no-answer / busy) to the Catchline number above.
          </li>
        </ol>
        <p className="text-xs text-slate-500">
          Subscription: <span className="font-medium capitalize">{clinic.subscription_status}</span>
        </p>
      </Section>
    </SettingsFormShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="font-semibold text-brand-900">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  type = "text",
  required,
  hint,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700">{label}</label>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
      />
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="mt-1 block break-all rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
      {children}
    </code>
  );
}
