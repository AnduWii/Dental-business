// =====================================================================
// One-click Catchline number for a clinic
//
// Finds a Canadian local number (voice + SMS) in the clinic's area code,
// buys it with both webhooks already pointed at this app, and returns it so
// the caller can save it as the clinic's routing key. Takes a minimal client
// interface so the flow is tested without buying real numbers.
// =====================================================================
import type { WebhookTargets } from "@/lib/webhooks";

// Greater Toronto and nearby Ontario area codes, tried in this order when the
// clinic's own area code has nothing available.
export const FALLBACK_AREA_CODES = ["647", "437", "416", "905", "289", "365"];

export interface ProvisionClient {
  search(areaCode: string): Promise<string[]>; // E.164 numbers, best first
  buy(opts: {
    phoneNumber: string;
    friendlyName: string;
    targets: WebhookTargets;
  }): Promise<{ phoneNumber: string; sid: string }>;
}

export interface ProvisionResult {
  phoneNumber: string;
  sid: string;
  areaCode: string;
  usedFallback: boolean;
}

// "647" from "+16475551234", "(647) 555-1234" or "647". Null if not a
// North American area code.
export function areaCodeFrom(input: unknown): string | null {
  const digits = String(input ?? "").replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  const code = ten.length === 10 || ten.length === 3 ? ten.slice(0, 3) : null;
  return code && /^[2-9]\d\d$/.test(code) ? code : null;
}

// The order to search in: the wanted code first, then the fallbacks.
export function searchOrder(wanted: string | null): string[] {
  const order = wanted ? [wanted] : [];
  for (const c of FALLBACK_AREA_CODES) if (!order.includes(c)) order.push(c);
  return order;
}

export async function provisionNumber(
  client: ProvisionClient,
  opts: { wantedAreaCode: string | null; friendlyName: string; targets: WebhookTargets },
): Promise<ProvisionResult> {
  for (const code of searchOrder(opts.wantedAreaCode)) {
    const found = await client.search(code);
    if (!found.length) continue;
    const bought = await client.buy({
      phoneNumber: found[0],
      friendlyName: opts.friendlyName,
      targets: opts.targets,
    });
    return {
      phoneNumber: bought.phoneNumber,
      sid: bought.sid,
      areaCode: code,
      usedFallback: code !== opts.wantedAreaCode,
    };
  }
  throw new Error(
    `No numbers with voice and text are available in ${searchOrder(opts.wantedAreaCode).join(", ")} right now.`,
  );
}
