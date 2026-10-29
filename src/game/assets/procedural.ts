/**
 * Procedural textures.
 *
 * The project ships eighteen hand-coloured plates and no sprite sheet, so the
 * game layer draws the small textures it needs — foam, spray, rain, a gull, a
 * crate — and bakes them once at boot. Everything here is deterministic: the
 * generators take the core `Rng`, never `Math.random`, so two runs of the same
 * seed produce the same pixels.
 *
 * Each generator draws into a Graphics and bakes it with
 * `renderer.generateTexture`, which is the v8 way to turn a display object
 * into a texture.
 */

import { Graphics, Rectangle, type Renderer, type Texture } from 'pixi.js'
import type { Rng } from '../../core/rng.js'

export type ProceduralGenerator = (renderer: Renderer, rng: Rng) => Texture

function bake(
  renderer: Renderer,
  graphics: Graphics,
  width: number,
  height: number,
): Texture {
  const texture = renderer.generateTexture({
    target: graphics,
    frame: new Rectangle(0, 0, width, height),
    resolution: 2,
    antialias: true,
  })
  graphics.destroy()
  return texture
}

function createBubble(renderer: Renderer): Texture {
  const g = new Graphics()
  g.circle(16, 16, 13).fill({ color: 0xffffff, alpha: 0.16 })
  g.circle(16, 16, 13).stroke({ width: 1.4, color: 0xffffff, alpha: 0.7 })
  g.circle(11.5, 11.5, 3.4).fill({ color: 0xffffff, alpha: 0.65 })
  return bake(renderer, g, 32, 32)
}

function createFoam(renderer: Renderer, rng: Rng): Texture {
  const g = new Graphics()
  for (let i = 0; i < 7; i++) {
    const x = 3 + rng.next() * 26
    const y = 5 + rng.next() * 6
    const r = 3 + rng.next() * 5
    g.circle(x, y, r).fill({ color: 0xf4f7f2, alpha: 0.32 + rng.next() * 0.3 })
  }
  return bake(renderer, g, 32, 16)
}

function createSpray(renderer: Renderer, rng: Rng): Texture {
  const g = new Graphics()
  for (let i = 0; i < 9; i++) {
    const x = 2 + rng.next() * 28
    const y = 2 + rng.next() * 12
    const r = 0.9 + rng.next() * 2.1
    g.circle(x, y, r).fill({ color: 0xffffff, alpha: 0.45 + rng.next() * 0.4 })
  }
  return bake(renderer, g, 32, 16)
}

function createSplash(renderer: Renderer, rng: Rng): Texture {
  const g = new Graphics()
  const spokes = 7
  for (let i = 0; i < spokes; i++) {
    const angle = (i / spokes) * Math.PI * 2 + rng.next() * 0.3
    const len = 9 + rng.next() * 8
    g.moveTo(16, 16)
      .lineTo(16 + Math.cos(angle) * len, 16 + Math.sin(angle) * len)
      .stroke({ width: 1.8, color: 0xffffff, alpha: 0.62 })
  }
  g.circle(16, 16, 4).fill({ color: 0xffffff, alpha: 0.35 })
  return bake(renderer, g, 32, 32)
}

function createSpark(renderer: Renderer): Texture {
  const g = new Graphics()
  g.circle(8, 8, 6).fill({ color: 0xffc44d, alpha: 0.35 })
  g.circle(8, 8, 3.2).fill({ color: 0xffe9a8, alpha: 1 })
  return bake(renderer, g, 16, 16)
}

function createDust(renderer: Renderer): Texture {
  const g = new Graphics()
  g.circle(8, 8, 5).fill({ color: 0xd8d2c4, alpha: 0.22 })
  g.circle(8, 8, 2.4).fill({ color: 0xf2ece0, alpha: 0.4 })
  return bake(renderer, g, 16, 16)
}

function createEmber(renderer: Renderer): Texture {
  const g = new Graphics()
  g.circle(8, 8, 6).fill({ color: 0xff8a3d, alpha: 0.3 })
  g.circle(8, 8, 2.6).fill({ color: 0xffc98a, alpha: 0.95 })
  return bake(renderer, g, 16, 16)
}

