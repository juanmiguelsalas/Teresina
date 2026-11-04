/**
 * The profile of the boat.
 *
 * The epilogue is not a picture of the past, it is the draughtsman's sheet of
 * the Teresina herself: the sheer line, the sections, the rig, the dimensions
 * in feet and spans. It is drawn the way a boat is drawn — in ink, on paper,
 * with the waterline dashed and the little ticks of the scale rule along the
 * bottom.
 *
 * The sheet is the one image in the game that is not a place, and it is the
 * reason the game ends on a drawing: because the boat was drawn before she
 * was ever built.
 */

import { Container, Graphics } from 'pixi.js'
import { clamp } from '../../runtime/Easing.js'
import { LINE, hatch, ink, tapered, wobble } from '../ink.js'
import {
  CANVAS,
  FOAM,
  INK,
  OCHRE,
  PAPER,
  PAPER_DEEP,
  PAPER_SHADE,
  SEA_DEEP,
  SEA_LIGHT,
  TERRA,
  TERRA_DEEP,
  TIMBER,
  TIMBER_DEEP,
  TIMBER_LIGHT,
} from '../palette.js'
import type { Place } from '../place.js'

export interface BoatProfileOptions {
  random: () => number
}

export class BoatProfile implements Place {
  readonly container = new Container()

  private readonly sheet = new Graphics()
  private readonly drawing = new Graphics()
  private readonly water = new Graphics()

  private readonly random: () => number
  private width = 1
  private height = 1
  private time = 0
  private daylight = 0.85

  constructor(options: BoatProfileOptions) {
    this.random = options.random
    this.container.addChild(this.water, this.sheet, this.drawing)
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.drawSheet()
    this.drawWater()
    this.drawBoat()
  }

  setDaylight(t: number): void {
    this.daylight = clamp(t, 0, 1)
    this.drawSheet()
  }

  setWeather(atmosphere: number): void {
    void atmosphere
  }

  update(dtMs: number): void {
    this.time += dtMs / 1000

    // The water under the drawing moves, because the drawing is a memory of
    // a boat that was on it.
    const g = this.water
    g.clear()
    const baseline = this.height * 0.68
    for (let i = 0; i < 3; i++) {
      const y = baseline + i * this.height * 0.045
      const amp = this.height * (0.008 - i * 0.002)
      const phase = this.time * (0.7 - i * 0.15) + i * 2
      for (let x = 0; x <= this.width; x += 12) {
        const yy = y + Math.sin(x * 0.02 + phase) * amp
        if (x === 0) g.moveTo(x, yy)
        else g.lineTo(x, yy)
      }
      g.stroke({ width: LINE.hair, color: SEA_LIGHT, alpha: 0.5 - i * 0.12 })
    }
  }

  private drawSheet(): void {
    const g = this.sheet
    g.clear()

    // The paper of the drawing.
    g.rect(0, 0, this.width, this.height).fill({ color: PAPER, alpha: 1 })

    // The border and the ruling.
    const m = this.width * 0.05
    g.rect(m, m, this.width - m * 2, this.height - m * 2).stroke({
      width: LINE.medium,
      color: INK,
      alpha: 0.55,
    })
    g.rect(m * 1.25, m * 1.25, this.width - m * 2.5, this.height - m * 2.5).stroke({
      width: LINE.hair,
      color: INK,
      alpha: 0.3,
    })

    // The grid, very faint, the way a draughtsman rules his sheet.
    for (let i = 1; i < 12; i++) {
      const x = m + ((this.width - m * 2) / 12) * i
      g.moveTo(x, m)
        .lineTo(x, this.height - m)
        .stroke({ width: LINE.hair, color: INK, alpha: 0.07 })
    }
    for (let i = 1; i < 8; i++) {
      const y = m + ((this.height - m * 2) / 8) * i
      g.moveTo(m, y)
        .lineTo(this.width - m, y)
        .stroke({ width: LINE.hair, color: INK, alpha: 0.07 })
    }

    // The title block in the bottom right.
    const bw = this.width * 0.24
    const bh = this.height * 0.1
    const bx = this.width - m * 1.25 - bw
    const by = this.height - m * 1.25 - bh
    g.rect(bx, by, bw, bh).stroke({ width: LINE.fine, color: INK, alpha: 0.55 })
    g.moveTo(bx, by + bh * 0.34)
      .lineTo(bx + bw, by + bh * 0.34)
      .stroke({ width: LINE.hair, color: INK, alpha: 0.45 })
    g.moveTo(bx, by + bh * 0.68)
      .lineTo(bx + bw, by + bh * 0.68)
      .stroke({ width: LINE.hair, color: INK, alpha: 0.45 })
    g.moveTo(bx, by)
      .lineTo(bx + bw * 0.42, by)
      .stroke({ width: LINE.hair, color: INK, alpha: 0.3 })

    // The stains and the foxing of an old sheet.
    for (let i = 0; i < 12; i++) {
      const x = this.random() * this.width
      const y = this.random() * this.height
      g.circle(x, y, this.width * (0.005 + this.random() * 0.018)).fill({
        color: OCHRE,
        alpha: 0.05 + this.random() * 0.05,
      })
    }
  }

