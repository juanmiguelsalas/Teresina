/**
 * Drawing the way a print is made.
 *
 * The pictures in this game are not photographs and not flat vector shapes.
 * They are engravings: a line laid down with a burin, a tint washed over it,
 * and a second pass of hatching for the shadow. These helpers are the tools
 * for that, and every place in the game is drawn with them.
 *
 * The rule the whole art direction rests on: *nothing is a plain rectangle*.
 * A wall is a wash with an uneven edge and a course of brick lines; a roof is
 * a run of tiles; a window is a frame with a sill and a shutter. The details
 * are what make a drawing look drawn.
 */

import type { Graphics } from 'pixi.js'
import { INK, INK_MID, INK_SOFT } from './palette.js'

/** A tint laid over the paper. */
export function wash(g: Graphics, color: number, alpha = 0.5): Graphics {
  g.fill({ color, alpha })
  return g
}

/** A line in ink. */
export function ink(g: Graphics, width = 1.6, color = INK, alpha = 0.85): Graphics {
  g.stroke({ width, color, alpha })
  return g
}

/**
 * Parallel hatching inside a rectangle.
 *
 * This is how the shadows are made: not a grey box, but a set of lines at an
 * angle, the way a draughtsman shades a wall. The angle changes with the
 * light — a lit face is nearly unhatched, a shadowed one is dense.
 */
export function hatch(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  spacing = 5,
  angleDegrees = 45,
  color = INK,
  alpha = 0.35,
  lineWidth = 1,
): Graphics {
  const angle = (angleDegrees * Math.PI) / 180
  const dx = Math.cos(angle)
  const dy = Math.sin(angle)
  const nx = -dy
  const ny = dx

  // The diagonal of the box, which bounds how far the hatch has to run.
  const reach = Math.abs(width * dx) + Math.abs(height * dy)
  const cross = Math.abs(width * nx) + Math.abs(height * ny)
  const steps = Math.ceil(cross / spacing)

  for (let i = -steps; i <= steps; i++) {
    const offset = i * spacing
    const cx = x + width * 0.5 + nx * offset
    const cy = y + height * 0.5 + ny * offset

    const x1 = cx - dx * reach
    const y1 = cy - dy * reach
    const x2 = cx + dx * reach
    const y2 = cy + dy * reach

    // Clip the line to the box by walking it and keeping the inside part.
    const from = clipToBox(x1, y1, x2, y2, x, y, width, height)
    if (!from) continue
    g.moveTo(from.ax, from.ay).lineTo(from.bx, from.by)
  }

  g.stroke({ width: lineWidth, color, alpha })
  return g
}

/** The part of a line that lies inside a box, or null if there is none. */
function clipToBox(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): { ax: number; ay: number; bx: number; by: number } | null {
  let t0 = 0
  let t1 = 1
  const dx = x2 - x1
  const dy = y2 - y1

  const clip = (p: number, q: number): void => {
    if (p === 0) {
      if (q < 0) {
        t0 = 1
        t1 = 0
      }
      return
    }
    const r = q / p
    if (p < 0) {
      if (r > t1) {
        t0 = 1
        t1 = 0
      } else if (r > t0) t0 = r
    } else if (r < t1) {
      if (r < t0) {
        t0 = 1
        t1 = 0
      } else if (r < t1) t1 = r
    }
  }

  clip(-dx, x1 - bx)
  clip(dx, bx + bw - x1)
  clip(-dy, y1 - by)
  clip(dy, by + bh - y1)

  if (t0 >= t1) return null
  return {
    ax: x1 + t0 * dx,
    ay: y1 + t0 * dy,
    bx: x1 + t1 * dx,
    by: y1 + t1 * dy,
  }
}

/**
 * A line that thins as it goes, the way a reed pen runs out of ink.
 *
 * The hulls, the masts, the ropes and the rigging are all drawn with this.
 */
export function tapered(
  g: Graphics,
  from: { x: number; y: number },
  to: { x: number; y: number },
  width = 2.4,
  color = INK,
  alpha = 0.9,
): Graphics {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy) || 1
  const nx = -dy / length
  const ny = dx / length

  g.moveTo(from.x + nx * width * 0.5, from.y + ny * width * 0.5)
    .lineTo(to.x + nx * width * 0.16, to.y + ny * width * 0.16)
    .lineTo(to.x - nx * width * 0.16, to.y - ny * width * 0.16)
    .lineTo(from.x - nx * width * 0.5, from.y - ny * width * 0.5)
    .closePath()
    .fill({ color, alpha })
  return g
}

/**
 * A wobbled line, the way a hand draws a straight one.
 *
 * The randomness is the caller's, so the same picture is the same picture
 * every time it is drawn.
 */
export function wobble(
  g: Graphics,
  from: { x: number; y: number },
  to: { x: number; y: number },
  random: () => number,
  amount = 1.2,
  segments = 6,
): Graphics {
  g.moveTo(from.x, from.y)
  for (let i = 1; i <= segments; i++) {
    const t = i / segments
    const x = from.x + (to.x - from.x) * t
    const y = from.y + (to.y - from.y) * t
    const jitter = (random() - 0.5) * amount
    const nx = -(to.y - from.y)
    const ny = to.x - from.x
    const len = Math.hypot(nx, ny) || 1
    g.lineTo(x + (nx / len) * jitter, y + (ny / len) * jitter)
  }
  return g
}

/**
 * A closed shape with a hand-drawn edge.
 *
 * The edges of a wash in a print never quite meet. This draws the outline as
 * a wobbled line rather than a straight one, so the shapes feel drawn.
 */
export function wobbleOutline(
  g: Graphics,
  points: { x: number; y: number }[],
  random: () => number,
  amount = 1,
  close = true,
): Graphics {
  for (let i = 0; i < points.length - 1; i++) {
    wobble(g, points[i]!, points[i + 1]!, random, amount, 4)
  }
  if (close && points.length > 2) {
    wobble(g, points[points.length - 1]!, points[0]!, random, amount, 4)
  }
  return g
}

/** A soft shadow under an object, laid on the ground. */
export function groundShadow(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  alpha = 0.18,
): Graphics {
  g.ellipse(x, y, width * 0.5, height * 0.5).fill({ color: INK_MID, alpha })
  return g
}

/** The three weights of line the art uses. */
export const LINE = {
  heavy: 2.6,
  medium: 1.7,
  fine: 1,
  hair: 0.6,
} as const

/** The three weights of wash. */
export const TINT = {
  solid: 0.9,
  body: 0.62,
  light: 0.34,
  faint: 0.16,
} as const

export { INK, INK_MID, INK_SOFT }

/**
 * Mix two colours, channel by channel.
 *
 * The arithmetic in `lerp` works on whole numbers, which is right for a
 * coordinate and wrong for a colour: mixing 0x3b4a58 towards 0x2c3a44 with
 * plain arithmetic lands on a green nobody chose. This mixes the three
 * channels separately and keeps the colour where it was meant to go.
 */
export function mixColour(a: number, b: number, t: number): number {
  const k = Math.max(0, Math.min(1, t))
  const ar = (a >> 16) & 0xff
  const ag = (a >> 8) & 0xff
  const ab = a & 0xff
  const br = (b >> 16) & 0xff
  const bg = (b >> 8) & 0xff
  const bb = b & 0xff
  const r = Math.round(ar + (br - ar) * k)
  const g = Math.round(ag + (bg - ag) * k)
  const bl = Math.round(ab + (bb - ab) * k)
  return (r << 16) | (g << 8) | bl
}
