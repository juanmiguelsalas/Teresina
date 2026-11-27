/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      /* ---------------------------------------------------------------- *
       * Tokens — Lagoon by Lamplight. The night lagoon of the ink-wash   *
       * art, lit by the squero's oil lamps: deep night-water surfaces,   *
       * lamp-gold brass accents, verdigris secondary, ember tertiary.   *
       * `ochre` and `brick_red` stay pinned to §10.2 palette.json.       *
       * ---------------------------------------------------------------- */
      colors: {
        'on-surface': '#e9f1ee',
        background: '#0c141d',
        surface: '#101b26',
        'surface-container-lowest': '#14202c',
        'surface-container-low': '#172431',
        'surface-container': '#1c2b3a',
        'surface-container-high': '#233445',
        'surface-container-highest': '#2b3f53',
        outline: '#8da3b2',
        'outline-variant': '#465d70',
        adriatic_blue: '#3E6E86',
        verdigris: '#4e7f74',
        primary: '#e3b56c',
        'primary-container': '#b98a44',
        'on-primary': '#211708',
        'primary-fixed': '#33291a',
        'primary-fixed-dim': '#4d3d24',
        'secondary-container': '#2f5a55',
        'on-secondary-container': '#d9ece4',
        'secondary-fixed': '#24383b',
        'secondary-fixed-dim': '#17302c',
        'on-secondary-fixed': '#cfe6dd',
        tertiary: '#e2975c',
        'tertiary-container': '#9e4f2c',
        'on-tertiary': '#ffffff',
        'tertiary-fixed': '#2c1f17',
        'on-tertiary-fixed': '#e8c9a4',
        ochre: '#c8902e',
        brick_red: '#9e3b26',
        error: '#c14b36',
        'error-container': '#3d1f18',
        'on-error': '#ffffff',
        'on-error-container': '#f0b2a2',
        'on-surface-variant': '#b5c4cc',
      },
      boxShadow: {
        card: '0 1px 2px rgb(0 0 0 / 0.4), 0 6px 18px rgb(0 0 0 / 0.35)',
        plate: '0 4px 10px rgb(0 0 0 / 0.45), 0 18px 44px rgb(0 0 0 / 0.5)',
        button: '0 1px 2px rgb(0 0 0 / 0.5), 0 4px 12px rgb(185 138 68 / 0.25)',
        hotspot: '0 2px 4px rgb(0 0 0 / 0.5), 0 4px 14px rgb(0 0 0 / 0.4)',
        overlay: '0 8px 24px rgb(0 0 0 / 0.5), 0 32px 72px rgb(0 0 0 / 0.6)',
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
