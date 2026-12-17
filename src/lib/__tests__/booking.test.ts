import { afterEach, describe, expect, it, vi } from "vitest";
import {
  confirmationText,
  declinedText,
  slotOpenedText,
  waitlistedText,
  offerExpiredText,
  movedTimeUnavailableText,
  offerDeadline,
  formatDeadline,
  formatSlot,
  openSlots,
  parseHours,
  parseLocalDateTime,
  toLocalInputValue,
  zonedToUtc,
} from "@/lib/booking";
import { busyFromIcs, normalizeCalendarUrl } from "@/lib/calendar";
import { onDutyContacts, parseRoster } from "@/lib/roster";
import { leadSummary } from "@/lib/summary";
import { bookingRules } from "@/lib/ai/intake";
import { runIntake } from "@/lib/ai/intake";

const TZ = "America/Toronto";

describe("timezones", () => {
  it("converts Toronto wall time to UTC across DST", () => {
    expect(zonedToUtc(2026, 12, 2, 10, 0, TZ).toISOString()).toBe("2026-12-02T15:00:00.000Z"); // EST
    expect(zonedToUtc(2026, 7, 2, 10, 0, TZ).toISOString()).toBe("2026-07-02T14:00:00.000Z"); // EDT
  });

  it("round-trips datetime-local values", () => {
    const d = parseLocalDateTime("2026-12-02T10:30", TZ)!;
    expect(toLocalInputValue(d.toISOString(), TZ)).toBe("2026-12-02T10:30");
    expect(parseLocalDateTime("garbage", TZ)).toBeNull();
  });

  it("formats a slot in the clinic's timezone", () => {
    expect(formatSlot("2026-12-02T15:00:00.000Z", TZ)).toMatch(/Wed.*Dec.*2.*10:00\s?AM/);
  });
});

describe("parseHours", () => {
  it("keeps only valid days", () => {
    expect(
      parseHours({ mon: ["09:00", "17:00"], tue: ["17:00", "09:00"], wed: "x", funday: ["1", "2"] }),
    ).toEqual({ mon: ["09:00", "17:00"] });
  });
});

describe("openSlots", () => {
  // Monday 2026-11-30 08:00 Toronto
  const now = zonedToUtc(2026, 11, 30, 8, 0, TZ);
  const hours = { mon: ["09:00", "12:00"] as [string, string], tue: ["09:00", "11:00"] as [string, string] };

  it("offers slots inside hours after the lead time", () => {
    const slots = openSlots({ hours, slotMinutes: 60, tz: TZ, now, taken: [], days: 1 });
    // 2h lead from 08:00 => first is 10:00 Mon; Mon 10, 11; Tue 9, 10
    expect(slots.map((s) => toLocalInputValue(s.iso, TZ))).toEqual([
      "2026-11-30T10:00",
      "2026-11-30T11:00",
      "2026-12-01T09:00",
      "2026-12-01T10:00",
    ]);
  });

  it("skips held times and calendar-busy times", () => {
    const tue9 = zonedToUtc(2026, 12, 1, 9, 0, TZ).getTime();
    const slots = openSlots({
      hours,
      slotMinutes: 60,
      tz: TZ,
      now,
      days: 1,
      taken: [zonedToUtc(2026, 11, 30, 10, 0, TZ).toISOString()],
      busy: [{ start: tue9 + 30 * 60_000, end: tue9 + 45 * 60_000 }], // 9:30-9:45 overlaps the 9:00 slot
    });
    expect(slots.map((s) => toLocalInputValue(s.iso, TZ))).toEqual([
      "2026-11-30T11:00",
      "2026-12-01T10:00",
    ]);
  });
});

describe("waitlist reply deadline", () => {
  const at = (d: number, h: number, m = 0) => zonedToUtc(2026, 12, d, h, m, TZ);
  const local = (d: Date | null) => (d ? toLocalInputValue(d.toISOString(), TZ) : null);
  const slotFarAway = at(10, 14).toISOString();

  it("gives about 2 hours, rounded up to the hour", () => {
    expect(local(offerDeadline(at(1, 13, 47), slotFarAway, TZ))).toBe("2026-12-01T16:00");
    expect(formatDeadline(offerDeadline(at(1, 13, 47), slotFarAway, TZ)!, at(1, 13, 47), TZ)).toMatch(
      /^4:00\s?PM$/,
    );
  });

  it("moves an overnight deadline to 10 AM", () => {
    expect(local(offerDeadline(at(1, 20, 10), slotFarAway, TZ))).toBe("2026-12-02T10:00");
    expect(local(offerDeadline(at(2, 5, 0), slotFarAway, TZ))).toBe("2026-12-02T10:00");
  });

  it("ends at least 2 hours before the appointment, or skips the offer", () => {
    expect(local(offerDeadline(at(1, 9, 0), at(1, 13, 0).toISOString(), TZ))).toBe("2026-12-01T11:00");
    expect(offerDeadline(at(1, 9, 0), at(1, 11, 15).toISOString(), TZ)).toBeNull();
  });
});

