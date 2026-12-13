import type { Metadata } from "next";
import { Fragment_Mono, Public_Sans, Young_Serif } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/lib/constants";
import { env } from "@/lib/env";

const description =
  "Catchline is a text message assistant for businesses that book by phone, from Ontario home services to clinics, salons and restaurants. When a call goes unanswered it texts the caller back within seconds, finds out what they need, and pages your team.";

// Fonts are downloaded at build time and served from our own domain, so a
// visit never sends the visitor's IP address to Google (2026-12-06; the
// Google Fonts stylesheet link was removed for privacy).
const sans = Public_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });
const display = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--font-display", display: "swap" });
const mono = Fragment_Mono({ subsets: ["latin"], weight: "400", variable: "--font-mono", display: "swap" });

// A malformed NEXT_PUBLIC_APP_URL (e.g. missing https://) must never break the
// build; without a base, Next just skips absolute OG URLs.
function metadataBase(): URL | undefined {
  try {
    return new URL(env.appUrl());
  } catch {
    return undefined;
  }
}

export const metadata: Metadata = {
  metadataBase: metadataBase(),
  title: `${BRAND.name}: ${BRAND.tagline}`,
  description,
  openGraph: {
    title: `${BRAND.name}: ${BRAND.tagline}`,
    description,
    type: "website",
    siteName: BRAND.name,
  },
  // Google Search Console ownership check (2026-12-07). Public by design;
  // removing it un-verifies the site in Search Console.
  verification: { google: "yfWOTHuHj-j-yyCqiPxIw9h5CsVZ2hNgd9b6Mx4AtoI" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${mono.variable}`}>
      <head>
        {/* Marks JS as available before first paint so scroll-reveal styles
            (which hide content until it enters the viewport) never apply for
            no-JS visitors. See globals.css. On the landing page it also turns
            on the scroll-driven scenes, unless the visitor prefers reduced
            motion or the screen is narrower than 768px (phones get the
            normal stacked page with scroll reveals; pinned full-screen scenes
            fight the mobile address bar and hide tall sections). See
            src/components/landing/Scenes.tsx. */}
        <script
          dangerouslySetInnerHTML={{ __html:
              "var d=document.documentElement;d.classList.add('js');if(location.pathname==='/'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&matchMedia('(min-width: 768px)').matches)d.classList.add('scenes')" }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
