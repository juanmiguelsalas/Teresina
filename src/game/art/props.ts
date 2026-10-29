/**
 * The things Bellaria is made of.
 *
 * Every object in the game is drawn here: the houses with their shutters and
 * their chimneys, the crates, the lamps, the nets, the people. A scene
 * composes these; it never draws a shape of its own, so the whole town keeps
 * one hand.
 */

import type { Graphics } from 'pixi.js'
import {
  CANVAS,
  CANVAS_SHADE,
  CLOTH_BLUE,
  CLOTH_GREY,
  CLOTH_RED,
  INK,
  INK_SOFT,
  IRON,
  LAMP,
  MOSS,
  OCHRE,
  OCHRE_DEEP,
  PAPER,
  PAPER_DEEP,
  RUST,
  SKIN,
  STONE,
  STONE_DEEP,
  STONE_SHADE,
  TERRA,
  TERRA_DEEP,
  TIMBER,
  TIMBER_DEEP,
  TIMBER_LIGHT,
  VERDIGRIS,
  VERDIGRIS_DEEP,
} from './palette.js'
import { LINE, TINT, hatch, ink, tapered, wobble, wobbleOutline, wash } from './ink.js'

export interface PropOptions {
  random: () => number
  /** The scale of the drawing, 1 being the reference size. */
  scale?: number
}

/** A house wall: a wash, a course of stone, a plinth and a shadow. */
export function houseWall(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions,
): void {
  const { random } = options

  g.rect(x, y, width, height).fill({ color: PAPER, alpha: 0.96 })
  g.rect(x, y, width, height).stroke({ width: LINE.medium, color: INK, alpha: 0.8 })

  // The courses of stone, drawn unevenly.
  const course = Math.max(7, height / 7)
  for (let cy = y + course; cy < y + height - 1; cy += course) {
    const offset = random() * course
    for (let cx = x + offset; cx < x + width; cx += course * 1.6) {
      const w = Math.min(course * 1.4, x + width - cx)
      if (w <= 1) continue
      g.moveTo(cx, cy)
        .lineTo(cx + w, cy)
        .stroke({ width: LINE.hair, color: INK_SOFT, alpha: 0.4 })
    }
  }

  // The plinth, and the shadow the wall throws on itself.
  g.rect(x, y + height - course * 0.6, width, course * 0.6).fill({
    color: STONE_SHADE,
    alpha: TINT.light,
  })
  hatch(g, x, y, width * 0.24, height, 6, 60, INK, 0.12, LINE.hair)
}

/** A window with a frame, a sill and a shutter. */
export function window_(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions & { lit?: boolean; shutter?: boolean },
): void {
  const { random } = options

  // The dark of the room.
  g.rect(x, y, width, height).fill({
    color: options.lit ? LAMP : INK,
    alpha: options.lit ? 0.55 : 0.62,
  })

  // The glazing bars.
  g.moveTo(x + width / 2, y)
    .lineTo(x + width / 2, y + height)
    .stroke({ width: LINE.fine, color: INK, alpha: 0.7 })
  g.moveTo(x, y + height * 0.42)
    .lineTo(x + width, y + height * 0.42)
    .stroke({ width: LINE.fine, color: INK, alpha: 0.7 })

  // The frame and the sill.
  g.rect(x, y, width, height).stroke({ width: LINE.medium, color: INK, alpha: 0.85 })
  g.rect(x - width * 0.1, y + height, width * 1.2, height * 0.12).fill({
    color: STONE,
    alpha: 0.9,
  })
  g.rect(x - width * 0.1, y + height, width * 1.2, height * 0.12).stroke({
    width: LINE.fine,
    color: INK,
    alpha: 0.7,
  })

  if (options.shutter !== false && random() < 0.55) {
    const shutterWidth = width * (0.34 + random() * 0.2)
    g.rect(x - shutterWidth * 0.3, y - 1, shutterWidth, height).fill({
      color: VERDIGRIS_DEEP,
      alpha: 0.88,
    })
    g.rect(x - shutterWidth * 0.3, y - 1, shutterWidth, height).stroke({
      width: LINE.fine,
      color: INK,
      alpha: 0.75,
    })
    for (let i = 1; i < 4; i++) {
      const sy = y + (height / 4) * i
      g.moveTo(x - shutterWidth * 0.3, sy)
        .lineTo(x - shutterWidth * 0.3 + shutterWidth, sy)
        .stroke({ width: LINE.hair, color: INK, alpha: 0.3 })
    }
  }
}

