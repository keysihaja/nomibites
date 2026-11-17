import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        chocolate: {
          DEFAULT: "#4A2C24", // Dark Chocolate — primary
          fg: "#FFFFFF",
        },
        cocoa: {
          light: "#9A7B6D",
          DEFAULT: "#795548", // Cocoa Brown — secondary
          dark: "#5D4037",
        },
        cream: {
          DEFAULT: "#F8F3E9", // Warm Cream — background
          dark: "#E9DDCC",    // Soft Beige — card/surface
        },
        caramel: {
          light: "#D9AF85",
          DEFAULT: "#C58B52", // Caramel — accent
          dark: "#A8723D",
        },
        charcoal: "#292524", // Text
        mutedbrown: "#A89A8A", // Secondary text
      },
      fontFamily: {
        display: ["var(--font-playfair)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px 0 rgb(74 44 36 / 0.08), 0 1px 2px -1px rgb(74 44 36 / 0.08)",
        "card-hover": "0 4px 12px 0 rgb(74 44 36 / 0.12)",
      },
      borderRadius: {
        lg: "0.75rem",
        xl: "1rem",
      },
    },
  },
  plugins: [],
};
export default config;
