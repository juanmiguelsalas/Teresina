/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      /* ---------------------------------------------------------------- *
       * Tokens — Modern Maritime. Layered paper surfaces, deep nautical
       * navy primary, copper/ochre accent, seafoam secondary.           *
       * ---------------------------------------------------------------- */
      colors: {
        'on-surface': '#161614',
        background: '#f4f0e9',
        surface: '#ffffff',
        'surface-container-lowest': '#faf7f0',
        'surface-container-low': '#f5efea',
        'surface-container': '#efe4d6',
        'surface-container-high': '#e8dbcd',
        'surface-container-highest': '#ded2c0',
        outline: '#6a5e54',
        'outline-variant': '#c9bcad',
        primary: '#16425b',
        'primary-container': '#2e6e96',
        'on-primary': '#ffffff',
        'primary-fixed': '#dcebf7',
        'primary-fixed-dim': '#b9d3ea',
        'secondary-container': '#4a7c8a',
        'on-secondary-container': '#0a1f26',
        'secondary-fixed': '#dcebf7',
        'secondary-fixed-dim': '#b9d3ea',
        'on-secondary-fixed': '#0a1f26',
        tertiary: '#a6743a',
        'tertiary-container': '#bf965e',
        'on-tertiary': '#ffffff',
        'tertiary-fixed': '#f0e1cc',
        'on-tertiary-fixed': '#3d2c0f',
        ochre: '#c8902e',
        brick_red: '#9e3b26',
        error: '#9e3b26',
        'error-container': '#e8d2cb',
        'on-error': '#ffffff',
        'on-error-container': '#4d1b13',
        'on-surface-variant': '#443d34',
      },
      boxShadow: {
        card: '0 1px 3px rgb(22 22 20 / 0.06), 0 4px 14px rgb(22 22 20 / 0.08)',
        plate: '0 2px 4px rgb(22 22 20 / 0.05), 0 8px 24px rgb(22 22 20 / 0.10)',
        button: '0 1px 2px rgb(22 66 91 / 0.25), 0 3px 8px rgb(22 66 91 / 0.30)',
        hotspot: '0 2px 4px rgb(22 22 20 / 0.25), 0 4px 12px rgb(22 22 20 / 0.35)',
        overlay: '0 8px 20px rgb(22 22 20 / 0.18), 0 24px 48px rgb(22 22 20 / 0.30)',
      },
      borderRadius: {
        DEFAULT: '0.5rem',
        lg: '0.875rem',
        xl: '1.25rem',
        full: '9999px',
      },
      spacing: {
        'space-xs': 'var(--space-xs)',
        'space-sm': 'var(--space-sm)',
        'space-md': 'var(--space-md)',
        'space-lg': 'var(--space-lg)',
        'space-xl': 'var(--space-xl)',
        margin: '2rem',
      },
      maxWidth: {
        page: '1600px',
      },
      maxHeight: {
        modal: '90dvh',
      },
      aspectRatio: {
        plate: '600 / 300',
      },
      gridTemplateColumns: {
        'page-aside': 'minmax(0, 1fr) 22rem',
      },
      transitionDuration: {
        DEFAULT: '200ms',
        fast: '120ms',
        slow: '400ms',
      },
      transitionTimingFunction: {
        bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        easeOut: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
        easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", 'sans-serif'],
        grotesk: ["'Space Grotesk'", 'sans-serif'],
        serif: ["'EB Garamond'", 'serif'],
      },
    },
  },
  plugins: [],
}