/** A roof of tiles. */
export function tiledRoof(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions & { colour?: number },
): void {
  const { random } = options
  const colour = options.colour ?? TERRA

  g.moveTo(x, y + height)
    .lineTo(x + width * 0.5, y)
    .lineTo(x + width, y + height)
    .closePath()
    .fill({ color: colour, alpha: 0.92 })

  // The courses of tiles.
  const rows = Math.max(3, Math.round(height / 6))
  for (let i = 1; i <= rows; i++) {
    const t = i / rows
    const yTop = y + height * (1 - t)
    const half = (width / 2) * t
    g.moveTo(x + width * 0.5 - half, yTop)
      .lineTo(x + width * 0.5 + half, yTop)
      .stroke({ width: LINE.hair, color: INK, alpha: 0.45 })
  }

  g.moveTo(x, y + height)
    .lineTo(x + width * 0.5, y)
    .lineTo(x + width, y + height)
    .stroke({ width: LINE.medium, color: INK, alpha: 0.85 })

  // The shadow under the eaves.
  hatch(g, x, y + height * 0.72, width, height * 0.28, 4, 70, INK, 0.16, LINE.hair)
  void random
}

/** A chimney with a little of its crown broken away. */
export function chimney(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions,
): void {
  const { random } = options

  g.rect(x, y, width, height).fill({ color: TERRA_DEEP, alpha: 0.9 })
  g.rect(x, y, width, height).stroke({ width: LINE.fine, color: INK, alpha: 0.8 })
  g.rect(x - width * 0.16, y - height * 0.12, width * 1.32, height * 0.14).fill({
    color: STONE,
    alpha: 0.95,
  })
  g.rect(x - width * 0.16, y - height * 0.12, width * 1.32, height * 0.14).stroke({
    width: LINE.fine,
    color: INK,
    alpha: 0.75,
  })

  // The smoke stain up one side.
  hatch(g, x + width * 0.55, y + height * 0.1, width * 0.45, height * 0.9, 4, 80, INK, 0.12, LINE.hair)
  void random
}

/** A crate, the kind a catch comes in. */
export function crate(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions & { colour?: number },
): void {
  const colour = options.colour ?? TIMBER

  g.rect(x, y, width, height).fill({ color: colour, alpha: 0.94 })
  g.rect(x, y, width, height).stroke({ width: LINE.fine, color: INK, alpha: 0.85 })

  const slats = Math.max(2, Math.round(height / 7))
  for (let i = 1; i < slats; i++) {
    const sy = y + (height / slats) * i
    g.moveTo(x + 1, sy)
      .lineTo(x + width - 1, sy)
      .stroke({ width: LINE.hair, color: TIMBER_DEEP, alpha: 0.6 })
  }

  // The corner posts.
  g.moveTo(x + 1, y)
    .lineTo(x + 1, y + height)
    .stroke({ width: LINE.fine, color: TIMBER_DEEP, alpha: 0.7 })
  g.moveTo(x + width - 1, y)
    .lineTo(x + width - 1, y + height)
    .stroke({ width: LINE.fine, color: TIMBER_DEEP, alpha: 0.7 })
}

/** A barrel, staved and hooped. */
export function barrel(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions,
): void {
  const { random } = options

  g.moveTo(x + width * 0.12, y)
    .lineTo(x + width * 0.88, y)
    .lineTo(x + width, y + height * 0.5)
    .lineTo(x + width * 0.88, y + height)
    .lineTo(x + width * 0.12, y + height)
    .lineTo(x, y + height * 0.5)
    .closePath()
    .fill({ color: TIMBER_LIGHT, alpha: 0.94 })
    .stroke({ width: LINE.fine, color: INK, alpha: 0.82 })

  for (let i = 1; i < 5; i++) {
    const t = i / 5
    const bulge = Math.sin(t * Math.PI) * width * 0.12
    g.moveTo(x + bulge * 0.4, y + height * t)
      .lineTo(x + width - bulge * 0.4, y + height * t)
      .stroke({ width: LINE.hair, color: TIMBER_DEEP, alpha: 0.55 })
  }

  g.moveTo(x + width * 0.1, y + height * 0.22)
    .lineTo(x + width * 0.9, y + height * 0.22)
    .stroke({ width: LINE.medium, color: IRON, alpha: 0.6 })
  g.moveTo(x + width * 0.1, y + height * 0.76)
    .lineTo(x + width * 0.9, y + height * 0.76)
    .stroke({ width: LINE.medium, color: IRON, alpha: 0.6 })
  void random
}