describe("calendar feed", () => {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    "UID:one",
    "DTSTART:20261201T150000Z",
    "DTEND:20261201T160000Z",
    "SUMMARY:Patient A",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:cancelled",
    "STATUS:CANCELLED",
    "DTSTART:20261201T170000Z",
    "DTEND:20261201T180000Z",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:free",
    "TRANSP:TRANSPARENT",
    "DTSTART:20261201T190000Z",
    "DTEND:20261201T200000Z",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:daily",
    "DTSTART:20261130T140000Z",
    "DTEND:20261130T143000Z",
    "RRULE:FREQ=DAILY;COUNT=3",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:daily",
    "RECURRENCE-ID:20261201T140000Z",
    "DTSTART:20261201T210000Z",
    "DTEND:20261201T213000Z",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  it("returns busy times, expanding recurrences and skipping cancelled/free", () => {
    const busy = busyFromIcs(ics, new Date("2026-11-30T00:00:00Z"), new Date("2026-12-08T00:00:00Z"))
      .map((b) => new Date(b.start).toISOString())
      .sort();
    expect(busy).toEqual([
      "2026-11-30T14:00:00.000Z",
      "2026-12-01T15:00:00.000Z",
      "2026-12-01T21:00:00.000Z", // moved occurrence
      "2026-12-02T14:00:00.000Z",
    ]);
  });

  it("accepts public https / webcal feeds only", () => {
    expect(normalizeCalendarUrl("webcal://p01-calendars.icloud.com/x.ics")).toBe(
      "https://p01-calendars.icloud.com/x.ics",
    );
    expect(normalizeCalendarUrl("http://example.com/a.ics")).toBeNull();
    expect(normalizeCalendarUrl("https://localhost/a.ics")).toBeNull();
    expect(normalizeCalendarUrl("https://192.168.1.5/a.ics")).toBeNull();
    expect(normalizeCalendarUrl("not a url")).toBeNull();
  });
});

describe("front-desk schedule", () => {
  const roster = parseRoster([
    { name: "Day", days: ["mon", "tue"], start: "08:00", end: "16:00", phone: "+16475550001", email: "" },
    { name: "Night", days: ["mon"], start: "20:00", end: "02:00", phone: null, email: "night@clinic.ca" },
    { name: "Bad", days: ["mon"], start: "8am", end: "9", phone: "+16475550003" },
  ]);
  const fallback = { phone: "+16475559999", email: "desk@clinic.ca" };

  it("drops invalid rows", () => {
    expect(roster.map((r) => r.name)).toEqual(["Day", "Night"]);
  });

  it("pages whoever is on now", () => {
    const at = (d: number, h: number) => zonedToUtc(2026, 11, d, h, 0, TZ); // Nov 30 = Monday
    expect(onDutyContacts(roster, TZ, at(30, 9), fallback)).toEqual([
      { phone: "+16475550001", email: null },
    ]);
    expect(onDutyContacts(roster, TZ, at(30, 22), fallback)).toEqual([
      { phone: null, email: "night@clinic.ca" },
    ]);
    // 1 AM Tuesday is the tail of Monday's night shift.
    expect(onDutyContacts(roster, TZ, zonedToUtc(2026, 12, 1, 1, 0, TZ), fallback)).toEqual([
      { phone: null, email: "night@clinic.ca" },
    ]);
  });

  it("falls back to the default contact when nobody is on", () => {
    expect(onDutyContacts(roster, TZ, zonedToUtc(2026, 12, 5, 12, 0, TZ), fallback)).toEqual([
      fallback,
    ]);
  });
});

describe("texts and summary", () => {
  it("has no em dashes", () => {
    const all = [
      confirmationText("Smile", "Wed, Dec 2, 10:00 AM"),
      declinedText("Smile", "Wed, Dec 2, 10:00 AM"),
      waitlistedText("Wed, Dec 2, 10:00 AM"),
      slotOpenedText("Smile", "Wed, Dec 2, 10:00 AM", "4:00 PM"),
      offerExpiredText("Wed, Dec 2, 10:00 AM"),
      movedTimeUnavailableText("Smile", "Wed, Dec 2, 10:00 AM"),
      leadSummary({
        name: "Sarah",
        phone: "+16475550100",
        reason: "Cracked tooth",
        urgency: "high",
        intent: "new_patient",
        requestedLabel: "Wed, Dec 2, 10:00 AM",
        email: "s@example.com",
      }),
    ].join("\n");
    expect(all).not.toContain("\u2014");
    expect(all).toContain("Requested time: Wed, Dec 2, 10:00 AM (pending");
    expect(all).toContain("Email: s@example.com");
  });
});

