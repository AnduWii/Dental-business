import type { MetadataRoute } from "next";

// Lets staff "Add to Home Screen" so the dashboard opens like an app.
// iPhones only allow website pop-up alerts once the site is added this way.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Catchline",
    short_name: "Catchline",
    description: "Missed-call alerts and patient conversations for your front desk.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0f2238",
    icons: [
      { src: "/icon.png?v=2026-12", sizes: "192x192", type: "image/png" },
      { src: "/apple-icon.png?v=2026-12", sizes: "180x180", type: "image/png" },
    ],
  };
}
