import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        burgundy: {
          950: "#2E060B",
          900: "#4A0A12",
          800: "#6B0E1B",
          700: "#8C1224",
          600: "#B01A2E",
        },
        gold: {
          300: "#FFD966",
          400: "#F7C531",
          500: "#E9A912",
          600: "#C98A0A",
        },
        ivory: {
          50: "#FFFCF5",
          100: "#FFF6E3",
          200: "#F8E9C8",
        },
        ink: {
          900: "#1F1417",
          700: "#4A3A3F",
          500: "#7A6A6F",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Impact", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
