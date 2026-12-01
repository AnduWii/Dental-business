// Appointment-request helpers: the clinic's weekly hours, open slots in the
// clinic's timezone, and display formatting. Pure (no DB, no network) so they
// are unit-tested. "Open" means inside the clinic's hours and not already held
// by a pending/confirmed request or busy on the clinic's calendar feed (if one is
// connected). Every request still waits for staff to confirm it.

export const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export type Weekday = (typeof WEEKDAYS)[number];
export type BookingHours = Partial<Record<Weekday, [string, string]>>;

export const DEFAULT_HOURS: BookingHours = {
  mon: ["09:00", "17:00"],
  tue: ["09:00", "17:00"],
  wed: ["09:00", "17:00"],
  thu: ["09:00", "17:00"],
  fri: ["09:00", "17:00"],
};

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

// Accepts whatever is stored in clinics.booking_hours and keeps only valid days.
export function parseHours(raw: unknown): BookingHours {
  if (!raw || typeof raw !== "object") return {};
  const out: BookingHours = {};
  for (const day of WEEKDAYS) {
    const v = (raw as Record<string, unknown>)[day];
    if (
      Array.isArray(v) &&
      typeof v[0] === "string" &&
      typeof v[1] === "string" &&
      HHMM.test(v[0]) &&
      HHMM.test(v[1]) &&
      toMinutes(v[0]) < toMinutes(v[1])
    ) {
      out[day] = [v[0], v[1]];
    }
  }
  return out;
}

// Wall-clock parts of an instant in a timezone.
function zonedParts(date: Date, tz: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    second: Number(get("second")),
    weekday: get("weekday").slice(0, 3).toLowerCase() as Weekday,
  };
}

