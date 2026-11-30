// Reads a clinic's calendar through its private iCal (.ics) feed so the AI
// only offers times that are actually free. Works with any calendar that can
// publish an iCal address: Google Calendar ("Secret address in iCal format"),
// Outlook / Microsoft 365 ("Publish a calendar", ICS link), Apple iCloud, and
// practice-management systems that export one.
//
// Only start/end times are used. Event titles and descriptions (which can
// hold patient details) are never stored or logged.
import ICAL from "ical.js";

export interface Busy {
  start: number; // epoch ms
  end: number; // epoch ms
}

const PRIVATE_HOST =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?$|\[?f[cd][0-9a-f]{2}:)/i;

// Normalizes a pasted feed URL (webcal:// -> https://) and rejects anything
// that isn't a public https URL, so the server can't be pointed at itself.
export function normalizeCalendarUrl(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const raw = input.trim().replace(/^webcals?:\/\//i, "https://");
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (PRIVATE_HOST.test(url.hostname) || url.username || url.password) return null;
  return url.toString().slice(0, 2000);
}

// Busy intervals overlapping [from, to) from raw iCal text. Expands recurring
// events (with their moved/cancelled exceptions), skips cancelled and
// "free"/transparent events. All-day events count as busy for the whole day.
export function busyFromIcs(text: string, from: Date, to: Date): Busy[] {
  const root = new ICAL.Component(ICAL.parse(text));
  for (const tz of root.getAllSubcomponents("vtimezone")) {
    try {
      ICAL.TimezoneService.register(tz);
    } catch {
      /* ignore malformed timezone blocks */
    }
  }

  const fromMs = from.getTime();
  const toMs = to.getTime();
  const out: Busy[] = [];
  const push = (s: number, e: number) => {
    if (e > fromMs && s < toMs && e > s) out.push({ start: s, end: e });
  };

  const isFree = (v: ICAL.Component) => {
    const status = String(v.getFirstPropertyValue("status") || "").toUpperCase();
    const transp = String(v.getFirstPropertyValue("transp") || "").toUpperCase();
    return status === "CANCELLED" || transp === "TRANSPARENT";
  };

  // Group masters and their RECURRENCE-ID exceptions by UID.
  const vevents = root.getAllSubcomponents("vevent");
  const masters = new Map<string, ICAL.Event>();
  const exceptions: ICAL.Event[] = [];
  for (const v of vevents) {
    const ev = new ICAL.Event(v);
    if (v.hasProperty("recurrence-id")) exceptions.push(ev);
    else masters.set(ev.uid || Math.random().toString(), ev);
  }
  for (const ex of exceptions) {
    const master = masters.get(ex.uid);
    if (master) master.relateException(ex);
    else if (!isFree(ex.component)) {
      push(ex.startDate.toJSDate().getTime(), ex.endDate.toJSDate().getTime());
    }
  }

  for (const ev of masters.values()) {
    if (!ev.startDate) continue;
    if (!ev.isRecurring()) {
      if (isFree(ev.component)) continue;
      const end = ev.endDate ?? ev.startDate;
      push(ev.startDate.toJSDate().getTime(), end.toJSDate().getTime());
      continue;
    }
    if (isFree(ev.component)) continue;
    const it = ev.iterator();
    for (let i = 0, next = it.next(); next && i < 2000; i++, next = it.next()) {
      const occ = ev.getOccurrenceDetails(next);
      const s = occ.startDate.toJSDate().getTime();
      if (s >= toMs) break;
      if (isFree(occ.item.component)) continue;
      push(s, occ.endDate.toJSDate().getTime());
    }
  }
  return out;
}

// Fetches the feed and returns busy intervals. Throws on any failure so the
// caller can refuse to offer times rather than offer ones that may be taken.
export async function fetchBusy(url: string, from: Date, to: Date, timeoutMs = 4000): Promise<Busy[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: { Accept: "text/calendar" },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`calendar feed ${res.status}`);
    const text = await res.text();
    if (text.length > 5_000_000) throw new Error("calendar feed too large");
    if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error("not an iCal feed");
    return busyFromIcs(text, from, to);
  } finally {
    clearTimeout(timer);
  }
}
