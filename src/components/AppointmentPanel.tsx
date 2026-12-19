// Pending/confirmed appointment request on a conversation, with confirm and
// decline for staff. Server component: the forms post to server actions.
import { confirmAppointment, declineAppointment } from "@/app/(dashboard)/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { formatSlot, toLocalInputValue } from "@/lib/booking";
import type { Appointment } from "@/lib/types";

const STATUS_LABEL: Record<Appointment["status"], string> = {
  pending: "Waiting for you to confirm",
  confirmed: "Confirmed",
  declined: "Declined",
  canceled: "Canceled",
  waitlisted: "On the waitlist (someone else reserved this time first)",
  offered: "Was on the waitlist, told the time opened up",
  expired: "Offered a freed time but didn't reply in time",
};

export function AppointmentPanel({
  appointment,
  timezone,
  patientEmail,
}: {
  appointment: Appointment;
  timezone: string;
  patientEmail: string | null;
}) {
  const pending = appointment.status === "pending";
  return (
    <section className="mt-8 border-t border-slate-200 pt-6">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Appointment</h3>
      <p className="mt-3 text-sm text-slate-900">{formatSlot(appointment.start_at, timezone)}</p>
      <p className="mt-1 text-xs text-slate-500">
        {STATUS_LABEL[appointment.status]}, {appointment.duration_minutes} min
      </p>
      {patientEmail && <p className="mt-1 text-xs text-slate-500">Email: {patientEmail}</p>}

      {pending && (
        <div className="mt-4 space-y-3">
          <form action={confirmAppointment} className="space-y-2">
            <input type="hidden" name="appointment_id" value={appointment.id} />
            <label className="block text-xs text-slate-500">
              Time (change it if needed)
              <input
                type="datetime-local"
                name="start_local"
                defaultValue={toLocalInputValue(appointment.start_at, timezone)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </label>
            <SubmitButton
              pendingLabel="Confirming..."
              className="w-full rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-700"
            >
              Confirm and notify patient
            </SubmitButton>
          </form>
          <form action={declineAppointment}>
            <input type="hidden" name="appointment_id" value={appointment.id} />
            <SubmitButton
              pendingLabel="Declining..."
              className="w-full rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 transition-colors duration-150 hover:bg-slate-50"
            >
              Decline, ask for another time
            </SubmitButton>
          </form>
        </div>
      )}
    </section>
  );
}