  private drawWater(): void {
    const g = this.water
    g.clear()
    const baseline = this.height * 0.68
    g.rect(0, baseline, this.width, this.height - baseline).fill({
      color: SEA_LIGHT,
      alpha: 0.12,
    })
    g.moveTo(0, baseline)
      .lineTo(this.width, baseline)
      .stroke({ width: LINE.fine, color: SEA_DEEP, alpha: 0.4 })
  }

  private drawBoat(): void {
    const g = this.drawing
    g.clear()

    const cx = this.width * 0.44
    const cy = this.height * 0.44
    const len = this.width * 0.52
    const depth = this.height * 0.2

    // The hull, in profile: the sheer line, the keel, the stem and the stern.
    g.moveTo(cx - len * 0.5, cy)
      .bezierCurveTo(
        cx - len * 0.3,
        cy - depth * 0.15,
        cx + len * 0.2,
        cy - depth * 0.22,
        cx + len * 0.46,
        cy - depth * 0.5,
      )
      .lineTo(cx + len * 0.5, cy - depth * 0.46)
      .lineTo(cx + len * 0.46, cy - depth * 0.34)
      .bezierCurveTo(
        cx + len * 0.2,
        cy + depth * 0.36,
        cx - len * 0.24,
        cy + depth * 0.34,
        cx - len * 0.48,
        cy + depth * 0.06,
      )
      .closePath()
      .fill({ color: TIMBER_LIGHT, alpha: 0.55 })
      .stroke({ width: LINE.heavy, color: INK, alpha: 0.9 })

    // The wale, the line of the rubbing strake.
    g.moveTo(cx - len * 0.46, cy - depth * 0.04)
      .bezierCurveTo(
        cx - len * 0.1,
        cy - depth * 0.12,
        cx + len * 0.24,
        cy - depth * 0.14,
        cx + len * 0.47,
        cy - depth * 0.36,
      )
      .stroke({ width: LINE.medium, color: TERRA_DEEP, alpha: 0.85 })

    // The waterline, dashed.
    const dash = len * 0.03
    for (let x = cx - len * 0.4; x < cx + len * 0.44; x += dash * 2) {
      g.moveTo(x, cy + depth * 0.12)
        .lineTo(Math.min(x + dash, cx + len * 0.44), cy + depth * 0.12)
        .stroke({ width: LINE.hair, color: SEA_DEEP, alpha: 0.6 })
    }

    // The frames, drawn through as in a construction plan.
    for (let i = 0; i < 9; i++) {
      const t = i / 9
      const x = cx - len * 0.42 + len * 0.84 * t
      const sheer = cy - depth * 0.08 - t * depth * 0.28
      const keel = cy + depth * 0.3 - Math.abs(t - 0.35) * depth * 0.34
      g.moveTo(x, sheer)
        .quadraticCurveTo(x + len * 0.02, (sheer + keel) * 0.5, x, keel)
        .stroke({ width: LINE.hair, color: INK, alpha: 0.35 })
    }

    // The keel and the stem.
    g.moveTo(cx - len * 0.42, cy + depth * 0.3)
      .lineTo(cx + len * 0.44, cy + depth * 0.1)
      .stroke({ width: LINE.medium, color: INK, alpha: 0.8 })
    g.moveTo(cx + len * 0.46, cy - depth * 0.5)
      .lineTo(cx + len * 0.44, cy + depth * 0.1)
      .stroke({ width: LINE.medium, color: INK, alpha: 0.8 })

    // The rig: the mast, raked aft, with the lug sail set.
    const mastX = cx + len * 0.02
    const mastTop = cy - depth * 2.1
    g.moveTo(mastX, cy - depth * 0.1)
      .lineTo(mastX + len * 0.06, mastTop)
      .stroke({ width: LINE.heavy, color: TIMBER_DEEP, alpha: 0.95 })

    // The yard, at the head of the sail.
    g.moveTo(mastX + len * 0.02, mastTop + depth * 0.1)
      .lineTo(mastX + len * 0.26, mastTop + depth * 0.3)
      .stroke({ width: LINE.medium, color: TIMBER_DEEP, alpha: 0.95 })

    // The sail, bellying out to the left.
    g.moveTo(mastX + len * 0.02, mastTop + depth * 0.12)
      .bezierCurveTo(
        mastX - len * 0.16,
        mastTop + depth * 0.5,
        mastX - len * 0.1,
        mastTop + depth * 1.1,
        mastX + len * 0.02,
        cy - depth * 0.42,
      )
      .lineTo(mastX + len * 0.02, mastTop + depth * 0.12)
      .closePath()
      .fill({ color: CANVAS, alpha: 0.55 })
      .stroke({ width: LINE.medium, color: INK, alpha: 0.75 })

    // The seam lines of the sail.
    for (let i = 1; i < 4; i++) {
      const t = i / 4
      g.moveTo(mastX + len * 0.02, mastTop + depth * (0.12 + t * 0.3))
        .bezierCurveTo(
          mastX - len * 0.12 * (1 - t * 0.4),
          mastTop + depth * (0.5 + t * 0.3),
          mastX - len * 0.08 * (1 - t * 0.4),
          mastTop + depth * (0.8 + t * 0.2),
          mastX + len * 0.02,
          mastTop + depth * (0.12 + t * 1.05),
        )
        .stroke({ width: LINE.hair, color: INK, alpha: 0.3 })
    }

    // The boom and the sheet.
    g.moveTo(mastX + len * 0.02, cy - depth * 0.42)
      .lineTo(mastX - len * 0.2, cy - depth * 0.28)
      .stroke({ width: LINE.medium, color: TIMBER_DEEP, alpha: 0.9 })
    g.moveTo(mastX - len * 0.2, cy - depth * 0.28)
      .lineTo(cx - len * 0.36, cy - depth * 0.02)
      .stroke({ width: LINE.hair, color: INK, alpha: 0.6 })

    // The dimension line along the bottom: the length overall.
    const dimY = this.height * 0.86
    const dimX0 = cx - len * 0.5
    const dimX1 = cx + len * 0.5
    g.moveTo(dimX0, dimY).lineTo(dimX1, dimY).stroke({ width: LINE.fine, color: INK, alpha: 0.6 })
    for (const x of [dimX0, dimX1]) {
      g.moveTo(x, dimY - this.height * 0.02)
        .lineTo(x, dimY + this.height * 0.02)
        .stroke({ width: LINE.fine, color: INK, alpha: 0.6 })
    }
    g.moveTo(dimX0 + 6, dimY)
      .lineTo(dimX0 + 18, dimY - 5)
      .lineTo(dimX0 + 18, dimY + 5)
      .closePath()
      .fill({ color: INK, alpha: 0.6 })
    g.moveTo(dimX1 - 6, dimY)
      .lineTo(dimX1 - 18, dimY - 5)
      .lineTo(dimX1 - 18, dimY + 5)
      .closePath()
      .fill({ color: INK, alpha: 0.6 })

    // The scale rule along the very bottom.
    const ruleY = this.height * 0.93
    const ruleX = this.width * 0.08
    const ruleW = this.width * 0.3
    g.moveTo(ruleX, ruleY)
      .lineTo(ruleX + ruleW, ruleY)
      .stroke({ width: LINE.fine, color: INK, alpha: 0.5 })
    for (let i = 0; i <= 10; i++) {
      const x = ruleX + (ruleW / 10) * i
      g.moveTo(x, ruleY)
        .lineTo(x, ruleY + this.height * (i % 5 === 0 ? 0.014 : 0.007))
        .stroke({ width: LINE.hair, color: INK, alpha: 0.5 })
    }

    // The little note in the corner, in a hand.
    const nx = this.width * 0.08
    const ny = this.height * 0.16
    for (let i = 0; i < 5; i++) {
      const w = this.width * (0.1 - i * 0.012)
      g.moveTo(nx, ny + i * this.height * 0.022)
        .lineTo(nx + w, ny + i * this.height * 0.022)
        .stroke({ width: LINE.hair, color: INK, alpha: 0.35 })
    }
  }
}

export { FOAM, PAPER_DEEP, PAPER_SHADE, TERRA, TIMBER, hatch, ink, tapered, wobble }
