import type { MetadataRoute } from "next";

const BASE = "https://www.catchlineservices.com";

// Public pages only, so Google finds them (and the site icon) faster.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/contact", "/privacy", "/terms", "/dpa"].map((path) => ({
    url: `${BASE}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.5,
  }));
}
