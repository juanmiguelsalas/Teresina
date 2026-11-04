/**
 * The pescheria.
 *
 * The fish market of Bellaria is a row of stalls along the quay, each with an
 * awning over it and its crates set out on the stone. The buyers come down
 * from the village with baskets, the ice is wet on the boards, and the price
 * board at the end of the row is the only thing in the market that ever
 * changes.
 *
 * The row is drawn in perspective, so the stalls recede towards the bell
 * tower, and the buyers walk between them.
 */

import { Container, Graphics } from 'pixi.js'
import { clamp, lerp } from '../../runtime/Easing.js'
import { LINE, hatch, tapered } from '../ink.js'
import {
  CLOTH_BLUE,
  CLOTH_GREY,
  CLOTH_RED,
  FOAM,
  INK,
  LAMP,
  OCHRE,
  PAPER,
  PAPER_DEEP,
  PAPER_SHADE,
  STONE,
  STONE_DEEP,
  TERRA,
  TIMBER_DEEP,
} from '../palette.js'
import type { Place } from '../place.js'
import { awning, barrel, crate, figure, fish, plank, ropeCoil, window_ } from '../props.js'

interface Stall {
  depth: number
  container: Container
}

interface Buyer {
  container: Container
  depth: number
  speed: number
  offset: number
  direction: 1 | -1
}

export interface PescheriaOptions {
  random: () => number
}

export class Pescheria implements Place {
  readonly container = new Container()

  private readonly ground = new Graphics()
  private readonly rowLayer = new Container()
  private readonly propLayer = new Container()
  private readonly actorLayer = new Container()

  private readonly stalls: Stall[] = []
  private readonly buyers: Buyer[] = []

  private readonly random: () => number
  private width = 1
  private height = 1
  private time = 0
  private daylight = 0.6
  private weather = 0

  constructor(options: PescheriaOptions) {
    this.random = options.random

    this.container.addChild(this.ground, this.rowLayer, this.propLayer, this.actorLayer)
    this.buildStalls()
    this.buildBuyers()
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.drawGround()
    this.layoutStalls()
    this.layoutBuyers()
  }

  setDaylight(t: number): void {
    this.daylight = clamp(t, 0, 1)
    this.drawGround()
  }

  setWeather(atmosphere: number): void {
    this.weather = clamp(atmosphere, 0, 1)
    this.drawGround()
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    for (const buyer of this.buyers) {
      buyer.offset += buyer.speed * dt * buyer.direction
      if (buyer.offset > 1) buyer.offset = 0
      if (buyer.offset < 0) buyer.offset = 1
      const point = this.pointAt(buyer.depth)
      buyer.container.x = point.x
      buyer.container.y = point.y
      buyer.container.scale.set(point.scale)
      buyer.container.scale.x = Math.abs(buyer.container.scale.x) * buyer.direction
    }

    // The awnings breathe in the wind.
    for (const stall of this.stalls) {
      const cloth = stall.container.children[1]
      if (cloth instanceof Graphics) {
        cloth.y = Math.sin(this.time * 0.9 + stall.depth * 6) * (0.6 + this.weather * 2)
      }
    }
  }

  /** Where a thing at this depth stands, and how big it is. */
  private pointAt(depth: number): { x: number; y: number; scale: number } {
    const d = clamp(depth, 0, 1)
    const x = lerp(this.width * 0.2, this.width * 0.82, d)
    const y = lerp(this.height * 0.97, this.height * 0.55, d)
    const scale = lerp(1.65, 0.3, Math.pow(d, 0.85))
    return { x, y, scale }
  }

