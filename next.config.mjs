// Only our own code, Supabase (auth, data, realtime) and, on previews, the
// Vercel toolbar may load. Inline scripts stay allowed: Next.js needs them
// unless every page is rendered per request with a nonce.
function supabaseOrigins() {
  try {
    const { host } = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
    return `https://${host} wss://${host}`;
  } catch {
    return "https://*.supabase.co wss://*.supabase.co";
  }
}
const dev = process.env.NODE_ENV === "development";
const toolbar = process.env.VERCEL_ENV === "preview" ? " https://vercel.live" : "";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}${toolbar}`,
  `style-src 'self' 'unsafe-inline'${toolbar}`,
  `img-src 'self' data: blob:${toolbar}`,
  `font-src 'self' data:${toolbar}`,
  `connect-src 'self' ${supabaseOrigins()}${dev ? " ws:" : ""}${toolbar}`,
  `frame-src 'self'${toolbar}`,
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // Force HTTPS for two years (Vercel terminates TLS and auto-renews certs).
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // Don't let browsers MIME-sniff responses.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // No framing, clickjacking protection for the dashboard.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false, // don't advertise the framework
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
