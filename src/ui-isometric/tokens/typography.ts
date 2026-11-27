export const typography = {
  fontFamily: {
    title: "'IM Fell English', serif",
    body: "'EB Garamond', serif",
    mono: "'Space Mono', monospace",
    hand: "'Reenie Beanie', cursive",
  },
  fontSize: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 24,
    xxl: 32,
    display: 48,
  },
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  lineHeight: {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

export type FontSizeKey = keyof typeof typography.fontSize;
