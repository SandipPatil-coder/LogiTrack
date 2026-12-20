/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      colors: {
        canvas: 'rgb(var(--bg-canvas) / <alpha-value>)',
        surface: 'rgb(var(--bg-surface) / <alpha-value>)',
        'surface-subtle': 'rgb(var(--bg-surface-subtle) / <alpha-value>)',
        'surface-elevated': 'rgb(var(--bg-surface-elevated) / <alpha-value>)',
        header: 'rgb(var(--bg-header) / <alpha-value>)',
        input: 'rgb(var(--bg-input) / <alpha-value>)',
        sidebar: {
          DEFAULT: 'rgb(var(--bg-sidebar) / <alpha-value>)',
          hover: 'rgb(var(--bg-sidebar-hover) / <alpha-value>)',
          active: 'rgb(var(--bg-sidebar-active) / <alpha-value>)',
          border: 'rgb(var(--border-sidebar) / <alpha-value>)',
          text: 'rgb(var(--text-sidebar) / <alpha-value>)',
          'text-active': 'rgb(var(--text-sidebar-active) / <alpha-value>)',
          muted: 'rgb(var(--text-sidebar-muted) / <alpha-value>)',
          badge: 'rgb(var(--bg-sidebar-badge) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--text-primary) / <alpha-value>)',
          secondary: 'rgb(var(--text-secondary) / <alpha-value>)',
          tertiary: 'rgb(var(--text-tertiary) / <alpha-value>)',
        },
        line: {
          DEFAULT: 'rgb(var(--border-default) / <alpha-value>)',
          strong: 'rgb(var(--border-strong) / <alpha-value>)',
          subtle: 'rgb(var(--border-subtle) / <alpha-value>)',
        },
        accent: {
          rail: 'rgb(var(--accent-rail) / <alpha-value>)',
        },
        status: {
          success: 'rgb(var(--status-success) / <alpha-value>)',
          'success-bg': 'rgb(var(--status-success-bg) / <alpha-value>)',
          'success-border': 'rgb(var(--status-success-border) / <alpha-value>)',
          warning: 'rgb(var(--status-warning) / <alpha-value>)',
          'warning-bg': 'rgb(var(--status-warning-bg) / <alpha-value>)',
          'warning-border': 'rgb(var(--status-warning-border) / <alpha-value>)',
          danger: 'rgb(var(--status-danger) / <alpha-value>)',
          'danger-bg': 'rgb(var(--status-danger-bg) / <alpha-value>)',
          'danger-border': 'rgb(var(--status-danger-border) / <alpha-value>)',
          info: 'rgb(var(--status-info) / <alpha-value>)',
          'info-bg': 'rgb(var(--status-info-bg) / <alpha-value>)',
          'info-border': 'rgb(var(--status-info-border) / <alpha-value>)',
          neutral: 'rgb(var(--status-neutral) / <alpha-value>)',
          'neutral-bg': 'rgb(var(--status-neutral-bg) / <alpha-value>)',
          'neutral-border': 'rgb(var(--status-neutral-border) / <alpha-value>)',
        },
        brand: {
          DEFAULT: 'rgb(var(--brand-primary) / <alpha-value>)',
          hover: 'rgb(var(--brand-primary-hover) / <alpha-value>)',
          foreground: 'rgb(var(--brand-foreground) / <alpha-value>)',
        },
      },
      borderRadius: {
        sm: '4px',
        md: '6px',
        lg: '8px',
        xl: '10px',
      },
      boxShadow: {
        panel: '0 1px 2px 0 rgba(15, 23, 30, 0.04)',
        popover: '0 10px 28px -6px rgba(10, 14, 20, 0.16), 0 2px 6px -1px rgba(10, 14, 20, 0.08)',
        drawer: '-8px 0 32px -4px rgba(10, 14, 20, 0.18)',
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
    },
  },
  plugins: [],
}
