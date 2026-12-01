import { describe, expect, it } from "vitest";
import { planNumber, webhookTargets, type NumberConfig } from "@/lib/webhooks";

const T = webhookTargets("https://www.catchlineservices.com");

const live = (over: Partial<NumberConfig> = {}): NumberConfig => ({
  phoneNumber: "+14374769802",
  voiceUrl: T.voiceUrl,
  voiceMethod: "POST",
  smsUrl: T.smsUrl,
  smsMethod: "POST",
  ...over,
});

describe("webhookTargets", () => {
  it("builds both webhook URLs", () => {
    expect(T).toEqual({
      voiceUrl: "https://www.catchlineservices.com/api/twilio/voice",
      smsUrl: "https://www.catchlineservices.com/api/twilio/sms",
    });
  });

  it("strips a trailing slash instead of producing //api", () => {
    expect(webhookTargets("https://www.catchlineservices.com/").voiceUrl).toBe(T.voiceUrl);
  });

  it.each(["http://www.catchlineservices.com", "https://localhost:3000", "not a url", "https://x.com/app"])(
    "refuses %j",
    (u) => expect(() => webhookTargets(u)).toThrow(),
  );
});

describe("planNumber", () => {
  it("marks a correctly pointed number ok", () => {
    expect(planNumber("Clinic", "+14374769802", live(), T).status).toBe("ok");
  });

  it("flags the old domain for update", () => {
    const r = planNumber(
      "Clinic",
      "+14374769802",
      live({ voiceUrl: "https://dental-business-dusky.vercel.app/api/twilio/voice" }),
      T,
    );
    expect(r.status).toBe("needs_update");
    expect(r.currentVoiceUrl).toContain("dusky");
  });

  it("flags a GET method or an attached TwiML App", () => {
    expect(planNumber("C", "+1", live({ smsMethod: "GET" }), T).status).toBe("needs_update");
    const app = planNumber("C", "+1", live({ voiceApplicationSid: "AP123" }), T);
    expect(app.status).toBe("needs_update");
    expect(app.note).toMatch(/TwiML App/);
  });

  it("reports a number missing from the Twilio account", () => {
    expect(planNumber("C", "+1", null, T).status).toBe("not_in_account");
  });
});
