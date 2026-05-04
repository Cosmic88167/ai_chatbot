/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'bg-primary': '#0D0D0F',
        'bg-secondary': '#161618',
        'bg-tertiary': '#1E1E22',
        'bg-elevated': '#252529',
        'accent-primary': '#6366F1',
        'accent-secondary': '#8B5CF6',
        'text-primary': '#F4F4F5',
        'text-secondary': '#A1A1AA',
        'text-muted': '#71717A',
        'border': '#27272A',
        'border-hover': '#3F3F46',
        'success': '#22C55E',
        'error': '#EF4444',
        'warning': '#F59E0B',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
}
