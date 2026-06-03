import type { Config } from "tailwindcss";

/**
 * Design system: minimalist, gray/white base with a single strong accent.
 * Aesthetic reference: Linear / Vercel — restrained, lots of whitespace,
 * one confident accent color used sparingly for emphasis.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Neutral scale (the backbone of the UI)
        ink: "#0A0A0A",
        canvas: "#FAFAFA",
        surface: "#FFFFFF",
        line: "#ECECEC",
        // Single strong accent, used only for emphasis / interaction
        accent: {
          DEFAULT: "#3B5BFF",
          soft: "#EEF1FF",
          ink: "#1E36C7",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(10,10,10,0.04), 0 1px 1px rgba(10,10,10,0.03)",
        pop: "0 8px 30px rgba(10,10,10,0.10)",
      },
      borderRadius: {
        xl: "14px",
      },
    },
  },
  plugins: [],
};

export default config;
