// =====================================================================
// POST /api/contact
//
// The website contact form. Every submission is saved to the database first
// (so nothing is lost even if email is not set up), then emailed to the team
// inbox through Resend when RESEND_API_KEY is configured.
// =====================================================================
import { NextRequest, NextResponse } from "next/server";
import { BRAND } from "@/lib/constants";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { contactEmail, parseContact, type ContactSubmission } from "@/lib/contact";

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

// Saved to contact_messages, which can be erased on request. Before migration
// 0008 is applied that table is missing, so fall back to the audit log.
async function saveContact(s: ContactSubmission): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { clinic, ...rest } = s;
    const { error } = await admin
      .from("contact_messages")
      .insert({ ...rest, business: clinic || null });
    if (!error) return true;
    console.warn("[contact] contact_messages unavailable (apply migration 0008?):", error.code);
    const { error: auditErr } = await admin.from("audit_log").insert({
      actor_email: s.email,
      action: "contact.submit",
      target: s.topic,
      metadata: { ...s },
    });
    if (auditErr) console.error("[contact] not saved:", auditErr.message);
    return !auditErr;
  } catch (err) {
    console.error("[contact] not saved:", err instanceof Error ? err.message : err);
    return false;
  }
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
  const saved = await saveContact(s);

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
    console.warn("[contact] RESEND_API_KEY not set; submission saved to the database only");
  }

  // Never say "sent" when the message reached nobody.
  if (!saved && !emailed) {
    return NextResponse.json(
      { ok: false, error: `Your message could not be sent. Please email ${BRAND.supportEmail}.` },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, emailed });
}
