// Refreshes the Supabase auth session on every navigation and gates the
// dashboard. Twilio webhooks live under /api and are skipped by SESSION_PATHS,
// so they're never redirected or auth-checked. Also serves the offline notice
// while the site is down (src/lib/offline.ts).
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { env } from "@/lib/env";
import { isSiteOffline, offlineResponse, servedWhileOffline } from "@/lib/offline";

type CookieToSet = { name: string; value: string; options: CookieOptions };

const PROTECTED = [
  "/dashboard",
  "/conversations",
  "/settings",
  "/notifications",
  "/missed-calls",
  "/appointments",
  "/onboarding",
  "/admin",
];

// Session handling runs on everything except API routes, Next internals and static files.
const SESSION_PATHS = /^\/(?!api|_next\/static|_next\/image|favicon.ico|.*\.).*$/;

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (isSiteOffline()) {
    return servedWhileOffline(path) ? NextResponse.next() : offlineResponse(path);
  }
  if (!SESSION_PATHS.test(path)) return NextResponse.next();

  const isProtected = PROTECTED.some((p) => path === p || path.startsWith(p + "/"));

  // Before Supabase is configured, let public pages render and keep the
  // dashboard behind a redirect to /login (which explains setup is needed).
  if (!env.isSupabaseConfigured()) {
    if (isProtected) return NextResponse.redirect(new URL("/login", request.url));
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.supabaseUrl(), env.supabaseAnonKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtected) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (user && (path === "/login" || path === "/signup")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}

export const config = {
  // Every path, so the offline notice can cover API routes and static files too.
  matcher: ["/:path*"],
};
