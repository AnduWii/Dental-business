// POST   /api/push/subscribe  save this device for pop-up alerts
// DELETE /api/push/subscribe  remove it
// Signed-in staff only; the clinic comes from the user's own profile.
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { pushConfigured } from "@/lib/push";
import { isPushEndpoint } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function currentStaff() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("clinic_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile?.clinic_id) return null;
  return { userId: user.id, clinicId: profile.clinic_id as string };
}

function readSubscription(body: unknown) {
  const b = body as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  const endpoint = typeof b?.endpoint === "string" ? b.endpoint : "";
  const p256dh = typeof b?.keys?.p256dh === "string" ? b.keys.p256dh : "";
  const auth = typeof b?.keys?.auth === "string" ? b.keys.auth : "";
  if (!isPushEndpoint(endpoint) || endpoint.length > 1000 || !p256dh || !auth) return null;
  if (p256dh.length > 200 || auth.length > 100) return null;
  return { endpoint, p256dh, auth };
}

export async function POST(req: NextRequest) {
  if (!pushConfigured()) {
    return NextResponse.json({ ok: false, error: "Phone alerts are not set up yet." }, { status: 503 });
  }
  const staff = await currentStaff();
  if (!staff) return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  const sub = readSubscription(await req.json().catch(() => null));
  if (!sub) return NextResponse.json({ ok: false, error: "Bad subscription." }, { status: 400 });

  const admin = createAdminClient();
  const { error } = await admin.from("push_subscriptions").upsert(
    {
      clinic_id: staff.clinicId,
      user_id: staff.userId,
      ...sub,
      user_agent: (req.headers.get("user-agent") || "").slice(0, 300),
    },
    { onConflict: "endpoint" },
  );
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const staff = await currentStaff();
  if (!staff) return NextResponse.json({ ok: false }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { endpoint?: unknown };
  if (typeof b.endpoint !== "string") return NextResponse.json({ ok: false }, { status: 400 });
  const admin = createAdminClient();
  await admin.from("push_subscriptions").delete().eq("endpoint", b.endpoint).eq("user_id", staff.userId);
  return NextResponse.json({ ok: true });
}