/** A net, hung or heaped. */
export function net(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions & { colour?: number; mesh?: number },
): void {
  const { random } = options
  const colour = options.colour ?? MOSS
  const mesh = options.mesh ?? Math.max(5, width / 9)

  // The mesh: two sets of lines crossing.
  for (let mx = x; mx <= x + width; mx += mesh) {
    g.moveTo(mx, y)
      .lineTo(mx + (random() - 0.5) * 2, y + height)
      .stroke({ width: LINE.hair, color: colour, alpha: 0.6 })
  }
  for (let my = y; my <= y + height; my += mesh) {
    g.moveTo(x, my)
      .lineTo(x + width, my + (random() - 0.5) * 2)
      .stroke({ width: LINE.hair, color: colour, alpha: 0.55 })
  }

  // The headline, thicker than the mesh.
  g.moveTo(x, y)
    .lineTo(x + width, y)
    .stroke({ width: LINE.medium, color: INK, alpha: 0.7 })
}

/** A coil of rope. */
export function ropeCoil(
  g: Graphics,
  x: number,
  y: number,
  radius: number,
  options: PropOptions,
): void {
  const { random } = options
  for (let i = 0; i < 4; i++) {
    const r = radius * (1 - i * 0.16)
    g.ellipse(x, y, r, r * 0.34).stroke({
      width: LINE.medium - i * 0.2,
      color: TIMBER_LIGHT,
      alpha: 0.9,
    })
  }
  void random
}

/** A bollard on the quay. */
export function bollard(g: Graphics, x: number, y: number, height: number, options: PropOptions): void {
  const { random } = options
  const width = height * 0.4

  g.moveTo(x - width / 2, y)
    .lineTo(x - width * 0.36, y - height * 0.82)
    .lineTo(x + width * 0.36, y - height * 0.82)
    .lineTo(x + width / 2, y)
    .closePath()
    .fill({ color: IRON, alpha: 0.92 })
    .stroke({ width: LINE.fine, color: INK, alpha: 0.85 })

  g.ellipse(x, y - height * 0.82, width * 0.36, height * 0.08).fill({
    color: IRON,
    alpha: 1,
  })
  void random
}

/** A lamp on a post — the light of the canal after dark. */
export function lampPost(
  g: Graphics,
  x: number,
  y: number,
  height: number,
  options: PropOptions & { lit?: boolean },
): void {
  const { random } = options
  const lit = options.lit ?? false

  tapered(g, { x, y }, { x, y: y - height }, 3, INK, 0.85)
  g.moveTo(x - 5, y - height)
    .lineTo(x + 5, y - height)
    .lineTo(x + 3.6, y - height - 12)
    .lineTo(x - 3.6, y - height - 12)
    .closePath()
    .fill({ color: lit ? LAMP : PAPER_DEEP, alpha: lit ? 0.95 : 0.9 })
    .stroke({ width: LINE.fine, color: INK, alpha: 0.85 })

  if (lit) {
    g.circle(x, y - height - 6, 16).fill({ color: LAMP, alpha: 0.14 })
    g.circle(x, y - height - 6, 9).fill({ color: LAMP, alpha: 0.2 })
  }
  void random
}

