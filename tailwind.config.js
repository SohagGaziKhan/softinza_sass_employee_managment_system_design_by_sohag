const v = (name) => `rgb(var(--${name}) / <alpha-value>)`
const scale = (p) => Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((n) => [n, v(`${p}-${n}`)]))

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: scale('brand'),
        page: v('page'),
        ink: { 900: '#0f172a', 800: '#1e293b', 700: '#334155', 500: '#64748b', 300: '#cbd5e1', 100: '#f1f5f9' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], display: ['var(--font-display)', 'Georgia', 'serif'] },
      boxShadow: { soft: 'var(--shadow-soft)' },
      borderRadius: { xl2: 'var(--radius-card)' },
    },
  },
  plugins: [],
}
