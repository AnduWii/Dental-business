import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        // "Public Sans" (from the design) with a system fallback so it renders
        // instantly and never blocks the build.
        sans: [
          "var(--font-sans)",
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
        display: ["var(--font-display)", "Young Serif", "Georgia", "Cambria", "Times New Roman", "serif"],
        // "Switchboard" mono voice: micro-labels, timestamps, log-style captions.
        // Fragment Mono ships regular weight only; never bold it.
        mono: ["var(--font-mono)", "Fragment Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      colors: {
        // 2026-12-04 (frontend-design pass): the warm cream + muted blue
        // palette read as generic AI styling. This one comes from the logo:
        // cool chalk page, white panels, deep ink text, logo teal for the
        // one accent, dispatch amber for status only.
        // brand: logo teal at 600 (buttons, links, the word "Catchline"),
        // 700 is its hover, 900 is the ink used for text and dark bands.
        brand: {
          50: "#eef5f8",
          100: "#dcebf1",
          200: "#bcd7e2",
          300: "#93bccd",
          400: "#5e98b0",
          500: "#357e9b",
          600: "#1f6a86",
          700: "#16536a",
          800: "#133a52",
          900: "#0f2238",
        },
        // Dispatch amber: status only (missed call, waiting, replying). Not
        // for buttons.
        signal: {
          50: "#fdf6ea",
          100: "#faeacb",
          200: "#f3d293",
          300: "#e6b35a",
          400: "#d4922a",
          500: "#b86e00",
          600: "#9a5b00",
          700: "#7c4900",
          800: "#643b00",
          900: "#4a2c00",
        },
        // Cool greys, mapped onto `slate` so every existing class picks
        // them up. 50 is the chalk page background.
        slate: {
          50: "#f3f5f6",
          100: "#e9edf0",
          200: "#dce2e6",
          300: "#c3ccd3",
          400: "#93a0ab",
          500: "#64717d",
          600: "#4b5763",
          700: "#39434e",
          800: "#252e38",
          900: "#17202a",
          950: "#0b1118",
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
