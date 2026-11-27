export type EraId = 'prologue' | 'e1' | 'e2' | 'e3' | 'e4' | 'epilogue';

export interface ColorToken {
  name: string;
  hex: string;
  use: string[];
  minEra?: EraId;
}

export interface SpacingToken {
  name: string;
  value: number;
  use: string[];
}

export interface TypographyToken {
  family: string;
  size: number;
  weight: number;
  lineHeight: number;
  use: string[];
}

export interface EraPalette {
  id: EraId;
  label: string;
  startYear: number;
  ambient: string;
  ambientMid: string;
  water: string;
  land: string;
  hull: string;
  accent: string;
  warning: string;
  mood: string;
}

export interface IsoMetrics {
  tileWidth: number;
  tileHeight: number;
  tileHalfWidth: number;
  tileHalfHeight: number;
  screenCenterX: number;
  screenCenterY: number;
  isoAngle: number;
}
