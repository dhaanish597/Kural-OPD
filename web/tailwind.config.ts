import type { Config } from "tailwindcss";

/**
 * Kural design tokens. The landing page set the palette: the patient's side of the product sits on
 * the dark forest "stage", the clinic's side on cream paper. Every text pairing used in the app is at
 * least 5.5:1 contrast (see docs/design/DESIGN_SYSTEM.md).
 */
const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: "#102b24", // patient stage background
        pine: "#18382d", // primary text on paper, staff ink
        moss: "#4a6354", // secondary text on paper, input borders
        haze: "#b9c7b4", // secondary text on the forest stage
        cream: "#f6efdd", // page paper; primary text on the stage
        paper: "#fbf7ee", // raised paper surfaces
        rule: "#ddd5c0", // hairlines and dividers (decorative only)
        coral: { DEFAULT: "#efb998", light: "#f5cbae" }, // the one action colour on the stage; light = hover
        clay: "#9b4527", // coral's text-safe partner on paper
        butter: "#f4d88c", // "unclear, ask the patient" marker
        alarm: "#b3261e", // red flags only, always paired with words
      },
      fontFamily: {
        sans: ["Arial", '"Noto Sans Tamil"', "Helvetica", "sans-serif"],
        serif: ['"Iowan Old Style"', '"Palatino Linotype"', '"Book Antiqua"', "Georgia", "serif"],
        tamil: ['"Noto Sans Tamil"', "Arial", "sans-serif"],
        "tamil-serif": ['"Noto Serif Tamil"', '"Noto Sans Tamil"', "Georgia", "serif"],
      },
      boxShadow: {
        glow: "0 18px 60px -12px rgb(239 185 152 / 0.55)", // coral halo under the idle mic
      },
      keyframes: {
        "ring-sweep": { to: { transform: "rotate(360deg)" } },
      },
      animation: {
        "ring-sweep": "ring-sweep 1.6s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