/** A person. The simplest and the hardest thing to draw. */
export function figure(
  g: Graphics,
  x: number,
  y: number,
  height: number,
  options: PropOptions & {
    cloth?: number
    hat?: boolean
    carrying?: 'basket' | 'basket-on-head' | 'net' | 'none'
    facing?: 1 | -1
  },
): void {
  const { random } = options
  const cloth = options.cloth ?? CLOTH_BLUE
  const facing = options.facing ?? 1
  const headRadius = height * 0.1

  const headY = y - height + headRadius
  const shoulderY = y - height * 0.78

  // The body: a coat that widens at the hem.
  g.moveTo(x - height * 0.07 * facing, shoulderY)
    .lineTo(x + height * 0.07 * facing, shoulderY)
    .lineTo(x + height * 0.1 * facing, y - height * 0.06)
    .lineTo(x - height * 0.1 * facing, y - height * 0.06)
    .closePath()
    .fill({ color: cloth, alpha: 0.94 })
    .stroke({ width: LINE.fine, color: INK, alpha: 0.75 })

  // The legs.
  g.moveTo(x - height * 0.04 * facing, y - height * 0.08)
    .lineTo(x - height * 0.05 * facing, y)
    .stroke({ width: LINE.medium, color: INK, alpha: 0.8 })
  g.moveTo(x + height * 0.04 * facing, y - height * 0.08)
    .lineTo(x + height * 0.05 * facing, y)
    .stroke({ width: LINE.medium, color: INK, alpha: 0.8 })

  // The arm.
  g.moveTo(x + height * 0.06 * facing, shoulderY + height * 0.04)
    .lineTo(x + height * 0.12 * facing, y - height * 0.4)
    .stroke({ width: LINE.medium, color: INK, alpha: 0.78 })

  // The head.
  g.circle(x, headY, headRadius).fill({ color: SKIN, alpha: 0.95 })
  g.circle(x, headY, headRadius).stroke({ width: LINE.fine, color: INK, alpha: 0.8 })

  if (options.hat) {
    g.moveTo(x - headRadius * 1.6, headY - headRadius * 0.4)
      .lineTo(x + headRadius * 1.6, headY - headRadius * 0.4)
      .lineTo(x + headRadius * 0.9, headY - headRadius * 1.2)
      .lineTo(x - headRadius * 0.9, headY - headRadius * 1.2)
      .closePath()
      .fill({ color: OCHRE_DEEP, alpha: 0.92 })
      .stroke({ width: LINE.fine, color: INK, alpha: 0.8 })
  }

  if (options.carrying === 'basket' || options.carrying === 'basket-on-head') {
    const bx = options.carrying === 'basket-on-head' ? x : x + height * 0.12 * facing
    const by = options.carrying === 'basket-on-head' ? headY - headRadius * 1.6 : y - height * 0.44
    g.moveTo(bx - height * 0.07, by)
      .lineTo(bx + height * 0.07, by)
      .lineTo(bx + height * 0.055, by + height * 0.08)
      .lineTo(bx - height * 0.055, by + height * 0.08)
      .closePath()
      .fill({ color: TIMBER_LIGHT, alpha: 0.95 })
      .stroke({ width: LINE.fine, color: INK, alpha: 0.8 })
  }

  if (options.carrying === 'net') {
    net(g, x + height * 0.1 * facing, y - height * 0.52, height * 0.16, height * 0.22, {
      random,
    })
  }
}

/** A fish, for the market board and the catch. */
export function fish(
  g: Graphics,
  x: number,
  y: number,
  length: number,
  options: PropOptions & { colour?: number },
): void {
  const { random } = options
  const colour = options.colour ?? CLOTH_GREY
  const height = length * 0.34

  g.moveTo(x - length * 0.5, y)
    .quadraticCurveTo(x, y - height, x + length * 0.34, y)
    .quadraticCurveTo(x, y + height, x - length * 0.5, y)
    .closePath()
    .fill({ color: colour, alpha: 0.92 })
    .stroke({ width: LINE.fine, color: INK, alpha: 0.75 })

  g.moveTo(x + length * 0.34, y)
    .lineTo(x + length * 0.5, y - height * 0.5)
    .lineTo(x + length * 0.5, y + height * 0.5)
    .closePath()
    .fill({ color: colour, alpha: 0.86 })
    .stroke({ width: LINE.fine, color: INK, alpha: 0.7 })

  g.circle(x - length * 0.34, y - height * 0.18, Math.max(0.8, length * 0.03)).fill({
    color: INK,
    alpha: 0.9,
  })
  void random
}

