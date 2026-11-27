export const isoMetrics = {
  tileWidth: 64,
  tileHeight: 32,
  tileHalfWidth: 32,
  tileHalfHeight: 16,
  screenCenterX: 400,
  screenCenterY: 225,
  isoAngle: 26.565,
  buildingBaseHeight: 48,
  boatLength: 96,
  boatWidth: 40,
} as const;

export type IsoMetricKey = keyof typeof isoMetrics;
