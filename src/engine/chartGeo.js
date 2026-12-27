// Proyección pura de coordenadas 3D del Adriático (x, z) a la Carta Náutica SVG.
export const CHART_BOX = Object.freeze({
  WIDTH: 340,
  HEIGHT: 248,
  PAD_X: 24,
  PAD_Y: 20
});

const WORLD_BOUNDS = Object.freeze({
  MIN_X: -480,
  MAX_X: 480,
  MIN_Z: -360,
  MAX_Z: 70
});

// Convierte (x, z) del mundo 3D a (cx, cy) en la carta SVG (mar arriba, puerto abajo).
export function projectToChart(x, z) {
  const usableW = CHART_BOX.WIDTH - CHART_BOX.PAD_X * 2;
  const usableH = CHART_BOX.HEIGHT - CHART_BOX.PAD_Y * 2;

  const nx = (x - WORLD_BOUNDS.MIN_X) / (WORLD_BOUNDS.MAX_X - WORLD_BOUNDS.MIN_X);
  const nz = (z - WORLD_BOUNDS.MIN_Z) / (WORLD_BOUNDS.MAX_Z - WORLD_BOUNDS.MIN_Z);

  const clampedX = Math.max(0, Math.min(1, nx));
  const clampedZ = Math.max(0, Math.min(1, nz));

  return {
    cx: Math.round((CHART_BOX.PAD_X + clampedX * usableW) * 10) / 10,
    cy: Math.round((CHART_BOX.PAD_Y + clampedZ * usableH) * 10) / 10
  };
}

// Inversa de projectToChart para anotaciones del jugador en la carta.
export function unprojectChart(cx, cy) {
  const usableW = CHART_BOX.WIDTH - CHART_BOX.PAD_X * 2;
  const usableH = CHART_BOX.HEIGHT - CHART_BOX.PAD_Y * 2;

  const nx = Math.max(0, Math.min(1, (cx - CHART_BOX.PAD_X) / usableW));
  const nz = Math.max(0, Math.min(1, (cy - CHART_BOX.PAD_Y) / usableH));

  return {
    x: Math.round(WORLD_BOUNDS.MIN_X + nx * (WORLD_BOUNDS.MAX_X - WORLD_BOUNDS.MIN_X)),
    z: Math.round(WORLD_BOUNDS.MIN_Z + nz * (WORLD_BOUNDS.MAX_Z - WORLD_BOUNDS.MIN_Z))
  };
}

// Clasifica la salud de un banco/caladero para colorear el anillo en la carta.
export const BANK_HEALTH = Object.freeze({
  GOOD: 'good',
  WARN: 'warn',
  LOW: 'low',
  CLOSED: 'closed'
});

export function getBankHealth(ratio, closed) {
  if (closed) { return BANK_HEALTH.CLOSED; }
  if (ratio >= 0.65) { return BANK_HEALTH.GOOD; }
  if (ratio >= 0.35) { return BANK_HEALTH.WARN; }
  return BANK_HEALTH.LOW;
}
