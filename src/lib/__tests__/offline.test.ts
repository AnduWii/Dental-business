import { describe, expect, it } from "vitest";
import { isSiteOffline, offlineResponse, servedWhileOffline } from "@/lib/offline";

describe("site offline switch", () => {
  it("is online in production unless SITE_OFFLINE is set", () => {
    expect(isSiteOffline({ NODE_ENV: "production", VERCEL_ENV: "production" })).toBe(false);
    expect(isSiteOffline({ NODE_ENV: "production" })).toBe(false);
    expect(isSiteOffline({ NODE_ENV: "production", VERCEL_ENV: "production", SITE_OFFLINE: "true" })).toBe(true);
  });

  it("leaves previews and local dev usable", () => {
    expect(isSiteOffline({ NODE_ENV: "production", VERCEL_ENV: "preview" })).toBe(false);
    expect(isSiteOffline({ NODE_ENV: "development" })).toBe(false);
  });

  it("follows SITE_OFFLINE when set", () => {
    expect(isSiteOffline({ NODE_ENV: "production", SITE_OFFLINE: "false" })).toBe(false);
    expect(isSiteOffline({ NODE_ENV: "development", SITE_OFFLINE: "true" })).toBe(true);
  });

  it("keeps only the Stripe webhook running", () => {
    expect(servedWhileOffline("/api/stripe/webhook")).toBe(true);
    for (const p of ["/", "/login", "/dashboard", "/api/contact", "/api/twilio/voice", "/api/twilio/sms", "/api/cron/waitlist", "/logo.png"])
      expect(servedWhileOffline(p)).toBe(false);
  });

  it("answers pages and the cron job with an uncached 503", () => {
    for (const p of ["/", "/api/cron/waitlist"]) {
      const res = offlineResponse(p);
      expect(res.status).toBe(503);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
    }
  });

  it("rejects calls and stays silent on texts and recordings", async () => {
    const voice = offlineResponse("/api/twilio/voice");
    expect(voice.status).toBe(200);
    expect(voice.headers.get("Content-Type")).toContain("text/xml");
    expect(await voice.text()).toContain('<Reject reason="busy"/>');
    for (const p of ["/api/twilio/sms", "/api/twilio/recording"])
      expect(await offlineResponse(p).text()).toContain("<Response/>");
  });
});
