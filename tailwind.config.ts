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
        // 2026-12 rebrand (wider market: home services, clinics, anything
        // booked by phone). Deep pine for structure and ink bands, replacing
        // the clinical steel-blue. Kept muted on purpose, not neon.
        brand: {
          50: "#eef6f4",
          100: "#d5e9e4",
          200: "#acd3ca",
          300: "#7cb5a9",
          400: "#4f9687",
          500: "#2f7a6c",
          600: "#1f6357",
          700: "#1a4f46",
          800: "#163f39",
          900: "#10302c",
        },
        // "Signal" orange: the one warm accent. Primary marketing CTAs and the
        // missed-call cue only (hi-vis, the colour of an alert you act on).
        // White text passes AA on 600 and darker.
        signal: {
          50: "#fff4ed",
          100: "#ffe4d1",
          200: "#fdc49f",
          300: "#f99a66",
          400: "#f0703a",
          500: "#e0561f",
          600: "#c24314",
          700: "#9c3412",
          800: "#7d2c14",
          900: "#662714",
        },
        // Neutrals are warm stone, not cool slate. Mapped onto the `slate`
        // name so every existing class picks it up without a rename.
        slate: {
          50: "#fafaf9",
          100: "#f5f5f4",
          200: "#e7e5e4",
          300: "#d6d3d1",
          400: "#a8a29e",
          500: "#78716c",
          600: "#57534e",
          700: "#44403c",
          800: "#292524",
          900: "#1c1917",
          950: "#0c0a09",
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
