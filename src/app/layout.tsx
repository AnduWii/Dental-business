import type { Metadata } from "next";
import "./globals.css";
import { BRAND } from "@/lib/constants";
import { env } from "@/lib/env";

const description =
  "Catchline is a text message assistant for businesses that book by phone, from Ontario home services to clinics, salons and restaurants. When a call goes unanswered it texts the caller back within seconds, finds out what they need, and pages your team.";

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
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Marks JS as available before first paint so scroll-reveal styles
            (which hide content until it enters the viewport) never apply for
            no-JS visitors. See globals.css. On the landing page it also turns
            on the scroll-driven scenes, unless the visitor prefers reduced
            motion or the screen is narrower than 1024px (phones and tablets get
            the normal stacked page; pinned full-screen scenes fight the
            mobile address bar, hide tall sections, and were cramped at
            tablet width, audit 2026-12-06). Keep the check in step with
            wantsScenes() in Scenes.tsx. See
            src/components/landing/Scenes.tsx. */}
        <script
          dangerouslySetInnerHTML={{ __html:
              "var d=document.documentElement;d.classList.add('js');if(location.pathname==='/'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&matchMedia('(min-width: 1024px)').matches)d.classList.add('scenes')" }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fragment+Mono&family=Public+Sans:wght@400;500;600;700&family=Young+Serif&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
