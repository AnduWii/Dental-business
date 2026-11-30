// Server-side: builds the booking context the AI gets for one conversation
// (open slots + any pending request), from the clinic's hours, its calendar
// feed, and requests already held. Returns null when booking is off or the
// 0005 migration isn't applied, so the intake behaves exactly as before.
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_HOURS, formatSlot, openSlots, parseHours, type Slot } from "@/lib/booking";
import { fetchBusy } from "@/lib/calendar";
import type { Appointment, Clinic } from "@/lib/types";

export interface BookingContext {
  slots: Slot[];
  pending: Appointment | null;
  pendingLabel: string | null;
  slotMinutes: number;
  calendarError: boolean;
}

const DAYS_AHEAD = 7;

export async function loadBookingContext(
  admin: SupabaseClient,
  clinic: Clinic,
  conversationId: string,
): Promise<BookingContext | null> {
  if (!clinic.booking_enabled) return null;

  const now = new Date();
  const until = new Date(now.getTime() + (DAYS_AHEAD + 1) * 86_400_000);
  const slotMinutes = clinic.slot_minutes || 60;

  const { data: held, error } = await admin
    .from("appointments")
    .select("*")
    .eq("clinic_id", clinic.id)
    .in("status", ["pending", "confirmed"])
    .gte("start_at", now.toISOString())
    .returns<Appointment[]>();
  if (error) {
    console.error("[booking] appointments unavailable (is migration 0005 applied?):", error.message);
    return null;
  }

  // Real availability from the clinic's calendar. If the feed is configured
  // but can't be read, offer nothing rather than times that may be taken.
  let busy: { start: number; end: number }[] = [];
  let calendarError = false;
  if (clinic.calendar_ics_url) {
    try {
      busy = await fetchBusy(clinic.calendar_ics_url, now, until);
    } catch (err) {
      calendarError = true;
      console.error("[booking] calendar feed failed:", err instanceof Error ? err.message : err);
    }
  }

  const hours = clinic.booking_hours ? parseHours(clinic.booking_hours) : DEFAULT_HOURS;
  const slots = calendarError
    ? []
    : openSlots({
        hours,
        slotMinutes,
        tz: clinic.timezone,
        now,
        taken: (held || []).map((a) => a.start_at),
        busy,
        days: DAYS_AHEAD,
      });

  const pending =
    (held || []).find((a) => a.conversation_id === conversationId && a.status === "pending") ?? null;

  return {
    slots,
    pending,
    pendingLabel: pending ? formatSlot(pending.start_at, clinic.timezone) : null,
    slotMinutes,
    calendarError,
  };
}
