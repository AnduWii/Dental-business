import { describe, expect, it } from "vitest";
import { isSiteOffline, offlineResponse, servedWhileOffline } from "@/lib/offline";

describe("site offline switch", () => {
  it("is offline in production, including when VERCEL_ENV is missing", () => {
    expect(isSiteOffline({ NODE_ENV: "production", VERCEL_ENV: "production" })).toBe(true);
    expect(isSiteOffline({ NODE_ENV: "production" })).toBe(true);
  });

  it("leaves previews and local dev usable", () => {
    expect(isSiteOffline({ NODE_ENV: "production", VERCEL_ENV: "preview" })).toBe(false);
    expect(isSiteOffline({ NODE_ENV: "development" })).toBe(false);
  });

  it("follows SITE_OFFLINE when set", () => {
    expect(isSiteOffline({ NODE_ENV: "production", SITE_OFFLINE: "false" })).toBe(false);
    expect(isSiteOffline({ NODE_ENV: "development", SITE_OFFLINE: "true" })).toBe(true);
  });

  it("keeps only phone, text, cron and Stripe webhooks running", () => {
    for (const p of ["/api/twilio/voice", "/api/twilio/sms", "/api/twilio/recording", "/api/cron/waitlist", "/api/stripe/webhook"])
      expect(servedWhileOffline(p)).toBe(true);
    for (const p of ["/", "/login", "/signup", "/dashboard", "/auth/callback", "/api/contact", "/api/stripe/checkout", "/api/conversations/1/messages", "/logo.png"])
      expect(servedWhileOffline(p)).toBe(false);
  });

  it("answers with an uncached 503", () => {
    const res = offlineResponse();
    expect(res.status).toBe(503);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});