/** A cloud, drawn as a run of bumps. */
export function cloud(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions & { colour?: number },
): void {
  const { random } = options
  const colour = options.colour ?? PAPER

  const bumps = Math.max(3, Math.round(width / 26))
  for (let i = 0; i < bumps; i++) {
    const t = (i + 0.5) / bumps
    const cx = x + width * t
    const r = height * (0.5 + random() * 0.5)
    const cy = y + height * (0.5 - Math.sin(t * Math.PI) * 0.28)
    g.ellipse(cx, cy, r * 1.5, r).fill({ color: colour, alpha: 0.22 })
    g.ellipse(cx - r * 0.3, cy - r * 0.2, r * 1.1, r * 0.7).fill({
      color: colour,
      alpha: 0.16,
    })
  }
}

/** A tree, the kind that grows in a square in a fishing town. */
export function tree(
  g: Graphics,
  x: number,
  y: number,
  height: number,
  options: PropOptions,
): void {
  const { random } = options

  tapered(g, { x, y }, { x: x + height * 0.04, y: y - height * 0.42 }, height * 0.07, TIMBER_DEEP, 0.9)

  const crownY = y - height * 0.6
  for (let i = 0; i < 7; i++) {
    const a = random() * Math.PI * 2
    const r = height * (0.12 + random() * 0.12)
    g.ellipse(
      x + Math.cos(a) * height * 0.16,
      crownY + Math.sin(a) * height * 0.12,
      r * 1.5,
      r,
    ).fill({ color: MOSS, alpha: 0.5 })
  }
  hatch(g, x - height * 0.3, crownY - height * 0.16, height * 0.6, height * 0.34, 5, 70, INK, 0.14, LINE.hair)
}

/** A mooring post with a rope looped on it. */
export function mooringPost(
  g: Graphics,
  x: number,
  y: number,
  height: number,
  options: PropOptions,
): void {
  const { random } = options

  g.rect(x - height * 0.09, y - height, height * 0.18, height).fill({
    color: TIMBER_DEEP,
    alpha: 0.94,
  })
  g.rect(x - height * 0.09, y - height, height * 0.18, height).stroke({
    width: LINE.fine,
    color: INK,
    alpha: 0.8,
  })
  g.ellipse(x, y - height, height * 0.09, height * 0.035).fill({ color: TIMBER, alpha: 0.9 })

  g.moveTo(x, y - height * 0.86)
    .quadraticCurveTo(x + height * 0.24, y - height * 0.72, x + height * 0.06, y - height * 0.56)
    .stroke({ width: LINE.medium, color: TIMBER_LIGHT, alpha: 0.9 })
  void random
}

/** A plank laid across, a gangway or a slipway timber. */
export function plank(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions & { colour?: number },
): void {
  const { random } = options
  g.rect(x, y, width, height).fill({ color: options.colour ?? TIMBER, alpha: 0.95 })
  g.rect(x, y, width, height).stroke({ width: LINE.fine, color: INK, alpha: 0.8 })
  g.moveTo(x, y + height * 0.5)
    .lineTo(x + width, y + height * 0.5)
    .stroke({ width: LINE.hair, color: TIMBER_DEEP, alpha: 0.5 })
  void random
}

/** A bench of the kind that stands in a square. */
export function bench(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  options: PropOptions,
): void {
  const { random } = options
  const seatH = width * 0.08

  g.rect(x, y - seatH, width, seatH).fill({ color: TIMBER_LIGHT, alpha: 0.95 })
  g.rect(x, y - seatH, width, seatH).stroke({ width: LINE.fine, color: INK, alpha: 0.8 })
  g.moveTo(x + width * 0.08, y)
    .lineTo(x + width * 0.08, y + width * 0.12)
    .stroke({ width: LINE.medium, color: INK, alpha: 0.85 })
  g.moveTo(x + width * 0.92, y)
    .lineTo(x + width * 0.92, y + width * 0.12)
    .stroke({ width: LINE.medium, color: INK, alpha: 0.85 })
  g.rect(x, y - seatH * 2.4, width, seatH * 0.8).fill({ color: TIMBER, alpha: 0.92 })
  g.rect(x, y - seatH * 2.4, width, seatH * 0.8).stroke({ width: LINE.fine, color: INK, alpha: 0.75 })
  void random
}

