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
        sans: ['"Manrope"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Manrope"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Playful Precision Core Palette
        precision: {
          ink: '#171717',
          cream: '#F5ECCC',
          yellow: '#FFCA08',
          coral: '#F47B58',
          green: '#B6DD91',
          blue: '#B8DDE0',
          orange: '#FF5B18',
          paper: '#F7F5F0',
          white: '#FFFFFF',
          muted: '#737373',
          border: 'rgba(23, 23, 23, 0.08)',
          'border-strong': '#171717',
        },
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
          'accent-soft': 'var(--accent-soft)',
        },
        // Playful Precision Brand Palette
        brand: {
          butter: {
            DEFAULT: '#F5ECCC',
            soft: '#FAF5E3',
            deep: '#ECDDB0',
          },
          paper: {
            DEFAULT: '#F7F5F0',
            pure: '#FFFFFF',
            warm: '#F5ECCC',
          },
          coral: {
            DEFAULT: '#F47B58',
            hover: '#E06542',
            soft: '#FDEEEA',
            glow: '#F99F87',
          },
          lemon: {
            DEFAULT: '#FFCA08',
            soft: '#FFF6D1',
            deep: '#E5B507',
          },
          sage: {
            DEFAULT: '#B6DD91',
            soft: '#EEF6E6',
            deep: '#9EC976',
          },
          powder: {
            DEFAULT: '#B8DDE0',
            soft: '#F0F7F8',
            deep: '#98C9CC',
          },
          orange: {
            DEFAULT: '#FF5B18',
            soft: '#FFF0EA',
            deep: '#E04B0E',
          },
          rose: {
            DEFAULT: '#E8B8B5',
            soft: '#FAF0EF',
            deep: '#D49995',
          },
          ink: {
            DEFAULT: '#171717',
            soft: '#252522',
            elevated: '#2E2E2A',
          },
        },
      },
      boxShadow: {
        'tactile-sm': '0 1px 2px 0 rgba(23, 23, 21, 0.04), 0 1px 3px 1px rgba(23, 23, 21, 0.02)',
        'tactile': '0 2px 4px -1px rgba(23, 23, 21, 0.06), 0 4px 6px -1px rgba(23, 23, 21, 0.04)',
        'tactile-lg': '0 10px 15px -3px rgba(23, 23, 21, 0.07), 0 4px 6px -2px rgba(23, 23, 21, 0.05)',
      },
      borderRadius: {
        'tactile': '10px',
      }
    },
  },
  plugins: [],
}
