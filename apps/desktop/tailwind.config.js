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
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        swiss: {
          bg: '#090d16',
          surface: '#0f172a',
          surfaceHover: '#1e293b',
          border: '#1e293b',
          borderLight: '#334155',
          accent: '#2563eb',
          accentHover: '#1d4ed8',
          text: '#f8fafc',
          textMuted: '#94a3b8',
        }
      }
    },
  },
  plugins: [],
}
