import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        canvas: "#f8f8f8",
        surface: "#ffffff",
        hairline: "#ebebeb",
        ink: "#000000",
        muted: "#666666",
        subtle: "#8a8a8a",
        diaBlue: "#0358f7",
        diaSky: "#96d0ff",
        diaLime: "#f2fcb3",
        diaYellow: "#ffdc5c",
        // Alias agar komponen lama tetap kompatibel tanpa error
        paper: {
          DEFAULT: "#f8f8f8",
          surface: "#ffffff",
          warm: "#f1f1f1",
        },
        line: {
          DEFAULT: "#ebebeb",
          strong: "#d8d8d8",
        },
        accent: {
          DEFAULT: "#000000",
          hover: "#262626",
        },
      },
      borderRadius: {
        apple: "1.25rem",
        frame: "1.75rem",
        pill: "9999px",
      },
      boxShadow: {
        nav: "0 8px 32px rgba(0, 0, 0, 0.04)",
        window: "0 30px 90px -24px rgba(0, 0, 0, 0.12)",
        subtle: "0 2px 12px rgba(0, 0, 0, 0.03)",
        lift: "0 16px 40px -16px rgba(0, 0, 0, 0.10)",
      },
    },
  },
  plugins: [],
};

export default config;
