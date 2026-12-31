// Site shutdown switch. Taken offline 2026-12-22 (owner request) and brought
// back online 2026-12-31 (owner request). While offline, the live deployment
// answers every page, form and signed-in API with a plain 503 notice, and the
// phone and text line is paused: calls get a busy signal, incoming texts get no
// reply and nothing is stored, and the waitlist job sends nothing.
//
// To take the site offline again: set SITE_OFFLINE=true in Vercel and redeploy,
// or change OFFLINE_BY_DEFAULT to true.
const OFFLINE_BY_DEFAULT = false;

const STILL_SERVED = ["/api/stripe/webhook"]; // checks Stripe's signature itself

// Valid replies for Twilio. An error status would make it read "an application
// error has occurred" to callers, so tell it to do nothing instead.
const PAUSED_TWIML: Record<string, string> = {
  "/api/twilio/voice": '<Response><Reject reason="busy"/></Response>',
  "/api/twilio/sms": "<Response/>",
  "/api/twilio/recording": "<Response/>",
};

type EnvVars = Record<string, string | undefined>;

export function isSiteOffline(vars: EnvVars = process.env): boolean {
  const flag = vars.SITE_OFFLINE?.trim().toLowerCase();
  if (flag === "true") return true;
  if (flag === "false") return false;
  // Local dev and Vercel previews stay usable so fixes can be reviewed even
  // while production is switched off.
  if (vars.NODE_ENV !== "production" || vars.VERCEL_ENV === "preview") return false;
  return OFFLINE_BY_DEFAULT;
}

export function servedWhileOffline(path: string): boolean {
  return STILL_SERVED.includes(path);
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

export function offlineResponse(path: string): Response {
  const twiml = Object.hasOwn(PAUSED_TWIML, path) ? PAUSED_TWIML[path] : undefined;
  if (twiml) {
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>${twiml}`, {
      headers: { "Content-Type": "text/xml; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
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
