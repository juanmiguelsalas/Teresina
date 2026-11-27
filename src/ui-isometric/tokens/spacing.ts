export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  isoTile: 64,
  isoHalfTile: 32,
  uiPanel: 200,
  uiPanelWide: 320,
  meterHeight: 16,
  buttonHeight: 36,
  buttonPadding: 12,
} as const;

export type SpacingKey = keyof typeof spacing;
