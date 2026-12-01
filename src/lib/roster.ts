// Front-desk schedule: who gets paged at a given time. Each entry covers some
// weekdays between two times (clinic timezone). Everyone on duty now is paged;
// if nobody is, the clinic's default front-desk mobile/email is used. Pure.
import { WEEKDAYS, type Weekday } from "@/lib/booking";
import { isValidE164, isValidEmail } from "@/lib/validation";

export interface RosterEntry {
  name: string;
  days: Weekday[];
  start: string; // "HH:MM"
  end: string; // "HH:MM"; earlier than start means it runs past midnight
  phone: string | null;
  email: string | null;
}

export interface Contact {
  phone: string | null;
  email: string | null;
}

export const ROSTER_ROWS = 4;
const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export function parseRoster(raw: unknown): RosterEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: RosterEntry[] = [];
  for (const r of raw.slice(0, ROSTER_ROWS)) {
    if (!r || typeof r !== "object") continue;
    const e = r as Record<string, unknown>;
    const days = Array.isArray(e.days)
      ? (e.days.filter((d) => WEEKDAYS.includes(d as Weekday)) as Weekday[])
      : [];
    const start = String(e.start || "");
    const end = String(e.end || "");
    const phone = isValidE164(e.phone) ? e.phone : null;
    const email = typeof e.email === "string" && isValidEmail(e.email) ? e.email : null;
    if (!days.length || !HHMM.test(start) || !HHMM.test(end) || start === end) continue;
    if (!phone && !email) continue;
    out.push({ name: String(e.name || "").slice(0, 60), days, start, end, phone, email });
  }
  return out;
}

function localNow(now: Date, tz: string): { day: Weekday; prevDay: Weekday; minute: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = get("weekday").slice(0, 3).toLowerCase() as Weekday;
  const idx = WEEKDAYS.indexOf(day);
  return {
    day,
    prevDay: WEEKDAYS[(idx + 6) % 7],
    minute: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export function onDutyContacts(
  roster: RosterEntry[],
  tz: string,
  now: Date,
  fallback: Contact,
): Contact[] {
  const { day, prevDay, minute } = localNow(now, tz);
  const on = roster.filter((r) => {
    const s = mins(r.start);
    const e = mins(r.end);
    if (s < e) return r.days.includes(day) && minute >= s && minute < e;
    // Overnight shift: the evening part today, or the early-morning tail of yesterday's.
    return (r.days.includes(day) && minute >= s) || (r.days.includes(prevDay) && minute < e);
  });
  const contacts = on.length ? on.map(({ phone, email }) => ({ phone, email })) : [fallback];
  // De-duplicate so nobody gets the same page twice.
  const seenP = new Set<string>();
  const seenE = new Set<string>();
  return contacts
    .map((c) => ({
      phone: c.phone && !seenP.has(c.phone) && seenP.add(c.phone) ? c.phone : null,
      email: c.email && !seenE.has(c.email.toLowerCase()) && seenE.add(c.email.toLowerCase()) ? c.email : null,
    }))
    .filter((c) => c.phone || c.email);
}
