import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0a0908",
          2: "#14110f",
          3: "#1d1814",
        },
        bone: {
          DEFAULT: "#f5e7c4",
          dim: "#c2b290",
          faint: "#6b6147",
        },
        ember: {
          DEFAULT: "#d97706",
          soft: "#f59e0b",
        },
        gold: {
          DEFAULT: "#fbbf24",
        },
        rust: {
          DEFAULT: "#9f1239",
          soft: "#be123c",
        },
        teal: {
          DEFAULT: "#0d9488",
          soft: "#14b8a6",
        },
        // severity-specific
        sev: {
          critical: "#f87171",
          high: "#fb923c",
          medium: "#fbbf24",
          low: "#22d3ee",
          info: "#94a3b8",
        },
      },
      fontFamily: {
        serif: ["Cormorant Garamond", "Georgia", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.6s ease",
      },
    },
  },
  plugins: [],
};

export default config;
