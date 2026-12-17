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
        sans: ["var(--font-figtree)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        navy: {
          700: "#1d3e61",
          800: "#102a43",
          900: "#0B1F3A",
          950: "#061326",
        },
        teal: {
          50: "#E8F5F2",
          100: "#d1ede7",
          200: "#a5dcd0",
          300: "#71c4b5",
          400: "#3ea695",
          500: "#198c7f",
          600: "#0F766E",
          700: "#0F766E",
          800: "#115e59",
          900: "#134e4a",
        },
        mint: {
          50: "#F4FAF8",
          100: "#E8F5F2",
          200: "#D0EBE4",
        },
        marigold: {
          400: "#F2B84B",
          500: "#E5A530",
        },
      },
    },
  },
  plugins: [],
};

export default config;
