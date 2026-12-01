// =====================================================================
// GET /api/cron/waitlist
//
// Runs every 10 minutes (vercel.json crons). Expires waitlist offers whose
// reply-by time has passed, tells those patients, and offers each time to
// the next patient waiting. Vercel sends `Authorization: Bearer
// $CRON_SECRET`; without CRON_SECRET set the route stays off (503).
// =====================================================================
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { expireOffers } from "@/lib/waitlist";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET not set" }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const expired = await expireOffers(createAdminClient());
    return NextResponse.json({ ok: true, expired });
  } catch (err) {
    console.error("[cron/waitlist] failed:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
