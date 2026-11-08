/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "../../packages/**/*.{js,ts,jsx,tsx}"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        lne: {
          paper: 'var(--bg-paper)',
          surface: 'var(--surface)',
          elevated: 'var(--surface-elevated)',
          text: 'var(--text-primary)',
          'text-secondary': 'var(--text-secondary)',
          'text-muted': 'var(--text-muted)',
          border: 'var(--border-primary)',
          'border-strong': 'var(--border-strong)',
          accent: 'var(--accent)',
          'accent-hover': 'var(--accent-hover)',
        },
        // Direct palette references
        paper: {
          light: '#F5F4EF',
          dark: '#171816',
        },
        terracotta: {
          DEFAULT: '#B64E37',
          hover: '#963D2B',
          glow: '#D77B62',
        }
      }
    },
  },
  plugins: [],
}
