import type { Config } from "tailwindcss";

// Colours come from the values in app/theme.css, so a theme change reaches
// every component. Opacity modifiers (bg-black/20) mix with transparent.
const themed = (name: string) =>
  `color-mix(in srgb, var(${name}) calc(<alpha-value> * 100%), transparent)`;

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  // The theme decides light or dark; `dark:` classes never apply.
  darkMode: ["class", ".theme-dark-variant-unused"],
  theme: {
    extend: {
      colors: {
        black: themed("--text"),
        white: themed("--page"),
        red: themed("--danger"),
        gray: themed("--selected-bg"),
        blue: themed("--link"),
        "dark-blue": themed("--link"),
        muted: themed("--text-muted"),
        warning: themed("--warning"),
        ok: themed("--ok"),
        selected: themed("--view-selected"),
      },
    },
  },
  plugins: [],
};
export default config;
