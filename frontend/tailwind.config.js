/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--c-canvas) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        'ink-secondary': 'rgb(var(--c-ink-secondary) / <alpha-value>)',
        'ink-muted': 'rgb(var(--c-ink-muted) / <alpha-value>)',
        brand: 'rgb(var(--c-brand) / <alpha-value>)',
        'brand-deep': 'rgb(var(--c-brand-deep) / <alpha-value>)',
        'brand-light': 'rgb(var(--c-brand-light) / <alpha-value>)',
        'brand-soft': 'rgb(var(--c-brand-soft) / <alpha-value>)',
        champagne: 'rgb(var(--c-champagne) / <alpha-value>)',
        'champagne-soft': 'rgb(var(--c-champagne-soft) / <alpha-value>)',
        pine: 'rgb(var(--c-pine) / <alpha-value>)',
        'status-locked-text': 'rgb(var(--c-status-locked-text) / <alpha-value>)',
        'status-locked-bg': 'rgb(var(--c-status-locked-bg) / <alpha-value>)',
        'status-reserved-text': 'rgb(var(--c-status-reserved-text) / <alpha-value>)',
        'status-reserved-bg': 'rgb(var(--c-status-reserved-bg) / <alpha-value>)',
        'status-danger-text': 'rgb(var(--c-status-danger-text) / <alpha-value>)',
        'status-danger-bg': 'rgb(var(--c-status-danger-bg) / <alpha-value>)',
        'status-rest-text': 'rgb(var(--c-status-rest-text) / <alpha-value>)',
        'status-rest-bg': 'rgb(var(--c-status-rest-bg) / <alpha-value>)',
      },
      fontFamily: {
        sans: [
          '"PingFang SC"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          '"Hiragino Sans GB"',
          '"Helvetica Neue"',
          'sans-serif',
        ],
      },
      borderRadius: {
        card: '22px',
        sheet: '28px',
      },
      boxShadow: {
        card: '0 6px 22px -8px rgba(180, 136, 148, 0.08), 0 2px 6px -1px rgba(180, 136, 148, 0.03)',
        rose: '0 6px 16px -4px rgb(var(--c-brand) / 0.28)',
        float: '0 -4px 20px rgba(160, 120, 132, 0.05)',
      },
      transitionTimingFunction: {
        ios: 'cubic-bezier(0.32, 0.72, 0, 1)',
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    },
  },
  plugins: [],
};
