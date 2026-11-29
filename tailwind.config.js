/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#141414',
        muted: '#5c5850',
        paper: '#f4f1ea',
        line: '#e6e1d6',
        brand: 'var(--brand)',
        'brand-ink': 'var(--brand-ink)',
        accent: 'var(--accent)',
        'accent-ink': 'var(--accent-ink)',
      },
      fontFamily: {
        display: ['Sora', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { card: '24px', ctl: '13px' },
      boxShadow: {
        card: '0 1px 2px rgba(20,20,20,.04), 0 6px 20px -8px rgba(20,20,20,.10)',
        lift: '0 2px 4px rgba(20,20,20,.06), 0 14px 30px -10px rgba(20,20,20,.18)',
      },
    },
  },
  plugins: [],
};
