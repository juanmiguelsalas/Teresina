/**
 * The things Bellaria is made of.
 *
 * Every object in the game is drawn here: the houses with their shutters and
 * their chimneys, the crates, the lamps, the nets, the people. A scene
 * composes these; it never draws a shape of its own, so the whole town keeps
 * one hand.
 *
 * The hand is a painted one: each surface is lit — a gradient falling across
 * it, a shadow with a soft edge — rather than washed flat. The light the
 * props are painted in comes with the options; without one they are painted
 * in the light of a clear noon.
 */

import type { Graphics } from 'pixi.js'
import {
  CANVAS,
  CANVAS_SHADE,
  CLOTH_BLUE,
  CLOTH_GREY,
  CLOTH_RED,
  CLOUD_BODY,
  CLOUD_LIT,
  CLOUD_SHADE,
  INK,
  INK_SOFT,
  IRON,
  LAMP,
  MOSS,
  OCHRE,
  OCHRE_DEEP,
  PAPER,
  PAPER_DEEP,
  PAPER_SHADE,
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
import { glow, softShadow, vGradient } from './paint.js'
import { lightFor, shaded, lit, type Light } from './light.js'

export interface PropOptions {
  random: () => number
  /** The scale of the drawing, 1 being the reference size. */
  scale?: number
  /** The light to paint in. A clear noon when the caller does not say. */
  light?: Light
}

/** The noon light a prop falls back to when the scene does not pass one. */
const NOON = lightFor(0.5)

/** The light a drawing is painted in, with the fallback applied. */
function lightOf(options: PropOptions): Light {
  return options.light ?? NOON
}

/** A house wall: a lit face, a course of stone, a plinth and a soft shadow. */
export function houseWall(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions,
): void {
  const { random } = options
  const light = lightOf(options)

  // The face of the wall falls from the sky's light at the top to the bounce
  // of the ground at the bottom, and takes the hour's tint with it.
  const top = lit(light, PAPER, 0.85)
  const bottom = shaded(light, PAPER_DEEP, 0.75)
  vGradient(g, x, y, width, height, [
    { at: 0, color: top },
    { at: 0.78, color: bottom },
    { at: 1, color: shaded(light, PAPER_SHADE, 0.4) },
  ])
  g.rect(x, y, width, height).stroke({
    width: LINE.medium,
    color: shaded(light, INK, 0.7),
    alpha: 0.55,
  })

  // The courses of stone, drawn unevenly and fainter than the face.
  const course = Math.max(7, height / 7)
  for (let cy = y + course; cy < y + height - 1; cy += course) {
    const offset = random() * course
    for (let cx = x + offset; cx < x + width; cx += course * 1.6) {
      const w = Math.min(course * 1.4, x + width - cx)
      if (w <= 1) continue
      g.moveTo(cx, cy)
        .lineTo(cx + w, cy)
        .stroke({ width: LINE.hair, color: shaded(light, INK_SOFT, 0.8), alpha: 0.3 })
    }
  }

  // The plinth, and the shadow the wall throws on itself.
  g.rect(x, y + height - course * 0.6, width, course * 0.6).fill({
    color: shaded(light, STONE_SHADE, 0.9),
    alpha: TINT.light,
  })
  hatch(g, x, y, width * 0.24, height, 6, 60, INK, 0.1, LINE.hair)
}

/** A window with a frame, a sill, a shutter and a glass that catches light. */
export function window_(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions & { lit?: boolean; shutter?: boolean },
): void {
  const { random } = options
  const light = lightOf(options)

  if (options.lit) {
    // A lit room: warm light falling off from the middle of the glass.
    glow(g, x + width * 0.5, y + height * 0.55, width * 1.1, LAMP, 0.2)
    vGradient(g, x, y, width, height, [
      { at: 0, color: LAMP },
      { at: 1, color: 0xc07830 },
    ])
  } else {
    // The dark of the room, taking the sky's cool light on the upper pane.
    vGradient(g, x, y, width, height, [
      { at: 0, color: shaded(light, 0x51636e, 0.6) },
      { at: 1, color: shaded(light, INK, 0.9) },
    ])
    // The sky reflected in the glass, a diagonal off the upper corner.
    g.moveTo(x + width * 0.12, y + height * 0.62)
      .lineTo(x + width * 0.62, y)
      .lineTo(x + width * 0.88, y)
      .lineTo(x + width * 0.38, y + height * 0.62)
      .closePath()
      .fill({ color: lit(light, 0xb8ccd6, 0.5), alpha: 0.28 })
  }

  // The glazing bars.
  g.moveTo(x + width / 2, y)
    .lineTo(x + width / 2, y + height)
    .stroke({ width: LINE.fine, color: shaded(light, INK, 0.8), alpha: 0.6 })
  g.moveTo(x, y + height * 0.42)
    .lineTo(x + width, y + height * 0.42)
    .stroke({ width: LINE.fine, color: shaded(light, INK, 0.8), alpha: 0.6 })

  // The frame and the sill.
  g.rect(x, y, width, height).stroke({
    width: LINE.medium,
    color: shaded(light, INK, 0.8),
    alpha: 0.7,
  })
  g.rect(x - width * 0.1, y + height, width * 1.2, height * 0.12).fill({
    color: lit(light, STONE, 0.55),
    alpha: 0.95,
  })
  g.rect(x - width * 0.1, y + height, width * 1.2, height * 0.12).stroke({
    width: LINE.fine,
    color: shaded(light, INK, 0.8),
    alpha: 0.6,
  })

  if (options.shutter !== false && random() < 0.55) {
    const shutterWidth = width * (0.34 + random() * 0.2)
    const shutterColour = shaded(light, VERDIGRIS_DEEP, 0.8)
    g.rect(x - shutterWidth * 0.3, y - 1, shutterWidth, height).fill({
      color: shutterColour,
      alpha: 0.92,
    })
    // The light catching the slats' edges.
    g.rect(x - shutterWidth * 0.3, y - 1, shutterWidth * 0.22, height).fill({
      color: lit(light, VERDIGRIS, 0.7),
      alpha: 0.5,
    })
    g.rect(x - shutterWidth * 0.3, y - 1, shutterWidth, height).stroke({
      width: LINE.fine,
      color: shaded(light, INK, 0.9),
      alpha: 0.55,
    })
    for (let i = 1; i < 4; i++) {
      const sy = y + (height / 4) * i
      g.moveTo(x - shutterWidth * 0.3, sy)
        .lineTo(x - shutterWidth * 0.3 + shutterWidth, sy)
        .stroke({ width: LINE.hair, color: shaded(light, INK, 1), alpha: 0.25 })
    }
  }
}

/** A roof of tiles, lit along the ridge and shadowed under the eaves. */
export function tiledRoof(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions & { colour?: number },
): void {
  const { random } = options
  const light = lightOf(options)
  const colour = options.colour ?? TERRA

  // The slope: bright at the ridge where the sun lands, falling into shade
  // at the eaves.
  const ridge = lit(light, colour, 0.95)
  const eave = shaded(light, options.colour ?? TERRA_DEEP, 0.95)

  g.moveTo(x, y + height)
    .lineTo(x + width * 0.5, y)
    .lineTo(x + width, y + height)
    .closePath()
    .fill({ color: colour, alpha: 0.96 })

  // The two slopes painted apart: the lit face and the face turned away.
  g.moveTo(x + width * 0.5, y)
    .lineTo(x + width, y + height)
    .lineTo(x + width * 0.5, y + height)
    .closePath()
    .fill({ color: eave, alpha: 0.42 })
  g.moveTo(x, y + height)
    .lineTo(x + width * 0.5, y)
    .lineTo(x + width * 0.5, y + height)
    .closePath()
    .fill({ color: ridge, alpha: 0.3 })

  // The courses of tiles.
  const rows = Math.max(3, Math.round(height / 6))
  for (let i = 1; i <= rows; i++) {
    const t = i / rows
    const yTop = y + height * (1 - t)
    const half = (width / 2) * t
    g.moveTo(x + width * 0.5 - half, yTop)
      .lineTo(x + width * 0.5 + half, yTop)
      .stroke({ width: LINE.hair, color: shaded(light, INK, 1), alpha: 0.32 })
  }

  // The ridge line, catching the light.
  g.moveTo(x + width * 0.5 - width * 0.02, y + 1)
    .lineTo(x + width * 0.5 + width * 0.02, y + 1)
    .stroke({ width: LINE.hair, color: lit(light, 0xfff2d8, 1), alpha: 0.5 })

  g.moveTo(x, y + height)
    .lineTo(x + width * 0.5, y)
    .lineTo(x + width, y + height)
    .stroke({ width: LINE.medium, color: shaded(light, INK, 0.8), alpha: 0.6 })

  // The shadow under the eaves.
  hatch(g, x, y + height * 0.72, width, height * 0.28, 4, 70, INK, 0.14, LINE.hair)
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
  const light = lightOf(options)

  // The shaft: lit on the sunward face, in shade down the other.
  vGradient(g, x, y, width * 0.62, height, [
    { at: 0, color: lit(light, TERRA, 0.6) },
    { at: 1, color: shaded(light, TERRA_DEEP, 0.9) },
  ])
  vGradient(g, x + width * 0.62, y, width * 0.38, height, [
    { at: 0, color: shaded(light, TERRA_DEEP, 1) },
    { at: 1, color: shaded(light, TERRA_DEEP, 1) },
  ])
  g.rect(x, y, width, height).stroke({
    width: LINE.fine,
    color: shaded(light, INK, 0.9),
    alpha: 0.55,
  })
  g.rect(x - width * 0.16, y - height * 0.12, width * 1.32, height * 0.14).fill({
    color: lit(light, STONE, 0.55),
    alpha: 0.97,
  })
  g.rect(x - width * 0.16, y - height * 0.12, width * 1.32, height * 0.14).stroke({
    width: LINE.fine,
    color: shaded(light, INK, 0.9),
    alpha: 0.55,
  })

  // The smoke stain up one side.
  hatch(
    g,
    x + width * 0.55,
    y + height * 0.1,
    width * 0.45,
    height * 0.9,
    4,
    80,
    INK,
    0.1,
    LINE.hair,
  )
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
  const light = lightOf(options)
  const colour = options.colour ?? TIMBER

  // The front falls into shade toward the ground; the top rail catches light.
  vGradient(g, x, y, width, height, [
    { at: 0, color: lit(light, colour, 0.55) },
    { at: 1, color: shaded(light, colour, 0.85) },
  ])
  g.rect(x, y, width, height).stroke({
    width: LINE.fine,
    color: shaded(light, INK, 0.9),
    alpha: 0.6,
  })
  g.rect(x, y, width, height * 0.16).fill({
    color: lit(light, options.colour ?? TIMBER_LIGHT, 0.6),
    alpha: 0.85,
  })

  const slats = Math.max(2, Math.round(height / 7))
  for (let i = 1; i < slats; i++) {
    const sy = y + (height / slats) * i
    g.moveTo(x + 1, sy)
      .lineTo(x + width - 1, sy)
      .stroke({ width: LINE.hair, color: shaded(light, TIMBER_DEEP, 1), alpha: 0.5 })
  }

  // The corner posts.
  g.moveTo(x + 1, y)
    .lineTo(x + 1, y + height)
    .stroke({ width: LINE.fine, color: shaded(light, TIMBER_DEEP, 1), alpha: 0.6 })
  g.moveTo(x + width - 1, y)
    .lineTo(x + width - 1, y + height)
    .stroke({ width: LINE.fine, color: shaded(light, TIMBER_DEEP, 1), alpha: 0.6 })
}

/** A barrel, staved and hooped, with the light down one side. */
export function barrel(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions,
): void {
  const { random } = options
  const light = lightOf(options)

  g.moveTo(x + width * 0.12, y)
    .lineTo(x + width * 0.88, y)
    .lineTo(x + width, y + height * 0.5)
    .lineTo(x + width * 0.88, y + height)
    .lineTo(x + width * 0.12, y + height)
    .lineTo(x, y + height * 0.5)
    .closePath()
    .fill({ color: shaded(light, TIMBER_LIGHT, 0.8), alpha: 0.96 })
    .stroke({ width: LINE.fine, color: shaded(light, INK, 0.9), alpha: 0.6 })

  // The staves' light: a bright streak down the sunward third.
  g.moveTo(x + width * 0.2, y + height * 0.04)
    .quadraticCurveTo(x + width * 0.1, y + height * 0.5, x + width * 0.2, y + height * 0.96)
    .lineTo(x + width * 0.34, y + height * 0.94)
    .quadraticCurveTo(x + width * 0.26, y + height * 0.5, x + width * 0.34, y + height * 0.06)
    .closePath()
    .fill({ color: lit(light, TIMBER_LIGHT, 0.9), alpha: 0.55 })

  for (let i = 1; i < 5; i++) {
    const t = i / 5
    const bulge = Math.sin(t * Math.PI) * width * 0.12
    g.moveTo(x + bulge * 0.4, y + height * t)
      .lineTo(x + width - bulge * 0.4, y + height * t)
      .stroke({ width: LINE.hair, color: shaded(light, TIMBER_DEEP, 1), alpha: 0.45 })
  }

  g.moveTo(x + width * 0.1, y + height * 0.22)
    .lineTo(x + width * 0.9, y + height * 0.22)
    .stroke({ width: LINE.medium, color: shaded(light, IRON, 0.8), alpha: 0.5 })
  g.moveTo(x + width * 0.1, y + height * 0.76)
    .lineTo(x + width * 0.9, y + height * 0.76)
    .stroke({ width: LINE.medium, color: shaded(light, IRON, 0.8), alpha: 0.5 })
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
export function bollard(
  g: Graphics,
  x: number,
  y: number,
  height: number,
  options: PropOptions,
): void {
  const { random } = options
  const light = lightOf(options)
  const width = height * 0.4

  g.moveTo(x - width / 2, y)
    .lineTo(x - width * 0.36, y - height * 0.82)
    .lineTo(x + width * 0.36, y - height * 0.82)
    .lineTo(x + width / 2, y)
    .closePath()
    .fill({ color: shaded(light, IRON, 0.9), alpha: 0.95 })
  // The light down the sunward face.
  g.moveTo(x - width * 0.18, y - height * 0.02)
    .lineTo(x - width * 0.13, y - height * 0.8)
    .lineTo(x + width * 0.05, y - height * 0.8)
    .lineTo(x + width * 0.02, y - height * 0.02)
    .closePath()
    .fill({ color: lit(light, 0x6d6c66, 0.5), alpha: 0.6 })
  g.moveTo(x - width / 2, y)
    .lineTo(x - width * 0.36, y - height * 0.82)
    .lineTo(x + width * 0.36, y - height * 0.82)
    .lineTo(x + width / 2, y)
    .closePath()
    .stroke({ width: LINE.fine, color: shaded(light, INK, 1), alpha: 0.55 })

  g.ellipse(x, y - height * 0.82, width * 0.36, height * 0.08).fill({
    color: lit(light, IRON, 0.35),
    alpha: 1,
  })
  softShadow(g, x, y, width * 0.75, height * 0.09, 0.25, shaded(light, INK, 1))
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
  const light = lightOf(options)
  const lit = options.lit ?? false

  // The post: lit on one side, in shade down the other.
  tapered(g, { x, y }, { x, y: y - height }, 3, shaded(light, INK, 0.7), 0.8)
  g.moveTo(x - 5, y - height)
    .lineTo(x + 5, y - height)
    .lineTo(x + 3.6, y - height - 12)
    .lineTo(x - 3.6, y - height - 12)
    .closePath()
    .fill({ color: lit ? LAMP : shaded(light, PAPER_DEEP, 0.7), alpha: lit ? 0.97 : 0.92 })
    .stroke({ width: LINE.fine, color: shaded(light, INK, 0.9), alpha: 0.6 })

  if (lit) {
    glow(g, x, y - height - 6, 26, LAMP, 0.34)
    g.circle(x, y - height - 6, 4).fill({ color: 0xfff0c8, alpha: 0.95 })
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
  const light = lightOf(options)
  const cloth = options.cloth ?? CLOTH_BLUE
  const facing = options.facing ?? 1
  const headRadius = height * 0.1

  const headY = y - height + headRadius
  const shoulderY = y - height * 0.78

  // The body: a coat that widens at the hem, lit on the sunward side.
  const coatLit = lit(light, cloth, 0.7)
  const coatShade = shaded(light, cloth, 0.85)
  g.moveTo(x - height * 0.07 * facing, shoulderY)
    .lineTo(x + height * 0.07 * facing, shoulderY)
    .lineTo(x + height * 0.1 * facing, y - height * 0.06)
    .lineTo(x - height * 0.1 * facing, y - height * 0.06)
    .closePath()
    .fill({ color: coatShade, alpha: 0.96 })
  // The lit half of the coat.
  g.moveTo(x, shoulderY)
    .lineTo(x + height * 0.07 * facing, shoulderY)
    .lineTo(x + height * 0.1 * facing, y - height * 0.06)
    .lineTo(x, y - height * 0.06)
    .closePath()
    .fill({ color: coatLit, alpha: 0.8 })
  g.moveTo(x - height * 0.07 * facing, shoulderY)
    .lineTo(x + height * 0.07 * facing, shoulderY)
    .lineTo(x + height * 0.1 * facing, y - height * 0.06)
    .lineTo(x - height * 0.1 * facing, y - height * 0.06)
    .closePath()
    .stroke({ width: LINE.fine, color: shaded(light, INK, 0.9), alpha: 0.45 })

  // The legs.
  g.moveTo(x - height * 0.04 * facing, y - height * 0.08)
    .lineTo(x - height * 0.05 * facing, y)
    .stroke({ width: LINE.medium, color: shaded(light, INK, 0.9), alpha: 0.7 })
  g.moveTo(x + height * 0.04 * facing, y - height * 0.08)
    .lineTo(x + height * 0.05 * facing, y)
    .stroke({ width: LINE.medium, color: shaded(light, INK, 0.9), alpha: 0.7 })

  // The arm.
  g.moveTo(x + height * 0.06 * facing, shoulderY + height * 0.04)
    .lineTo(x + height * 0.12 * facing, y - height * 0.4)
    .stroke({ width: LINE.medium, color: shaded(light, INK, 0.9), alpha: 0.65 })

  // The head, lit from above.
  g.circle(x, headY, headRadius).fill({ color: shaded(light, SKIN, 0.75), alpha: 0.97 })
  g.circle(x - headRadius * 0.25, headY - headRadius * 0.3, headRadius * 0.62).fill({
    color: lit(light, SKIN, 0.6),
    alpha: 0.85,
  })
  g.circle(x, headY, headRadius).stroke({
    width: LINE.fine,
    color: shaded(light, INK, 0.9),
    alpha: 0.5,
  })

  if (options.hat) {
    g.moveTo(x - headRadius * 1.6, headY - headRadius * 0.4)
      .lineTo(x + headRadius * 1.6, headY - headRadius * 0.4)
      .lineTo(x + headRadius * 0.9, headY - headRadius * 1.2)
      .lineTo(x - headRadius * 0.9, headY - headRadius * 1.2)
      .closePath()
      .fill({ color: shaded(light, OCHRE_DEEP, 0.85), alpha: 0.95 })
    g.moveTo(x - headRadius * 0.9, headY - headRadius * 1.2)
      .lineTo(x + headRadius * 0.9, headY - headRadius * 1.2)
      .lineTo(x + headRadius * 0.6, headY - headRadius * 1.5)
      .lineTo(x - headRadius * 0.6, headY - headRadius * 1.5)
      .closePath()
      .fill({ color: lit(light, OCHRE, 0.7), alpha: 0.85 })
  }

  if (options.carrying === 'basket' || options.carrying === 'basket-on-head') {
    const bx = options.carrying === 'basket-on-head' ? x : x + height * 0.12 * facing
    const by = options.carrying === 'basket-on-head' ? headY - headRadius * 1.6 : y - height * 0.44
    g.moveTo(bx - height * 0.07, by)
      .lineTo(bx + height * 0.07, by)
      .lineTo(bx + height * 0.055, by + height * 0.08)
      .lineTo(bx - height * 0.055, by + height * 0.08)
      .closePath()
      .fill({ color: lit(light, TIMBER_LIGHT, 0.55), alpha: 0.97 })
      .stroke({ width: LINE.fine, color: shaded(light, INK, 0.9), alpha: 0.5 })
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
  const light = lightOf(options)
  const colour = options.colour ?? CLOTH_GREY
  const height = length * 0.34

  // The body: dark along the back, silver at the belly.
  g.moveTo(x - length * 0.5, y)
    .quadraticCurveTo(x, y - height, x + length * 0.34, y)
    .quadraticCurveTo(x, y + height, x - length * 0.5, y)
    .closePath()
    .fill({ color: shaded(light, colour, 0.8), alpha: 0.95 })
  g.moveTo(x - length * 0.46, y + height * 0.1)
    .quadraticCurveTo(x, y + height * 0.85, x + length * 0.3, y + height * 0.1)
    .quadraticCurveTo(x, y + height * 0.4, x - length * 0.46, y + height * 0.1)
    .closePath()
    .fill({ color: lit(light, 0xd8dfe2, 0.7), alpha: 0.6 })
  g.moveTo(x - length * 0.5, y)
    .quadraticCurveTo(x, y - height, x + length * 0.34, y)
    .quadraticCurveTo(x, y + height, x - length * 0.5, y)
    .closePath()
    .stroke({ width: LINE.fine, color: shaded(light, INK, 0.9), alpha: 0.5 })

  g.moveTo(x + length * 0.34, y)
    .lineTo(x + length * 0.5, y - height * 0.5)
    .lineTo(x + length * 0.5, y + height * 0.5)
    .closePath()
    .fill({ color: shaded(light, colour, 0.9), alpha: 0.88 })
    .stroke({ width: LINE.fine, color: shaded(light, INK, 1), alpha: 0.45 })

  g.circle(x - length * 0.34, y - height * 0.18, Math.max(0.8, length * 0.03)).fill({
    color: shaded(light, INK, 1),
    alpha: 0.9,
  })
  void random
}

/**
 * A cloud: lit from above, shaded underneath, built from puffs.
 *
 * The blur the sky lays over the whole cloud layer turns the stacked
 * ellipses into vapour; without the blur this would read as a pile of balls.
 */
export function cloud(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions & { colour?: number },
): void {
  const { random } = options

  // The shaded body, low and wide.
  const puffs = Math.max(4, Math.round(width / 24))
  for (let i = 0; i < puffs; i++) {
    const t = (i + 0.5) / puffs
    const cx = x + width * t
    const r = height * (0.42 + random() * 0.4)
    const cy = y + height * (0.66 - Math.sin(t * Math.PI) * 0.2)
    g.ellipse(cx, cy, r * 1.7, r * 0.9).fill({ color: CLOUD_SHADE, alpha: 0.5 })
  }

  // The lit tops: each puff catches the light above its shadow.
  for (let i = 0; i < puffs; i++) {
    const t = (i + 0.5) / puffs
    const cx = x + width * t
    const r = height * (0.44 + random() * 0.42)
    const cy = y + height * (0.5 - Math.sin(t * Math.PI) * 0.34)
    g.ellipse(cx - r * 0.2, cy - r * 0.22, r * 1.35, r * 0.86).fill({
      color: CLOUD_BODY,
      alpha: 0.6,
    })
    g.ellipse(cx - r * 0.3, cy - r * 0.42, r * 1.0, r * 0.6).fill({ color: CLOUD_LIT, alpha: 0.55 })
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
  const light = lightOf(options)

  tapered(
    g,
    { x, y },
    { x: x + height * 0.04, y: y - height * 0.42 },
    height * 0.07,
    shaded(light, TIMBER_DEEP, 0.9),
    0.9,
  )

  // The crown in two greens: the sunward clumps bright, the heart of the
  // crown in shade.
  const crownY = y - height * 0.6
  for (let i = 0; i < 8; i++) {
    const a = random() * Math.PI * 2
    const r = height * (0.12 + random() * 0.12)
    g.ellipse(
      x + Math.cos(a) * height * 0.16,
      crownY + Math.sin(a) * height * 0.12,
      r * 1.5,
      r,
    ).fill({ color: shaded(light, MOSS, 0.9), alpha: 0.62 })
  }
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * (0.2 + random() * 0.6)
    const r = height * (0.08 + random() * 0.09)
    g.ellipse(
      x + Math.cos(a) * height * 0.18,
      crownY + Math.sin(a) * height * 0.14 - r * 0.2,
      r * 1.3,
      r,
    ).fill({ color: lit(light, 0x8a9a52, 0.65), alpha: 0.6 })
  }
  // The shadow the crown throws on the ground.
  softShadow(g, x + height * 0.05, y, height * 0.26, height * 0.05, 0.22, shaded(light, INK, 1))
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
  const light = lightOf(options)

  vGradient(g, x - height * 0.09, y - height, height * 0.18, height, [
    { at: 0, color: lit(light, TIMBER, 0.5) },
    { at: 1, color: shaded(light, TIMBER_DEEP, 0.95) },
  ])
  g.rect(x - height * 0.09, y - height, height * 0.18, height).stroke({
    width: LINE.fine,
    color: shaded(light, INK, 0.9),
    alpha: 0.55,
  })
  g.ellipse(x, y - height, height * 0.09, height * 0.035).fill({
    color: shaded(light, TIMBER, 0.7),
    alpha: 0.95,
  })
  softShadow(g, x, y, height * 0.16, height * 0.035, 0.24, shaded(light, INK, 1))

  g.moveTo(x, y - height * 0.86)
    .quadraticCurveTo(x + height * 0.24, y - height * 0.72, x + height * 0.06, y - height * 0.56)
    .stroke({ width: LINE.medium, color: shaded(light, TIMBER_LIGHT, 0.7), alpha: 0.9 })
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
  const light = lightOf(options)
  vGradient(g, x, y, width, height, [
    { at: 0, color: lit(light, options.colour ?? TIMBER, 0.5) },
    { at: 1, color: shaded(light, options.colour ?? TIMBER, 0.85) },
  ])
  g.rect(x, y, width, height).stroke({
    width: LINE.fine,
    color: shaded(light, INK, 0.9),
    alpha: 0.55,
  })
  g.moveTo(x, y + height * 0.5)
    .lineTo(x + width, y + height * 0.5)
    .stroke({ width: LINE.hair, color: shaded(light, TIMBER_DEEP, 1), alpha: 0.4 })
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
  g.rect(x, y - seatH * 2.4, width, seatH * 0.8).stroke({
    width: LINE.fine,
    color: INK,
    alpha: 0.75,
  })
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
  const light = lightOf(options)
  const colour = options.colour ?? CLOTH_RED
  const stripes = options.stripes ?? 6

  // The cloth falls from the lit top edge into shade at the scallops.
  vGradient(g, x, y, width, height, [
    { at: 0, color: lit(light, colour, 0.6) },
    { at: 1, color: shaded(light, colour, 0.8) },
  ])

  for (let i = 0; i < stripes; i++) {
    if (i % 2 !== 0) continue
    const sw = width / stripes
    g.rect(x + sw * i, y, sw, height).fill({ color: shaded(light, PAPER_DEEP, 0.5), alpha: 0.8 })
  }

  // The scalloped edge.
  for (let i = 0; i < stripes; i++) {
    const sw = width / stripes
    g.ellipse(x + sw * (i + 0.5), y + height, sw * 0.5, height * 0.22).fill({
      color: i % 2 === 0 ? shaded(light, colour, 0.85) : shaded(light, PAPER_DEEP, 0.6),
      alpha: 0.92,
    })
  }

  g.moveTo(x, y)
    .lineTo(x + width, y)
    .stroke({ width: LINE.medium, color: shaded(light, INK, 0.9), alpha: 0.55 })
  void random
}

/**
 * A wooden hull, seen broadside.
 *
 * A sheer line that dips amidships and lifts at the bow, a topsides that
 * takes the light and a bottom that falls into the water's shadow, and the
 * waterline where the two meet.
 */
export function hullShape(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  options: PropOptions & { colour?: number },
): void {
  const light = lightOf(options)
  const colour = options.colour ?? TIMBER

  // The hull: a bezier sheer from stern to bow, the bottom falling away.
  g.moveTo(x - width * 0.5, y - width * 0.07)
    .quadraticCurveTo(x - width * 0.1, y + width * 0.1, x + width * 0.42, y + width * 0.05)
    .quadraticCurveTo(x + width * 0.5, y + width * 0.035, x + width * 0.52, y - width * 0.015)
    .lineTo(x + width * 0.47, y - width * 0.085)
    .quadraticCurveTo(x, y + width * 0.005, x - width * 0.5, y - width * 0.07)
    .closePath()
    .fill({ color: shaded(light, colour, 0.9), alpha: 0.97 })

  // The topsides catching the light, above the waterline.
  g.moveTo(x - width * 0.5, y - width * 0.07)
    .quadraticCurveTo(x, y + width * 0.005, x + width * 0.47, y - width * 0.085)
    .lineTo(x + width * 0.44, y - width * 0.055)
    .quadraticCurveTo(x, y + width * 0.015, x - width * 0.46, y - width * 0.045)
    .closePath()
    .fill({ color: lit(light, options.colour ?? TIMBER_LIGHT, 0.6), alpha: 0.75 })

  // The waterline: a dark band where the hull sits in the water.
  g.moveTo(x - width * 0.48, y - width * 0.028)
    .quadraticCurveTo(x, y + width * 0.035, x + width * 0.46, y - width * 0.048)
    .stroke({ width: Math.max(1, width * 0.022), color: shaded(light, 0x101d24, 1), alpha: 0.5 })

  g.moveTo(x - width * 0.5, y - width * 0.07)
    .quadraticCurveTo(x - width * 0.1, y + width * 0.1, x + width * 0.42, y + width * 0.05)
    .quadraticCurveTo(x + width * 0.5, y + width * 0.035, x + width * 0.52, y - width * 0.015)
    .lineTo(x + width * 0.47, y - width * 0.085)
    .quadraticCurveTo(x, y + width * 0.005, x - width * 0.5, y - width * 0.07)
    .closePath()
    .stroke({ width: LINE.fine, color: shaded(light, INK, 0.9), alpha: 0.5 })
}

/** A church tower with a pointed cap, lit on the sunward face. */
export function bellTower(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  options: PropOptions,
): void {
  const { random } = options
  const light = lightOf(options)

  // The sunward face and the face turned away, painted apart so the tower
  // reads as a solid.
  vGradient(g, x, y, width * 0.62, height, [
    { at: 0, color: lit(light, PAPER_DEEP, 0.75) },
    { at: 1, color: shaded(light, PAPER_SHADE, 0.7) },
  ])
  vGradient(g, x + width * 0.62, y, width * 0.38, height, [
    { at: 0, color: shaded(light, PAPER_SHADE, 1) },
    { at: 1, color: shaded(light, STONE_SHADE, 0.8) },
  ])
  g.rect(x, y, width, height).stroke({
    width: LINE.medium,
    color: shaded(light, INK, 0.85),
    alpha: 0.55,
  })
  hatch(g, x, y, width * 0.3, height, 7, 65, INK, 0.1, LINE.hair)

  // The belfry openings.
  const openingY = y + height * 0.16
  const openingH = height * 0.2
  g.rect(x + width * 0.22, openingY, width * 0.56, openingH).fill({
    color: shaded(light, INK, 1),
    alpha: 0.66,
  })
  g.rect(x + width * 0.22, openingY, width * 0.56, openingH).stroke({
    width: LINE.fine,
    color: shaded(light, INK, 1),
    alpha: 0.6,
  })

  // The cap: lit on the near slope, in shade on the far one.
  g.moveTo(x - width * 0.08, y)
    .lineTo(x + width * 0.5, y - height * 0.2)
    .lineTo(x + width * 1.08, y)
    .closePath()
    .fill({ color: VERDIGRIS, alpha: 0.95 })
  g.moveTo(x + width * 0.5, y - height * 0.2)
    .lineTo(x + width * 1.08, y)
    .lineTo(x + width * 0.5, y)
    .closePath()
    .fill({ color: shaded(light, VERDIGRIS_DEEP, 1), alpha: 0.5 })
  g.moveTo(x - width * 0.08, y)
    .lineTo(x + width * 0.5, y - height * 0.2)
    .lineTo(x + width * 1.08, y)
    .stroke({ width: LINE.medium, color: shaded(light, INK, 0.9), alpha: 0.55 })

  // The clock face.
  g.circle(x + width * 0.5, y + height * 0.52, width * 0.2).fill({
    color: lit(light, PAPER, 0.4),
    alpha: 0.97,
  })
  g.circle(x + width * 0.5, y + height * 0.52, width * 0.2).stroke({
    width: LINE.fine,
    color: shaded(light, INK, 1),
    alpha: 0.6,
  })
  g.moveTo(x + width * 0.5, y + height * 0.52)
    .lineTo(x + width * 0.5, y + height * 0.52 - width * 0.14)
    .stroke({ width: LINE.fine, color: shaded(light, INK, 1), alpha: 0.6 })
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
