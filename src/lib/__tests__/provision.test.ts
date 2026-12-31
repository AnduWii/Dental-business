import { describe, expect, it } from "vitest";
import { areaCodeFrom, provisionNumber, searchOrder, type ProvisionClient } from "@/lib/provision";

const targets = {
  voiceUrl: "https://www.catchlineservices.com/api/twilio/voice",
  smsUrl: "https://www.catchlineservices.com/api/twilio/sms",
};

function fakeClient(stock: Record<string, string[]>) {
  const bought: { phoneNumber: string; friendlyName: string; targets: typeof targets }[] = [];
  const searched: string[] = [];
  const client: ProvisionClient = {
    async search(code) {
      searched.push(code);
      return stock[code] ?? [];
    },
    async buy(opts) {
      bought.push(opts);
      return { phoneNumber: opts.phoneNumber, sid: "PN123" };
    },
  };
  return { client, bought, searched };
}

describe("area code", () => {
  it("reads it from any common phone format", () => {
    expect(areaCodeFrom("+16475551234")).toBe("647");
    expect(areaCodeFrom("(905) 555-1234")).toBe("905");
    expect(areaCodeFrom("437")).toBe("437");
  });

  it("returns null for anything else", () => {
    for (const bad of ["", null, "12345", "+44 20 7946 0958", "123"]) expect(areaCodeFrom(bad)).toBeNull();
  });

  it("searches the wanted code first, then Toronto-area fallbacks, without repeats", () => {
    expect(searchOrder("905")).toEqual(["905", "647", "437", "416", "289", "365"]);
    expect(searchOrder(null)[0]).toBe("647");
  });
});

describe("provisionNumber", () => {
  it("buys one number in the wanted area code with both webhooks set", async () => {
    const { client, bought } = fakeClient({ "905": ["+19055550001", "+19055550002"] });
    const r = await provisionNumber(client, { wantedAreaCode: "905", friendlyName: "Bright Smile", targets });
    expect(r).toEqual({ phoneNumber: "+19055550001", sid: "PN123", areaCode: "905", usedFallback: false });
    expect(bought).toHaveLength(1);
    expect(bought[0].targets).toEqual(targets);
  });

  it("falls back to a nearby code when the wanted one is empty", async () => {
    const { client, searched } = fakeClient({ "437": ["+14375550001"] });
    const r = await provisionNumber(client, { wantedAreaCode: "416", friendlyName: "X", targets });
    expect(searched).toEqual(["416", "647", "437"]);
    expect(r.usedFallback).toBe(true);
  });

  it("buys nothing and says so when every code is empty", async () => {
    const { client, bought } = fakeClient({});
    await expect(
      provisionNumber(client, { wantedAreaCode: "647", friendlyName: "X", targets }),
    ).rejects.toThrow(/No numbers/);
    expect(bought).toHaveLength(0);
  });
});
