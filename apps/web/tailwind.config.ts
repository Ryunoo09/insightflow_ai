import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font)"],
        mono: ["var(--font-mono)"],
      },
      colors: {
        background: "var(--ground)",
        ground: "var(--ground)",
        surface: "var(--raised)",
        "surface-raised": "var(--surface)",
        raised: "var(--raised)",
        active: "var(--active)",
        rule: "var(--rule)",
        border: "var(--border)",
        control: "var(--control)",
        foreground: "var(--text)",
        "muted-foreground": "var(--muted)",
        accent: {
          DEFAULT: "var(--accent)",
          ink: "var(--accent-ink)",
        },
        chart: { 1: "var(--chart-1)", 2: "var(--chart-2)", 3: "var(--chart-3)" },
        chrome: {
          DEFAULT: "var(--chrome)",
          raised: "var(--chrome-raised)",
          active: "var(--chrome-active)",
          border: "var(--chrome-border)",
          text: "var(--chrome-text)",
          muted: "var(--chrome-muted)",
          accent: "var(--chrome-accent)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          fill: "var(--primary-fill)",
          foreground: "var(--primary-foreground)",
        },
        success: "var(--positive)",
        warning: "var(--warning)",
        danger: "var(--negative)",
        info: "var(--info)",
        ring: "var(--ring)",
        pill: {
          positive: { bg: "var(--pill-positive-bg)", ink: "var(--pill-positive-ink)" },
          negative: { bg: "var(--pill-negative-bg)", ink: "var(--pill-negative-ink)" },
          warning: { bg: "var(--pill-warning-bg)", ink: "var(--pill-warning-ink)" },
          neutral: { bg: "var(--pill-neutral-bg)", ink: "var(--pill-neutral-ink)" },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
