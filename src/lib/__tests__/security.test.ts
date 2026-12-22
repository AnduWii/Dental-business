import crypto from "crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { detectEmergencyText, EMERGENCY_REPLY, runIntake } from "@/lib/ai/intake";
import { fetchBusy, isPublicAddress } from "@/lib/calendar";
import { isStartRequest, isStopRequest } from "@/lib/optout";
import { verifyStripeSignature } from "@/lib/stripe";
import { isPushEndpoint, safeNextPath } from "@/lib/validation";

const lookup = vi.hoisted(() => vi.fn());
vi.mock("node:dns/promises", () => ({ lookup, default: { lookup } }));

describe("safeNextPath", () => {
  it("keeps paths on this site", () => {
    expect(safeNextPath("/conversations/1?a=b#c")).toBe("/conversations/1?a=b#c");
    expect(safeNextPath(null)).toBe("/dashboard");
  });
  it.each(["@evil.com", ".evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "https://evil.com"])(
    "rejects %j",
    (v) => expect(safeNextPath(v)).toBe("/dashboard"),
  );
});

describe("isPushEndpoint", () => {
  it.each([
    "https://fcm.googleapis.com/fcm/send/abc",
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://web.push.apple.com/abc",
    "https://wns2-by3p.notify.windows.com/w/?token=abc",
  ])("accepts %s", (v) => expect(isPushEndpoint(v)).toBe(true));
  it.each([
    "https://evil.com/",
    "https://fcm.googleapis.com.evil.com/",
    "https://evilpush.apple.com/",
    "http://web.push.apple.com/",
    "https://127.0.0.1/",
    "nope",
  ])("rejects %s", (v) => expect(isPushEndpoint(v)).toBe(false));
});

describe("verifyStripeSignature", () => {
  const now = 1_800_000_000_000;
  const sign = (t: number, body = "{}") =>
    crypto.createHmac("sha256", "whsec").update(`${t}.${body}`).digest("hex");
  const t = now / 1000;
  it("accepts a fresh signature, also beside an old-secret one", () => {
    expect(verifyStripeSignature("{}", `t=${t},v1=${sign(t)}`, "whsec", now)).toBe(true);
    expect(verifyStripeSignature("{}", `t=${t},v1=${sign(t)},v1=${"0".repeat(64)}`, "whsec", now)).toBe(true);
  });
  it("rejects a replay, a changed body and junk", () => {
    expect(verifyStripeSignature("{}", `t=${t - 301},v1=${sign(t - 301)}`, "whsec", now)).toBe(false);
    expect(verifyStripeSignature("{1}", `t=${t},v1=${sign(t)}`, "whsec", now)).toBe(false);
    expect(verifyStripeSignature("{}", `t=x,v1=${sign(t)}`, "whsec", now)).toBe(false);
    expect(verifyStripeSignature("{}", null, "whsec", now)).toBe(false);
  });
});

describe("opt-out wording", () => {
  it.each(["STOP", "Stop.", "stop!", "ARRET", "Arrêt", "stop texting me", "please don’t text me", "unsubscribe me", "take me off your list"])(
    "%j opts out",
    (m) => expect(isStopRequest(m)).toBe(true),
  );
  it.each(["my furnace won't stop", "the leak stopped", "don't text me before 5pm", "can I cancel my appointment?", "bus stop on King"])(
    "%j does not",
    (m) => expect(isStopRequest(m)).toBe(false),
  );
  it("recognises opting back in", () => {
    expect(isStartRequest("START.")).toBe(true);
    expect(isStartRequest("start the furnace")).toBe(false);
  });
});

describe("emergencies always get the 911 instruction", () => {
  beforeEach(() => vi.stubEnv("OPENAI_API_KEY", "test"));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it.each(["I smell gas in the basement", "carbon monoxide alarm is going", "he has chest pain"])(
    "flags %j",
    (m) => expect(detectEmergencyText(m)).toBe(true),
  );
  const answer = (reply: string) =>
    vi.stubGlobal("fetch", async () =>
      Response.json({
        choices: [{ message: { content: JSON.stringify({ reply, urgency_level: "low", booking_intent: "unknown" }) } }],
      }),
    );
  const ask = (body: string) =>
    runIntake({
      clinicName: "Test",
      history: [{ role: "patient", body }],
      current: { caller_name: null, reason: null, urgency_level: "unknown", booking_intent: "unknown" },
    });
  it("replaces a model reply that left it out", async () => {
    answer("What day works best?");
    expect((await ask("severe bleeding")).reply).toBe(EMERGENCY_REPLY);
  });
  it("keeps a model reply that has it, and caps long replies", async () => {
    answer("Appelez le 911 maintenant.");
    expect((await ask("severe bleeding")).reply).toBe("Appelez le 911 maintenant.");
    answer("x".repeat(5000));
    expect((await ask("hi")).reply).toHaveLength(480);
  });
});

describe("calendar feed stays on the public internet", () => {
  afterEach(() => vi.unstubAllGlobals());
  it.each(["127.0.0.1", "10.1.2.3", "169.254.169.254", "100.64.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])(
    "%s is not public",
    (a) => expect(isPublicAddress(a)).toBe(false),
  );
  it.each(["142.250.1.1", "2607:f8b0::1"])("%s is public", (a) => expect(isPublicAddress(a)).toBe(true));

  const from = new Date("2026-12-22T00:00:00Z");
  const to = new Date("2026-12-29T00:00:00Z");
  it("refuses a hostname that resolves inside, without fetching it", async () => {
    lookup.mockResolvedValue([{ address: "169.254.169.254", family: 4 }]);
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    await expect(fetchBusy("https://cal.example.com/a.ics", from, to)).rejects.toThrow("not allowed");
    expect(f).not.toHaveBeenCalled();
  });
  it("refuses a redirect inside, and follows a public one", async () => {
    lookup.mockResolvedValue([{ address: "142.250.1.1", family: 4 }]);
    const redirect = (location: string) => new Response(null, { status: 302, headers: { location } });
    const f = vi.fn().mockResolvedValueOnce(redirect("https://127.0.0.1/x"));
    vi.stubGlobal("fetch", f);
    await expect(fetchBusy("https://cal.example.com/a.ics", from, to)).rejects.toThrow("not allowed");
    expect(f).toHaveBeenCalledTimes(1);
    f.mockResolvedValueOnce(redirect("/b.ics")).mockResolvedValueOnce(
      new Response("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR"),
    );
    await expect(fetchBusy("https://cal.example.com/a.ics", from, to)).resolves.toEqual([]);
  });
});
