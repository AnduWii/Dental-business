// =====================================================================
// POST /api/contact
//
// The website contact form. Every submission is saved to the audit log first
// (so nothing is lost even if email is not set up), then emailed to the team
// inbox through Resend when RESEND_API_KEY is configured.
// =====================================================================
import { NextRequest, NextResponse } from "next/server";
import { BRAND } from "@/lib/constants";
import { env } from "@/lib/env";
import { logAudit } from "@/lib/audit";
import { contactEmail, parseContact } from "@/lib/contact";

export const dynamic = "force-dynamic";

// Best-effort per-instance throttle: 5 submissions per IP per 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const hits = new Map<string, number[]>();
function throttled(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

export async function POST(req: NextRequest) {
  let raw: Record<string, unknown>;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }

  // Honeypot: real people never fill the hidden "website" field.
  if (typeof raw.website === "string" && raw.website.trim()) {
    return NextResponse.json({ ok: true });
  }

  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (throttled(ip)) {
    return NextResponse.json(
      { ok: false, error: "Too many messages. Please try again in a few minutes." },
      { status: 429 },
    );
  }

  const parsed = parseContact(raw);
  if (!parsed.ok) {
    return NextResponse.json(parsed, { status: 400 });
  }
  const s = parsed.value;

  // 1) Save it, so the team can see it in /admin even if email fails.
  await logAudit({
    clinicId: null,
    actorEmail: s.email,
    action: "contact.submit",
    target: s.topic,
    metadata: { ...s },
  });

  // 2) Email it to the team inbox.
  const key = env.resendKey();
  let emailed = false;
  if (key) {
    const { subject, text } = contactEmail(s);
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          from: env.contactFromEmail(),
          to: BRAND.supportEmail,
          reply_to: s.email,
          subject,
          text,
        }),
      });
      emailed = res.ok;
      if (!res.ok) console.error("[contact] Resend refused:", res.status, await res.text());
    } catch (err) {
      console.error("[contact] email failed:", err);
    }
  } else {
    console.warn("[contact] RESEND_API_KEY not set; submission saved to the audit log only");
  }

  return NextResponse.json({ ok: true, emailed });
}
