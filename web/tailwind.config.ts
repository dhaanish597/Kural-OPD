import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#1A1A1A",
        paper: "#F1F0EC",
        cobalt: "#0041CA",
        amberpulse: "#FFA946",
        lavender: "#F0D7FF",
      },
    },
  },
  plugins: [],
};

export default config;