  private drawGround(): void {
    const g = this.ground
    g.clear()

    const dusk = this.daylight < 0.22 || this.daylight > 0.84
    const stone = dusk ? 0x4a4a46 : STONE
    const wallColour = dusk ? 0x3d372f : PAPER

    // The paving of the market square.
    g.rect(0, this.height * 0.34, this.width, this.height * 0.66).fill({
      color: stone,
      alpha: 0.97,
    })

    // The flags of the paving, converging on the far end of the row.
    const vpx = this.width * 0.86
    const vpy = this.height * 0.46
    for (let i = -7; i <= 7; i++) {
      const nearX = this.width * 0.5 + i * this.width * 0.16
      const nearY = this.height * 1.04
      g.moveTo(nearX, nearY).lineTo(vpx, vpy).stroke({ width: LINE.hair, color: INK, alpha: 0.14 })
    }
    for (let i = 1; i < 12; i++) {
      const d = Math.pow(i / 12, 1.7)
      const p = this.pointAt(d)
      const w = this.width * 0.5 * p.scale
      g.rect(
        p.x - w * 0.5,
        p.y - this.height * 0.006 * p.scale,
        w,
        this.height * 0.008 * p.scale,
      ).fill({
        color: i % 2 === 0 ? PAPER_SHADE : STONE_DEEP,
        alpha: 0.22,
      })
    }

    // The wet patches where the ice has melted.
    for (let i = 0; i < 14; i++) {
      const d = this.random()
      const p = this.pointAt(d)
      const r = this.width * 0.035 * p.scale
      g.ellipse(p.x, p.y, r, r * 0.32).fill({ color: FOAM, alpha: 0.16 })
    }

    // The wall at the back of the market: the houses of the first street.
    const wallY = this.height * 0.34
    g.rect(0, wallY - this.height * 0.34, this.width, this.height * 0.34).fill({
      color: wallColour,
      alpha: 0.98,
    })
    g.rect(0, wallY - this.height * 0.34, this.width, this.height * 0.34).stroke({
      width: LINE.medium,
      color: INK,
      alpha: 0.55,
    })
    hatch(
      g,
      0,
      wallY - this.height * 0.34,
      this.width,
      this.height * 0.34,
      9,
      72,
      INK,
      0.09,
      LINE.hair,
    )

    // The tiled roofs above the wall.
    for (let i = 0; i < 6; i++) {
      const x = this.width * (i / 6)
      const w = this.width / 6
      g.moveTo(x - w * 0.04, wallY - this.height * 0.34)
        .lineTo(x + w * 0.5, wallY - this.height * 0.34 - this.height * 0.055)
        .lineTo(x + w * 1.04, wallY - this.height * 0.34)
        .closePath()
        .fill({ color: dusk ? 0x3c2c24 : TERRA, alpha: 0.95 })
        .stroke({ width: LINE.fine, color: INK, alpha: 0.6 })
      for (let row = 1; row <= 3; row++) {
        const t = row / 4
        const yTop = wallY - this.height * 0.34 + this.height * 0.055 * (1 - t)
        const half = (w / 2) * t
        g.moveTo(x + w * 0.5 - half, yTop)
          .lineTo(x + w * 0.5 + half, yTop)
          .stroke({ width: LINE.hair, color: INK, alpha: 0.3 })
      }
    }

    // The doors and the windows of the first street.
    for (let i = 0; i < 6; i++) {
      const x = this.width * (i / 6) + this.width * 0.04
      const w = this.width * 0.055
      const h = this.height * 0.13
      const baseY = wallY - this.height * 0.01

      if (i % 2 === 0) {
        g.rect(x, baseY - h, w, h).fill({ color: TIMBER_DEEP, alpha: 0.94 })
        g.rect(x, baseY - h, w, h).stroke({ width: LINE.fine, color: INK, alpha: 0.75 })
        g.moveTo(x + w * 0.5, baseY - h)
          .lineTo(x + w * 0.5, baseY)
          .stroke({ width: LINE.hair, color: INK, alpha: 0.55 })
      } else {
        window_(g, x, baseY - h * 1.15, w, h * 0.72, {
          random: this.random,
          lit: dusk && this.random() < 0.5,
        })
      }
    }

    // A lantern over the middle door.
    const lit = dusk
    const lx = this.width * 0.42
    const ly = wallY - this.height * 0.16
    g.moveTo(lx, ly - this.height * 0.03)
      .lineTo(lx, ly)
      .stroke({ width: 1.4, color: INK, alpha: 0.7 })
    g.circle(lx, ly + this.height * 0.012, this.height * 0.016).fill({
      color: lit ? LAMP : PAPER_DEEP,
      alpha: lit ? 0.92 : 0.85,
    })
    if (lit) {
      g.circle(lx, ly + this.height * 0.012, this.height * 0.06).fill({
        color: LAMP,
        alpha: 0.08 + Math.sin(this.time * 1.6) * 0.02,
      })
    }
  }

  private buildStalls(): void {
    const depths = [0.02, 0.24, 0.48, 0.72, 0.94]

    for (let i = 0; i < depths.length; i++) {
      const depth = depths[i]!
      const container = new Container()
      const frame = new Graphics()
      const cloth = new Graphics()
      const options = { random: this.random }

      // The trestle the boards are laid on.
      plank(frame, -78, -30, 156, 10, options)
      frame.moveTo(-62, -20).lineTo(-68, 0).stroke({ width: 4, color: TIMBER_DEEP, alpha: 0.9 })
      frame.moveTo(62, -20).lineTo(68, 0).stroke({ width: 4, color: TIMBER_DEEP, alpha: 0.9 })

      // The posts that hold the awning.
      frame.moveTo(-74, 0).lineTo(-74, -116).stroke({ width: 4, color: TIMBER_DEEP, alpha: 0.92 })
      frame.moveTo(74, 0).lineTo(74, -116).stroke({ width: 4, color: TIMBER_DEEP, alpha: 0.92 })
      frame.moveTo(-74, -116).lineTo(74, -116).stroke({ width: 3, color: TIMBER_DEEP, alpha: 0.85 })

      // The awning itself, on its own layer so it can move in the wind.
      awning(cloth, -88, -124, 176, 32, {
        ...options,
        colour: [TERRA, CLOTH_RED, OCHRE, CLOTH_BLUE, CLOTH_RED][i % 5]!,
      })

      // The crates on the boards, and the fish in them.
      for (let c = 0; c < 3; c++) {
        const cx = -56 + c * 42
        crate(frame, cx, -48, 38, 18, options)
        for (let f = 0; f < 3; f++) {
          fish(frame, cx + 9 + f * 10, -34, 22, {
            ...options,
            colour: [CLOTH_GREY, 0x8f9ba0, 0xa89a7c][(c + f) % 3]!,
          })
        }
      }

      // The price of the day, chalked on a slate hung at the end of the row.
      if (i === 0) {
        frame.rect(56, -104, 30, 22).fill({ color: 0x2b2a28, alpha: 0.92 })
        frame.rect(56, -104, 30, 22).stroke({ width: LINE.fine, color: INK, alpha: 0.8 })
        for (let l = 0; l < 3; l++) {
          frame
            .moveTo(61, -98 + l * 6)
            .lineTo(81, -98 + l * 6)
            .stroke({ width: 1.2, color: PAPER, alpha: 0.6 })
        }
      }

      container.addChild(frame, cloth)
      this.rowLayer.addChild(container)
      this.stalls.push({ depth, container })
    }
  }

