import type { MetadataRoute } from "next";

// Let search engines index the public site; keep the signed-in app and APIs out.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/dashboard", "/conversations", "/missed-calls", "/appointments", "/notifications", "/settings", "/billing", "/onboarding"],
    },
    sitemap: "https://www.catchlineservices.com/sitemap.xml",
  };
}
