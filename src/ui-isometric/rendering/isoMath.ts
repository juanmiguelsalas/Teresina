/**
 * Isometric projection math. Converts between grid coordinates (x, y, z)
 * and screen coordinates (sx, sy) using a 2:1 diamond projection.
 */
export const ISO_ANGLE = Math.atan(1 / 2); // 26.565 degrees

export interface IsoPoint {
  x: number;
  y: number;
  z?: number;
}

export interface ScreenPoint {
  sx: number;
  sy: number;
}

export interface TileCoord {
  gx: number;
  gy: number;
}

/**
 * Converts grid (tile) coordinates to screen coordinates.
 * z is height above the ground plane (in pixels).
 */
export function gridToScreen(gx: number, gy: number, z = 0): ScreenPoint {
  const sx = (gx - gy) * 32;
  const sy = (gx + gy) * 16 - z;
  return { sx, sy };
}

/**
 * Converts screen coordinates back to grid coordinates.
 */
export function screenToGrid(sx: number, sy: number, z = 0): TileCoord {
  const gx = (sx / 32 + sy / 16 + z / 16) / 2;
  const gy = (sy / 16 - sx / 32 - z / 16) / 2;
  return { gx: Math.round(gx), gy: Math.round(gy) };
}

/**
 * Returns the four screen corners of an isometric diamond tile at grid (gx, gy).
 * z is height offset (positive = up on screen).
 */
export function tileCorners(gx: number, gy: number, z = 0, tileW = 64, tileH = 32): ScreenPoint[] {
  const cx = (gx - gy) * (tileW / 2);
  const cy = (gx + gy) * (tileH / 2) - z;
  return [
    { sx: cx, sy: cy - tileH / 2 }, // top
    { sx: cx + tileW / 2, sy: cy }, // right
    { sx: cx, sy: cy + tileH / 2 }, // bottom
    { sx: cx - tileW / 2, sy: cy }, // left
  ];
}

/**
 * Returns the center screen point of an isometric tile.
 */
export function tileCenter(gx: number, gy: number, z = 0): ScreenPoint {
  return gridToScreen(gx, gy, z);
}

/**
 * Lerp between two numbers.
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Clamp a value between min and max.
 */
export function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

/**
 * Screen shake offset generator. Returns a point offset for camera shake.
 */
export function screenShake(intensity: number, seed: number): ScreenPoint {
  const sx = (Math.sin(seed * 13.7) * intensity) | 0;
  const sy = (Math.cos(seed * 7.3) * intensity) | 0;
  return { sx, sy };
}
