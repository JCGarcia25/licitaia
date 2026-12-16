import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f5efff",
          100: "#ebdfff",
          200: "#dbcbff",
          300: "#c8afff",
          400: "#a57df7",
          500: "#8750f1",
          600: "var(--violet-600)",
          700: "#4614b9",
          800: "var(--violet-900)",
          900: "var(--navy-900)",
        },
        teal: {
          DEFAULT: "#14B8A6",
          light: "#5eead4",
          dark: "#0f766e",
        },
      },
      fontFamily: {
        sans: ["DM Sans", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,.06), 0 1px 3px rgba(16,24,40,.1)",
        lift: "0 8px 24px rgba(11,59,103,.12)",
      },
      keyframes: {
        fadeUp: { "0%": { opacity: "0", transform: "translateY(12px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        pulseSoft: { "0%,100%": { opacity: "1" }, "50%": { opacity: ".55" } },
      },
      animation: {
        fadeUp: "fadeUp .5s ease both",
        pulseSoft: "pulseSoft 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
