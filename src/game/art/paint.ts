/**
 * Painting, not printing.
 *
 * Where the ink helpers lay down lines and washes, these lay down light: a
 * gradient across a surface, a shadow with a soft edge, a glow that falls off
 * the way light does. They are the tools that keep a drawing from reading as
 * flat shapes.
 */

import { FillGradient, type Graphics } from 'pixi.js'
import { SHADOW } from './palette.js'

export interface GradientStop {
  /** Where the colour sits, 0 at the start of the gradient and 1 at its end. */
  at: number
  color: number
}

/**
 * Fill a rectangle with a vertical gradient, the way a sky or a wall is lit —
 * bright at one edge, falling away to the other.
 */
export function vGradient(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  stops: GradientStop[],
): Graphics {
  const fill = new FillGradient({
    type: 'linear',
    start: { x: 0, y },
    end: { x: 0, y: y + Math.max(1, height) },
    textureSpace: 'global',
  })
  for (const stop of stops) fill.addColorStop(stop.at, stop.color)
  return g.rect(x, y, width, height).fill(fill)
}

/**
 * A shadow with a soft edge.
 *
 * Five ellipses, each wider and fainter than the last, stand in for a
 * gaussian: near the object the shadow is solid, at the rim it is gone.
 */
export function softShadow(
  g: Graphics,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  alpha = 0.3,
  color = SHADOW,
): void {
  const layers = 5
  for (let i = layers; i >= 1; i--) {
    const spread = 1 + (layers - i) * 0.16
    g.ellipse(x, y, radiusX * spread, radiusY * spread).fill({
      color,
      alpha: (alpha / layers) * 0.92,
    })
  }
}

/**
 * A glow: light falling off from a point, the way a lamp or the sun carries.
 */
export function glow(
  g: Graphics,
  x: number,
  y: number,
  radius: number,
  color: number,
  alpha = 0.4,
): void {
  const layers = 10
  for (let i = layers; i >= 1; i--) {
    const t = i / layers
    g.circle(x, y, radius * t).fill({ color, alpha: (alpha / layers) * 1.1 })
  }
}

/**
 * The sun's path on the water.
 *
 * A run of short horizontal dashes down the column under the sun, widening
 * and sparser as they come toward the viewer, each one wobbling with the
 * swell. Drawn fresh each frame — it is the one piece of the water that
 * never holds still.
 */
export function sunGlint(
  g: Graphics,
  sunX: number,
  horizonY: number,
  waterHeight: number,
  width: number,
  color: number,
  strength: number,
  time: number,
): void {
  if (strength <= 0.02) return

  const dashes = 16
  for (let i = 0; i < dashes; i++) {
    const t = i / dashes
    const y = horizonY + waterHeight * Math.pow(t, 1.6)
    const jitter = Math.sin(time * (1.3 + t * 2.2) + i * 2.4)
    const x = sunX * width + jitter * width * 0.012 * (1 + t * 3)
    const length = width * (0.012 + t * 0.05) * (0.7 + jitter * 0.3)
    const alpha = strength * (1 - t) * (0.34 + Math.sin(time * 2.1 + i * 1.7) * 0.12)

    g.moveTo(x - length, y)
      .lineTo(x + length, y)
      .stroke({ width: 1.2 + t * 2.4, color, alpha: Math.max(0, alpha) })
  }
}