/** An awning over a market stall. */
export function awning(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions & { colour?: number; stripes?: number },
): void {
  const { random } = options
  const colour = options.colour ?? CLOTH_RED
  const stripes = options.stripes ?? 6

  g.moveTo(x, y)
    .lineTo(x + width, y)
    .lineTo(x + width, y + height)
    .lineTo(x, y + height)
    .closePath()
    .fill({ color: colour, alpha: 0.9 })

  for (let i = 0; i < stripes; i++) {
    if (i % 2 !== 0) continue
    const sw = width / stripes
    g.rect(x + sw * i, y, sw, height).fill({ color: PAPER_DEEP, alpha: 0.85 })
  }

  // The scalloped edge.
  for (let i = 0; i < stripes; i++) {
    const sw = width / stripes
    g.ellipse(x + sw * (i + 0.5), y + height, sw * 0.5, height * 0.22).fill({
      color: i % 2 === 0 ? colour : PAPER_DEEP,
      alpha: 0.9,
    })
  }

  g.moveTo(x, y)
    .lineTo(x + width, y)
    .stroke({ width: LINE.medium, color: INK, alpha: 0.85 })
  void random
}

/** A wooden hull shape, used for the boats drawn small in the distance. */
export function hullShape(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  options: PropOptions & { colour?: number },
): void {
  const colour = options.colour ?? TIMBER
  g.moveTo(x - width * 0.5, y)
    .quadraticCurveTo(x, y + width * 0.13, x + width * 0.5, y - width * 0.03)
    .lineTo(x + width * 0.46, y - width * 0.09)
    .quadraticCurveTo(x, y + width * 0.02, x - width * 0.5, y - width * 0.08)
    .closePath()
    .fill({ color: colour, alpha: 0.94 })
    .stroke({ width: LINE.fine, color: INK, alpha: 0.8 })
}

/** A church tower with a pointed cap. */
export function bellTower(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions,
): void {
  const { random } = options

  g.rect(x, y, width, height).fill({ color: PAPER_DEEP, alpha: 0.96 })
  g.rect(x, y, width, height).stroke({ width: LINE.medium, color: INK, alpha: 0.85 })
  hatch(g, x, y, width * 0.3, height, 7, 65, INK, 0.14, LINE.hair)

  // The belfry openings.
  const openingY = y + height * 0.16
  const openingH = height * 0.2
  g.rect(x + width * 0.22, openingY, width * 0.56, openingH).fill({
    color: INK,
    alpha: 0.62,
  })
  g.rect(x + width * 0.22, openingY, width * 0.56, openingH).stroke({
    width: LINE.fine,
    color: INK,
    alpha: 0.8,
  })

  // The cap.
  g.moveTo(x - width * 0.08, y)
    .lineTo(x + width * 0.5, y - height * 0.2)
    .lineTo(x + width * 1.08, y)
    .closePath()
    .fill({ color: VERDIGRIS, alpha: 0.92 })
    .stroke({ width: LINE.medium, color: INK, alpha: 0.85 })

  // The clock face.
  g.circle(x + width * 0.5, y + height * 0.52, width * 0.2).fill({
    color: PAPER,
    alpha: 0.95,
  })
  g.circle(x + width * 0.5, y + height * 0.52, width * 0.2).stroke({
    width: LINE.fine,
    color: INK,
    alpha: 0.85,
  })
  g.moveTo(x + width * 0.5, y + height * 0.52)
    .lineTo(x + width * 0.5, y + height * 0.52 - width * 0.14)
    .stroke({ width: LINE.fine, color: INK, alpha: 0.8 })
  void random
}

/** A hand-drawn outline for an arbitrary polygon, for the silhouette work. */
export function outline(
  g: Graphics,
  points: { x: number; y: number }[],
  random: () => number,
  width = LINE.medium,
  color = INK,
  alpha = 0.85,
): Graphics {
  wobbleOutline(g, points, random, 0.9)
  g.stroke({ width, color, alpha })
  return g
}

export { wash, ink, hatch, tapered, wobble, wobbleOutline }
export { CANVAS, CANVAS_SHADE, OCHRE, RUST, STONE, STONE_DEEP, VERDIGRIS_DEEP }
