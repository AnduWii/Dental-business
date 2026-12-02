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
        // 2026-12-02 (Sir): "a normal mature colour scheme that's easy on the
        // eyes". Deep navy ink, one muted blue accent, warm off-white page and
        // warm greys. Nothing saturated, nothing neon.
        brand: {
          50: "#eef3f9",
          100: "#dbe5f1",
          200: "#b8cbe2",
          300: "#93acc9",
          400: "#6487b0",
          500: "#406c9c",
          600: "#2c5282",
          700: "#234268",
          800: "#1e3450",
          900: "#1a2b42",
        },
        // Muted clay: status only (missed call, waiting, replying). Not for
        // buttons.
        signal: {
          50: "#fcf5f0",
          100: "#f8e6da",
          200: "#f0cbb4",
          300: "#e3a885",
          400: "#d3875c",
          500: "#c2683a",
          600: "#a6532b",
          700: "#874223",
          800: "#7a3a1c",
          900: "#5e2e18",
        },
        // Warm greys, mapped onto `slate` so every existing class picks
        // them up. 50 is the page background.
        slate: {
          50: "#f7f6f3",
          100: "#f0eee9",
          200: "#e4e1da",
          300: "#d1ccc3",
          400: "#a8a29e",
          500: "#6f6963",
          600: "#57524c",
          700: "#45413c",
          800: "#2d2a27",
          900: "#1f1d1b",
          950: "#0f0e0d",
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
