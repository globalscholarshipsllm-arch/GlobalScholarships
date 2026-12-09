import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#101D36", 800: "#16263F", 900: "#0B1526" },
        ivory: "#F5F2EA",
        gold: { DEFAULT: "#C5A45D", dark: "#7C6535" /* AA on ivory (4.98:1); brand gold unchanged */, light: "#E4D3AC" },
        mist: "#E7EDF4",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: { card: "0 1px 2px rgba(16,29,54,.06), 0 8px 24px -12px rgba(16,29,54,.18)" },
    },
  },
  plugins: [],
};
export default config;
