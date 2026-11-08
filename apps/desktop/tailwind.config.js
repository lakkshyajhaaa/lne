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
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Instrument Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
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
          'accent-soft': 'var(--accent-soft)',
        },
        // Playful Intellectualism Palette
        brand: {
          butter: {
            DEFAULT: '#F5EBCB',
            soft: '#FAF5E3',
            deep: '#ECDDB0',
          },
          paper: {
            DEFAULT: '#F8F6EF',
            pure: '#FFFFFF',
            warm: '#F4F1E6',
          },
          coral: {
            DEFAULT: '#F07858',
            hover: '#DF6442',
            soft: '#FDEEEA',
            glow: '#F99F87',
          },
          lemon: {
            DEFAULT: '#E9D95A',
            soft: '#FAF5CF',
            deep: '#D6C33B',
          },
          sage: {
            DEFAULT: '#A8CE83',
            soft: '#EEF6E6',
            deep: '#8FB867',
          },
          powder: {
            DEFAULT: '#D9E2F2',
            soft: '#F0F4FA',
            deep: '#BDCDE6',
          },
          rose: {
            DEFAULT: '#E8B8B5',
            soft: '#FAF0EF',
            deep: '#D49995',
          },
          ink: {
            DEFAULT: '#171715',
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