describe("intake booking fields", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.OPENAI_API_KEY;
  });

  const slot = { iso: "2026-12-02T15:00:00.000Z", label: "Wed, Dec 2, 10:00 AM" };
  const stubModel = (out: Record<string, unknown>) => {
    process.env.OPENAI_API_KEY = "test";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({ choices: [{ message: { content: JSON.stringify(out) } }] }),
          { status: 200 },
        ),
      ),
    );
  };
  const base = {
    reply: "Sent the request.",
    caller_name: "Sarah",
    reason: "Cleaning",
    urgency_level: "low",
    booking_intent: "new_patient",
    intake_complete: true,
  };
  const ctx = {
    clinicName: "Smile",
    history: [{ role: "patient" as const, body: "Wednesday at 10 works" }],
    current: {
      caller_name: "Sarah",
      reason: "Cleaning",
      urgency_level: "low" as const,
      booking_intent: "new_patient" as const,
    },
    booking: { slots: [slot], pendingLabel: null, hasEmail: false },
  };

  it("accepts an offered slot and a valid email", async () => {
    stubModel({ ...base, requested_slot: slot.iso, email: "sarah@example.com" });
    const res = await runIntake(ctx);
    expect(res.fields.requested_slot).toBe(slot.iso);
    expect(res.fields.email).toBe("sarah@example.com");
  });

  it("accepts a time another patient reserved first (it goes to the waitlist)", async () => {
    const taken = { iso: "2026-12-02T16:00:00.000Z", label: "Wed, Dec 2, 11:00 AM" };
    stubModel({ ...base, requested_slot: taken.iso, email: null });
    const res = await runIntake({
      ...ctx,
      booking: { ...ctx.booking, requestedByOthers: [taken] },
    });
    expect(res.fields.requested_slot).toBe(taken.iso);
  });

  it("records a no to a freed time only when one was offered", async () => {
    stubModel({ ...base, requested_slot: null, email: null, decline_offer: true });
    const offered = await runIntake({ ...ctx, booking: { ...ctx.booking, offeredLabel: slot.label } });
    expect(offered.fields.decline_offer).toBe(true);
    const notOffered = await runIntake(ctx);
    expect(notOffered.fields.decline_offer).toBe(false);
  });

  it("rejects a time that was not offered and a bad email", async () => {
    stubModel({ ...base, requested_slot: "2026-12-02T16:00:00.000Z", email: "nope" });
    const res = await runIntake(ctx);
    expect(res.fields.requested_slot).toBeNull();
    expect(res.fields.email).toBeNull();
  });
});

describe("assistant's list of open times", () => {
  it("covers the whole week, not just the first 40 times", () => {
    const d: [string, string] = ["09:00", "17:00"];
    const slots = openSlots({
      hours: { mon: d, tue: d, wed: d, thu: d, fri: d, sat: d },
      slotMinutes: 30,
      tz: "America/Toronto",
      now: new Date("2026-12-17T00:41:00Z"), // Wed, Dec 16, 7:41 PM in Toronto
      taken: [],
      days: 7,
      max: 400,
    });
    expect(slots.length).toBeGreaterThan(40);
    expect(slots.some((s) => s.label.startsWith("Wed, Dec 23"))).toBe(true);
  });

  it("groups times by day and tells the assistant to offer later ones when asked", () => {
    const lines = bookingRules({
      slots: [
        { iso: "2026-12-18T19:30:00.000Z", label: "Fri, Dec 18, 2:30 PM" },
        { iso: "2026-12-18T21:30:00.000Z", label: "Fri, Dec 18, 4:30 PM" },
        { iso: "2026-12-19T17:00:00.000Z", label: "Sat, Dec 19, 12:00 PM" },
      ],
      pendingLabel: null,
      hasEmail: false,
      requestedByOthers: [],
      offeredLabel: null,
    }).join("\n");
    expect(lines).toContain("Fri, Dec 18:\n- 2:30 PM = 2026-12-18T19:30:00.000Z\n- 4:30 PM = 2026-12-18T21:30:00.000Z\nSat, Dec 19:");
    expect(lines).toContain("Never call a time the latest if a later one is listed.");
  });

  it("tells the assistant about a confirmed appointment so a change request gets an answer", () => {
    const lines = bookingRules({
      slots: [{ iso: "2026-12-19T20:00:00.000Z", label: "Sat, Dec 19, 3:00 PM" }],
      pendingLabel: null,
      confirmedLabel: "Sat, Dec 19, 4:00 PM",
      hasEmail: true,
    }).join("\n");
    expect(lines).toContain("already CONFIRMED their appointment for Sat, Dec 19, 4:00 PM");
    expect(lines).toContain("stays as it\n  is until the clinic confirms the new time");
    expect(lines).toContain("- 3:00 PM = 2026-12-19T20:00:00.000Z");
  });
});
