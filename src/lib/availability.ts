// Server-side: builds the booking context the AI gets for one conversation
// (open slots + any pending request), from the clinic's hours, its calendar
// feed, and requests already held. Returns null when booking is off or the
// 0007 migration isn't applied, so the intake behaves exactly as before.
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_HOURS, formatSlot, openSlots, parseHours, type Slot } from "@/lib/booking";
import { fetchBusy } from "@/lib/calendar";
import type { Appointment, Clinic } from "@/lib/types";

export interface BookingContext {
  slots: Slot[];
  pending: Appointment | null;
  pendingLabel: string | null;
  // This patient's next CONFIRMED appointment, so the assistant can handle
  // "can I change it?" after staff confirmed (the confirmation text invites it).
  confirmed: Appointment | null;
  confirmedLabel: string | null;
  // Times another patient reserved first (pending). Asking for one puts this
  // patient on its waitlist.
  requestedByOthers: Slot[];
  // A waitlisted time that opened up and was offered to this patient.
  offeredLabel: string | null;
  offer: Appointment | null; // the row behind offeredLabel
  slotMinutes: number;
  calendarError: boolean;
}

const DAYS_AHEAD = 7;
const MAX_SLOTS = 400;

export async function loadBookingContext(
  admin: SupabaseClient,
  clinic: Clinic,
  conversationId: string,
): Promise<BookingContext | null> {
  if (!clinic.booking_enabled) return null;

  const now = new Date();
  const until = new Date(now.getTime() + (DAYS_AHEAD + 1) * 86_400_000);
  const slotMinutes = clinic.slot_minutes || 60;

  const { data: rows, error } = await admin
    .from("appointments")
    .select("*")
    .eq("clinic_id", clinic.id)
    .in("status", ["pending", "confirmed", "offered"])
    .gte("start_at", now.toISOString())
    .returns<Appointment[]>();
  if (error) {
    console.error("[booking] appointments unavailable (is migration 0007 applied?):", error.message);
    return null;
  }
  // A freed time offered to a waitlisted patient is held for them until their
  // reply-by time: taken for everyone else, open for them.
  const liveOffer = (a: Appointment) =>
    a.status === "offered" &&
    !!a.offer_expires_at &&
    new Date(a.offer_expires_at).getTime() > now.getTime();
  const held = (rows || []).filter(
    (a) => a.status !== "offered" || (liveOffer(a) && a.conversation_id !== conversationId),
  );
  const ownOffer =
    (rows || [])
      .filter((a) => liveOffer(a) && a.conversation_id === conversationId)
      .sort((x, y) => y.created_at.localeCompare(x.created_at))[0] ?? null;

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
        taken: held.map((a) => a.start_at),
        busy,
        days: DAYS_AHEAD,
        // The whole week, so the assistant never tells a caller a later day is
        // full just because the list was cut short (it used to stop at 40).
        max: MAX_SLOTS,
      });

  const pending =
    held.find((a) => a.conversation_id === conversationId && a.status === "pending") ?? null;

  const confirmed =
    held
      .filter((a) => a.conversation_id === conversationId && a.status === "confirmed")
      .sort((x, y) => x.start_at.localeCompare(y.start_at))[0] ?? null;

  const seen = new Set<string>();
  const requestedByOthers: Slot[] = [];
  for (const a of held || []) {
    if (a.status === "confirmed" || a.conversation_id === conversationId || seen.has(a.start_at)) continue;
    if (new Date(a.start_at).getTime() > until.getTime()) continue;
    seen.add(a.start_at);
    const iso = new Date(a.start_at).toISOString();
    requestedByOthers.push({ iso, label: formatSlot(iso, clinic.timezone) });
  }

  const offeredIso = ownOffer ? new Date(ownOffer.start_at).toISOString() : null;

  return {
    slots,
    pending,
    pendingLabel: pending ? formatSlot(pending.start_at, clinic.timezone) : null,
    confirmed,
    confirmedLabel: confirmed ? formatSlot(confirmed.start_at, clinic.timezone) : null,
    requestedByOthers,
    offer: offeredIso && slots.some((s) => s.iso === offeredIso) ? ownOffer : null,
    offeredLabel:
      offeredIso && slots.some((s) => s.iso === offeredIso) ? formatSlot(offeredIso, clinic.timezone) : null,
    slotMinutes,
    calendarError,
  };
}