  private layoutStalls(): void {
    for (const stall of this.stalls) {
      const p = this.pointAt(stall.depth)
      stall.container.x = p.x
      stall.container.y = p.y
      stall.container.scale.set(p.scale)
    }
  }

  private buildBuyers(): void {
    const specs = [
      { depth: 0.12, speed: 0.035, cloth: CLOTH_RED, hat: true, direction: 1 as const },
      { depth: 0.4, speed: 0.024, cloth: CLOTH_BLUE, hat: false, direction: -1 as const },
      { depth: 0.66, speed: 0.018, cloth: CLOTH_GREY, hat: true, direction: 1 as const },
    ]

    for (const spec of specs) {
      const container = new Container()
      const g = new Graphics()
      figure(g, 0, 0, 112, {
        random: this.random,
        cloth: spec.cloth,
        hat: spec.hat,
        carrying: 'basket-on-head',
      })
      container.addChild(g)
      this.actorLayer.addChild(container)
      this.buyers.push({
        container,
        depth: spec.depth,
        speed: spec.speed,
        offset: this.random(),
        direction: spec.direction,
      })
    }
  }

  private layoutBuyers(): void {
    for (const buyer of this.buyers) {
      const p = this.pointAt(buyer.depth)
      buyer.container.x = p.x
      buyer.container.y = p.y
      buyer.container.scale.set(p.scale)
    }
  }

  /**
   * The price board, chalked on the wall at the head of the row.
   *
   * It hangs on the wall rather than standing in the market, because the
   * market is the foreground and the board is the thing you look up at.
   */
  buildPriceBoard(g: Graphics): void {
    const w = this.width * 0.11
    const h = this.height * 0.16
    const x = this.width * 0.19
    const y = this.height * 0.14

    g.rect(x, y, w, h).fill({ color: 0x2b2a28, alpha: 0.93 })
    g.rect(x, y, w, h).stroke({ width: LINE.medium, color: INK, alpha: 0.85 })
    for (let i = 1; i < 4; i++) {
      const ly = y + (h / 4) * i
      g.moveTo(x + w * 0.08, ly)
        .lineTo(x + w * 0.92, ly)
        .stroke({ width: LINE.hair, color: PAPER, alpha: 0.28 })
    }
    // The chalked prices.
    for (let i = 0; i < 3; i++) {
      const ly = y + h * (0.14 + i * 0.25)
      g.moveTo(x + w * 0.12, ly)
        .lineTo(x + w * 0.52, ly)
        .stroke({ width: 1.6, color: PAPER, alpha: 0.55 })
      g.moveTo(x + w * 0.62, ly)
        .lineTo(x + w * 0.86, ly)
        .stroke({ width: 1.6, color: PAPER, alpha: 0.4 })
    }
    // The board hangs on two nails.
    tapered(g, { x: x + w * 0.14, y }, { x: x + w * 0.14, y: y - this.height * 0.02 }, 2, INK, 0.8)
    tapered(g, { x: x + w * 0.86, y }, { x: x + w * 0.86, y: y - this.height * 0.02 }, 2, INK, 0.8)
  }

  /** The gear stacked behind the stalls. */
  buildBackhouse(g: Graphics): void {
    const p = this.pointAt(0.58)
    barrel(
      g,
      p.x - this.width * 0.11 * p.scale,
      p.y - this.height * 0.07 * p.scale,
      this.width * 0.04 * p.scale,
      this.height * 0.07 * p.scale,
      {
        random: this.random,
      },
    )
    ropeCoil(
      g,
      p.x - this.width * 0.07 * p.scale,
      p.y - this.height * 0.012 * p.scale,
      this.width * 0.022 * p.scale,
      {
        random: this.random,
      },
    )
  }
}

export { PAPER, PAPER_DEEP, PAPER_SHADE }