// Offset (ms) of `tz` from UTC at the given instant.
function tzOffsetMs(date: Date, tz: string): number {
  const p = zonedParts(date, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

// Wall-clock date + time in `tz` -> the UTC instant. Handles DST.
export function zonedToUtc(
  y: number,
  mo: number,
  d: number,
  h: number,
  mi: number,
  tz: string,
): Date {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let ts = guess - tzOffsetMs(new Date(guess), tz);
  ts = guess - tzOffsetMs(new Date(ts), tz);
  return new Date(ts);
}

// "2026-12-02T10:00" (a datetime-local input, read in the clinic's tz) -> UTC.
export function parseLocalDateTime(value: string, tz: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number);
  return zonedToUtc(y, mo, d, h, mi, tz);
}

// UTC instant -> "2026-12-02T10:00" in the clinic's tz (for datetime-local inputs).
export function toLocalInputValue(iso: string, tz: string): string {
  const p = zonedParts(new Date(iso), tz);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

// "Tue, Dec 2, 10:00 AM" in the clinic's timezone.
export function formatSlot(iso: string, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(new Date(iso))
    .replace(/ /g, " ")
    .replace(/a\.m\./i, "AM")
    .replace(/p\.m\./i, "PM");
}

export interface Slot {
  iso: string; // UTC start, the value the AI must hand back
  label: string; // human label in the clinic's timezone
}

// Open slots over the next `days` days, starting at least `leadMinutes` from
// now, skipping any start time already held and any slot that overlaps a busy
// interval from the clinic's calendar.
export function openSlots(opts: {
  hours: BookingHours;
  slotMinutes: number;
  tz: string;
  now: Date;
  taken: string[];
  busy?: { start: number; end: number }[];
  days?: number;
  leadMinutes?: number;
  max?: number;
}): Slot[] {
  const { hours, slotMinutes, tz, now, days = 7, leadMinutes = 120, max = 40 } = opts;
  if (slotMinutes < 15) return [];
  const taken = new Set(opts.taken.map((t) => new Date(t).getTime()));
  const earliest = now.getTime() + leadMinutes * 60_000;
  const out: Slot[] = [];

  const today = zonedParts(now, tz);
  for (let i = 0; i <= days && out.length < max; i++) {
    // Calendar date i days after "today" in the clinic's tz (noon avoids DST edges).
    const noon = new Date(Date.UTC(today.year, today.month - 1, today.day + i, 12));
    const y = noon.getUTCFullYear();
    const mo = noon.getUTCMonth() + 1;
    const d = noon.getUTCDate();
    const weekday = WEEKDAYS[noon.getUTCDay()];
    const window = hours[weekday];
    if (!window) continue;

    const open = toMinutes(window[0]);
    const close = toMinutes(window[1]);
    for (let m = open; m + slotMinutes <= close && out.length < max; m += slotMinutes) {
      const start = zonedToUtc(y, mo, d, Math.floor(m / 60), m % 60, tz);
      const t = start.getTime();
      if (t < earliest || taken.has(t)) continue;
      const end = t + slotMinutes * 60_000;
      if (opts.busy?.some((b) => b.start < end && b.end > t)) continue;
      const iso = start.toISOString();
      out.push({ iso, label: formatSlot(iso, tz) });
    }
  }
  return out;
}

// Texts sent to the patient when staff act on a request.
export function confirmationText(clinicName: string, label: string): string {
  return `Your appointment at ${clinicName} is confirmed for ${label}. Reply here if you need to change it.`;
}

export function declinedText(clinicName: string, label: string): string {
  return `Sorry, ${clinicName} can't do ${label} after all. Reply with another day and time that works and we'll find you a spot.`;
}

export function waitlistedText(label: string): string {
  return `Sorry, ${label} was just requested by someone else, so it's likely unavailable. Could you pick another time? If it opens up, we'll let you know.`;
}

// When a patient offered a freed time must answer by: about 2 hours from now,
// rounded up to the hour, moved to 10 AM if that lands overnight (9 PM to
// 9 AM, clinic time), and at least 2 hours before the appointment. Null when
// there isn't a fair window left (under 30 minutes), so nobody is offered it.
export function offerDeadline(now: Date, slotStartIso: string, tz: string): Date | null {
  const HOUR = 3_600_000;
  let t = Math.ceil((now.getTime() + 2 * HOUR) / HOUR) * HOUR;
  const p = zonedParts(new Date(t), tz);
  if (p.hour >= 21 || p.hour < 9) {
    const base = p.hour >= 21 ? new Date(Date.UTC(p.year, p.month - 1, p.day + 1, 12)) : new Date(Date.UTC(p.year, p.month - 1, p.day, 12));
    t = zonedToUtc(base.getUTCFullYear(), base.getUTCMonth() + 1, base.getUTCDate(), 10, 0, tz).getTime();
  }
  t = Math.min(t, new Date(slotStartIso).getTime() - 2 * HOUR);
  if (t - now.getTime() < 30 * 60_000) return null;
  return new Date(t);
}

// "4:00 PM" today, otherwise "Tue, Dec 1, 10:00 AM".
export function formatDeadline(deadline: Date, now: Date, tz: string): string {
  const day = (d: Date) => new Date(d).toLocaleDateString("en-CA", { timeZone: tz });
  if (day(deadline) === day(now)) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true })
      .format(deadline)
      .replace(/\u202f/g, " ")
      .replace(/a\.m\./i, "AM")
      .replace(/p\.m\./i, "PM");
  }
  return formatSlot(deadline.toISOString(), tz);
}

export function slotOpenedText(clinicName: string, label: string, replyBy: string): string {
  return `Good news from ${clinicName}: ${label} just opened up. Would you still like it? Reply YES by ${replyBy} and we'll reserve it for you. After that it goes to the next person waiting.`;
}

export function offerExpiredText(label: string): string {
  return `We didn't hear back in time, so ${label} has gone to the next person waiting. Reply anytime if you'd like to find another time.`;
}

// Staff tried to move a request to a time someone else already holds.
export function movedTimeUnavailableText(clinicName: string, label: string): string {
  return `Sorry, ${label} isn't available after all, so ${clinicName} couldn't confirm your appointment request and it has been canceled. Would you like to rebook? Reply here with a day and time that works and we'll find you a spot, or call the clinic.`;
}
