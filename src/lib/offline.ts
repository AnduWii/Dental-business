// Temporary site shutdown (owner request, 2026-12-22). While offline, the live
// deployment answers every page, form and signed-in API with a plain 503 notice.
// Phone, text and scheduled-job endpoints stay up so callers are never dropped.
//
// To bring the site back: set SITE_OFFLINE=false in Vercel and redeploy, or
// change OFFLINE_BY_DEFAULT to false.
const OFFLINE_BY_DEFAULT = true;

// Each of these checks its own caller (Twilio signature, CRON_SECRET, Stripe signature).
const STILL_SERVED = ["/api/twilio/", "/api/cron/", "/api/stripe/webhook"];

type EnvVars = Record<string, string | undefined>;

export function isSiteOffline(vars: EnvVars = process.env): boolean {
  const flag = vars.SITE_OFFLINE?.trim().toLowerCase();
  if (flag === "true") return true;
  if (flag === "false") return false;
  // Local dev and Vercel previews stay usable so fixes can be reviewed. If
  // VERCEL_ENV is missing on a production build, stay offline.
  if (vars.NODE_ENV !== "production" || vars.VERCEL_ENV === "preview") return false;
  return OFFLINE_BY_DEFAULT;
}

export function servedWhileOffline(path: string): boolean {
  return STILL_SERVED.some((p) => (p.endsWith("/") ? path.startsWith(p) : path === p));
}

const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Catchline is offline</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f3f5f6;color:#0f2238;font:17px/1.6 system-ui,sans-serif}
main{max-width:30rem;padding:2rem}
h1{font:400 2rem/1.2 Georgia,serif;margin:0 0 .75rem}
p{margin:0}
</style>
</head>
<body><main><h1>Catchline is offline for now</h1><p>We are doing some work on the site. Please check back later.</p></main></body>
</html>`;

export function offlineResponse(): Response {
  return new Response(PAGE, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": "86400",
      "X-Robots-Tag": "noindex",
    },
  });
}