function createRain(renderer: Renderer, rng: Rng): Texture {
  const g = new Graphics()
  for (let i = 0; i < 16; i++) {
    const x = rng.next() * 64
    const y = rng.next() * 64
    const len = 10 + rng.next() * 12
    g.moveTo(x, y)
      .lineTo(x - 3, y + len)
      .stroke({ width: 1.1, color: 0xa8c4dc, alpha: 0.3 + rng.next() * 0.3 })
  }
  return bake(renderer, g, 64, 64)
}

function createSnow(renderer: Renderer, rng: Rng): Texture {
  const g = new Graphics()
  for (let i = 0; i < 22; i++) {
    const x = rng.next() * 64
    const y = rng.next() * 64
    g.circle(x, y, 0.9 + rng.next() * 1.8).fill({ color: 0xffffff, alpha: 0.5 + rng.next() * 0.4 })
  }
  return bake(renderer, g, 64, 64)
}

function createLightning(renderer: Renderer): Texture {
  const g = new Graphics()
  g.poly([18, 0, 10, 18, 15, 18, 7, 36, 24, 17, 18, 17, 24, 0]).fill({
    color: 0xfff3c4,
    alpha: 0.92,
  })
  return bake(renderer, g, 32, 36)
}

function createFog(renderer: Renderer, rng: Rng): Texture {
  const g = new Graphics()
  for (let i = 0; i < 18; i++) {
    const x = rng.next() * 128
    const y = rng.next() * 128
    const r = 12 + rng.next() * 26
    g.circle(x, y, r).fill({ color: 0xf2f0ea, alpha: 0.07 })
  }
  return bake(renderer, g, 128, 128)
}

/**
 * A tileable wave band. The sea is drawn from this scrolling sideways, so the
 * left and right edges must meet: the sine completes exactly one period
 * across the width.
 *
 * The band is drawn as strokes and not as a filled shape. A fill gives the
 * crest a hard top edge, and a band of crests with a hard top edge reads as
 * a stripe of paint rather than as water. Strokes have no edge to give away:
 * they are the light on the top of a wave, and nothing else.
 *
 * The strokes are broken on purpose. One long line across the tile reads as a
 * scan line however it is drawn; a run of short crests reads as water.
 */
function createWave(renderer: Renderer): Texture {
  const width = 128
  const height = 48
  const g = new Graphics()
  const amplitude = 8

  // The rows of crests. Each row is a run of short strokes at a different
  // phase, so the tile never repeats in a way the eye can count.
  const rows = [
    { y: 14, phase: 0, segments: 5, length: 0.55, alpha: 0.5, width: 1.8 },
    { y: 26, phase: 2.1, segments: 4, length: 0.6, alpha: 0.34, width: 1.3 },
    { y: 37, phase: 4.2, segments: 6, length: 0.45, alpha: 0.24, width: 1 },
  ]

  for (const row of rows) {
    const step = width / row.segments
    for (let i = 0; i < row.segments; i++) {
      const x0 = i * step
      const span = step * row.length
      g.moveTo(x0, row.y)
      for (let x = x0; x <= x0 + span; x += 4) {
        const t = (x / width) * Math.PI * 2
        g.lineTo(x, row.y + Math.sin(t + row.phase) * amplitude * 0.55)
      }
      g.stroke({ width: row.width, color: 0xffffff, alpha: row.alpha })
    }
  }

  // Short hooks of foam where the wave breaks.
  for (let i = 0; i < 7; i++) {
    const x = (i / 7) * width + 4
    const t = (x / width) * Math.PI * 2
    const y = 14 + Math.sin(t) * amplitude * 0.55 - 1
    g.moveTo(x, y)
      .quadraticCurveTo(x + 2.5, y - 3, x + 5, y - 1)
      .stroke({ width: 1.1, color: 0xffffff, alpha: 0.34 })
  }

  return bake(renderer, g, width, height)
}

