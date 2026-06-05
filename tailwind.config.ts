import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        'anta-bg': '#06080C',
        'anta-surface': '#0B1018',
        'anta-border': '#182030',
        'anta-accent': '#00FFB2',
        'anta-blue': '#4488FF',
        'anta-text': '#E0EAF5',
        'anta-muted': '#3E5570',
        'anta-highlight': '#0E1A28',
      },
      fontFamily: {
        syne: ['var(--font-syne)', 'sans-serif'],
        mono: ['var(--font-space-mono)', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
