import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        // "Public Sans" (from the design) with a system fallback so it renders
        // instantly and never blocks the build.
        sans: [
          "Public Sans",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        // Editorial serif for marketing headings (landing, legal). App UI stays sans.
        // Young Serif ships one weight only: build hierarchy with size, never bold it.
        // (Fraunces, then Newsreader, were retired; see docs/15.)
        display: ["Young Serif", "Georgia", "Cambria", "Times New Roman", "serif"],
        // "Switchboard" mono voice: micro-labels, timestamps, log-style captions.
        // Fragment Mono ships regular weight only; never bold it.
        mono: ["Fragment Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      colors: {
        // 2026-12-02 (Sir): colour scheme matched to catchline.ai. Near-white
        // page, near-black text, one electric-blue accent. The blue runs
        // 50-700; 800/900 are the near-black ink used for headings and the
        // dark bands, so existing `brand-900` text and bands become black.
        brand: {
          50: "#eef0ff",
          100: "#dfe3ff",
          200: "#c4cbff",
          300: "#9aa6ff",
          400: "#6b7bff",
          500: "#3454fe",
          600: "#1e0aff",
          700: "#1707cc",
          800: "#262626",
          900: "#171717",
        },
        // Orange is now a status colour only (missed call, waiting), as in
        // the reference site's status dots. Not for buttons.
        signal: {
          50: "#fff7ed",
          100: "#ffedd5",
          200: "#fed7aa",
          300: "#fdba74",
          400: "#fb923c",
          500: "#f97316",
          600: "#ea580c",
          700: "#c2410c",
          800: "#9a3412",
          900: "#7c2d12",
        },
        // Neutral greys (no warm or cool tint), mapped onto `slate` so every
        // existing class picks them up.
        slate: {
          50: "#fafafa",
          100: "#f5f5f5",
          200: "#e5e7eb",
          300: "#d2d6db",
          400: "#a3a3a3",
          500: "#6b6b6b",
          600: "#525252",
          700: "#404040",
          800: "#262626",
          900: "#171717",
          950: "#0a0a0a",
        },
      },
      boxShadow: {
        // Soft, low-contrast elevation, no glow.
        card: "0 1px 2px rgba(16, 24, 40, 0.04), 0 1px 3px rgba(16, 24, 40, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