/**
 * A displacement map. The filter reads red for horizontal displacement and
 * green for vertical, so the mid-grey areas stay put and the coloured areas
 * pull the pixels around.
 */
function createDisplaceWater(renderer: Renderer): Texture {
  const size = 128
  const g = new Graphics()
  const step = 8
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const n = Math.sin(x * 0.09) * Math.cos(y * 0.11) * 0.5 + 0.5
      const r = Math.round(128 + (n - 0.5) * 90)
      const gr = Math.round(128 + (Math.cos(x * 0.07 + y * 0.05) * 0.5 + 0.5 - 0.5) * 70)
      g.rect(x, y, step, step).fill({ color: (r << 16) | (gr << 8) })
    }
  }
  return bake(renderer, g, size, size)
}

function createDisplaceStorm(renderer: Renderer): Texture {
  const size = 128
  const g = new Graphics()
  const step = 4
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const n =
        Math.sin(x * 0.19 + y * 0.11) * Math.cos(y * 0.17 - x * 0.13) * 0.5 + 0.5
      const r = Math.round(128 + (n - 0.5) * 210)
      const gr = Math.round(128 + (Math.cos(x * 0.15 + y * 0.09) * 0.5 + 0.5 - 0.5) * 190)
      g.rect(x, y, step, step).fill({ color: (r << 16) | (gr << 8) })
    }
  }
  return bake(renderer, g, size, size)
}

/** A gull in flight: two swept wings, seen from the side. */
function createGull(renderer: Renderer): Texture {
  const g = new Graphics()
  g.moveTo(2, 10)
    .quadraticCurveTo(10, 2, 18, 8)
    .quadraticCurveTo(26, 2, 34, 10)
    .stroke({ width: 2, color: 0x3d3830, alpha: 0.85 })
  return bake(renderer, g, 36, 12)
}

/** A fish crate, seen from the side. */
function createCrate(renderer: Renderer): Texture {
  const g = new Graphics()
  g.roundRect(0, 0, 24, 16, 2).fill({ color: 0x8a6b45 })
  g.roundRect(0, 0, 24, 16, 2).stroke({ width: 1.4, color: 0x5d472c, alpha: 0.9 })
  g.moveTo(2, 5).lineTo(22, 5).stroke({ width: 1, color: 0x5d472c, alpha: 0.55 })
  g.moveTo(2, 11).lineTo(22, 11).stroke({ width: 1, color: 0x5d472c, alpha: 0.55 })
  return bake(renderer, g, 24, 16)
}

/** A lamp's glow: a warm radial halo. */
function createLamp(renderer: Renderer): Texture {
  const g = new Graphics()
  for (let i = 8; i >= 1; i--) {
    const r = i * 4.2
    g.circle(24, 24, r).fill({ color: 0xffd489, alpha: 0.045 })
  }
  g.circle(24, 24, 3).fill({ color: 0xfff0c8, alpha: 0.95 })
  return bake(renderer, g, 48, 48)
}

/** An expanding ring, for a drop landing on the water. */
function createRipple(renderer: Renderer): Texture {
  const g = new Graphics()
  g.circle(16, 16, 13).stroke({ width: 1.6, color: 0xffffff, alpha: 0.7 })
  g.circle(16, 16, 8).stroke({ width: 1, color: 0xffffff, alpha: 0.35 })
  return bake(renderer, g, 32, 32)
}

export const PROCEDURAL_GENERATORS: Record<string, ProceduralGenerator> = {
  'fx.bubble': createBubble,
  'fx.foam': createFoam,
  'fx.spray': createSpray,
  'fx.splash': createSplash,
  'fx.spark': createSpark,
  'fx.dust': createDust,
  'fx.ember': createEmber,
  'fx.rain': createRain,
  'fx.snow': createSnow,
  'fx.lightning': createLightning,
  'fx.fog': createFog,
  'fx.wave': createWave,
  'fx.displace.water': createDisplaceWater,
  'fx.displace.storm': createDisplaceStorm,
  'fx.gull': createGull,
  'fx.crate': createCrate,
  'fx.lamp': createLamp,
  'fx.ripple': createRipple,
}
