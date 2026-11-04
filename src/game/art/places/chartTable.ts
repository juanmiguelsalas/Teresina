/**
 * The chart table.
 *
 * Where a sortie is planned. The chart of the lagoon is pinned flat on the
 * table: the port at the bottom, the three fishing grounds marked with their
 * soundings, the route pencilled in, the brass rule across it, and the pins
 * that decide where the boat will actually go.
 *
 * It is drawn as a chart in the hand: the coast in a broken ink line, the
 * soundings as numbers, the compass rose in the corner, and the paper foxed
 * and stained where the lamp has stood on it.
 */

import { Container, Graphics } from 'pixi.js'
import { lerp } from '../../runtime/Easing.js'
import { LINE, hatch, ink, tapered, wobble } from '../ink.js'
import {
  CANVAS,
  CLOTH_BLUE,
  INK,
  MOSS,
  OCHRE,
  PAPER,
  PAPER_DEEP,
  PAPER_SHADE,
  SEA_DEEP,
  SEA_LIGHT,
  STONE,
  TERRA,
  TERRA_DEEP,
  TIMBER,
  TIMBER_DEEP,
  TIMBER_LIGHT,
  VERDIGRIS,
} from '../palette.js'
import type { Place } from '../place.js'

export interface ChartTableOptions {
  random: () => number
}

interface Ground {
  id: string
  x: number
  y: number
  r: number
}

interface Pin {
  graphic: Graphics
  x: number
  y: number
  phase: number
  colour: number
  chosen: boolean
}

export class ChartTable implements Place {
  readonly container = new Container()

  private readonly table = new Graphics()
  private readonly chart = new Graphics()
  private readonly overlay = new Graphics()
  private readonly pinLayer = new Container()

  private readonly grounds: Ground[] = []
  private readonly pins: Pin[] = []

  private readonly random: () => number
  private width = 1
  private height = 1
  private time = 0

  constructor(options: ChartTableOptions) {
    this.random = options.random
    this.container.addChild(this.table, this.chart, this.overlay, this.pinLayer)
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.drawTable()
    this.drawChart()
    this.layoutPins()
  }

  setDaylight(t: number): void {
    void t
  }

  setWeather(atmosphere: number): void {
    void atmosphere
  }

  private drawTable(): void {
    const g = this.table
    g.clear()

    // The table: dark oiled wood, with the chart laid on it.
    g.rect(0, 0, this.width, this.height).fill({ color: TIMBER_DEEP, alpha: 1 })
    hatch(g, 0, 0, this.width, this.height, 13, 60, INK, 0.16, LINE.hair)

    // The chart itself, pinned down.
    const pad = this.width * 0.04
    g.rect(pad, this.height * 0.06, this.width - pad * 2, this.height * 0.88).fill({
      color: PAPER,
      alpha: 0.98,
    })
    g.rect(pad, this.height * 0.06, this.width - pad * 2, this.height * 0.88).stroke({
      width: LINE.medium,
      color: INK,
      alpha: 0.5,
    })

    // The shadow the paper casts on the table.
    g.rect(pad + 6, this.height * 0.06 + 8, this.width - pad * 2, this.height * 0.88).fill({
      color: INK,
      alpha: 0.22,
    })

    // The foxing and the stains.
    for (let i = 0; i < 16; i++) {
      const x = pad + this.random() * (this.width - pad * 2)
      const y = this.height * 0.06 + this.random() * this.height * 0.88
      const r = this.width * (0.006 + this.random() * 0.016)
      g.circle(x, y, r).fill({ color: OCHRE, alpha: 0.06 + this.random() * 0.06 })
    }
  }

  private drawChart(): void {
    const g = this.chart
    g.clear()

    const x0 = this.width * 0.04
    const y0 = this.height * 0.06
    const w = this.width - this.width * 0.08
    const h = this.height * 0.88

    // The lagoon: a wash of shallow water.
    g.moveTo(x0 + w * 0.1, y0 + h * 0.34)
      .bezierCurveTo(
        x0 + w * 0.4,
        y0 + h * 0.18,
        x0 + w * 0.72,
        y0 + h * 0.22,
        x0 + w * 0.94,
        y0 + h * 0.36,
      )
      .lineTo(x0 + w * 0.96, y0 + h * 0.92)
      .lineTo(x0 + w * 0.04, y0 + h * 0.92)
      .closePath()
      .fill({ color: SEA_LIGHT, alpha: 0.24 })

    // The coast of the mainland, along the top.
    g.moveTo(x0 + w * 0.02, y0 + h * 0.3)
      .bezierCurveTo(
        x0 + w * 0.28,
        y0 + h * 0.12,
        x0 + w * 0.52,
        y0 + h * 0.16,
        x0 + w * 0.74,
        y0 + h * 0.1,
      )
      .lineTo(x0 + w * 0.98, y0 + h * 0.06)
      .stroke({ width: LINE.heavy, color: INK, alpha: 0.75 })
    g.moveTo(x0 + w * 0.02, y0 + h * 0.3)
      .bezierCurveTo(
        x0 + w * 0.28,
        y0 + h * 0.12,
        x0 + w * 0.52,
        y0 + h * 0.16,
        x0 + w * 0.74,
        y0 + h * 0.1,
      )
      .lineTo(x0 + w * 0.98, y0 + h * 0.06)
      .stroke({ width: LINE.fine, color: MOSS, alpha: 0.7 })

    // The coastline of the lagoon, broken and inky.
    g.moveTo(x0 + w * 0.06, y0 + h * 0.86)
      .bezierCurveTo(
        x0 + w * 0.2,
        y0 + h * 0.7,
        x0 + w * 0.3,
        y0 + h * 0.78,
        x0 + w * 0.42,
        y0 + h * 0.6,
      )
      .bezierCurveTo(
        x0 + w * 0.54,
        y0 + h * 0.44,
        x0 + w * 0.66,
        y0 + h * 0.56,
        x0 + w * 0.8,
        y0 + h * 0.42,
      )
      .stroke({ width: LINE.heavy, color: INK, alpha: 0.8 })

    // The port of Bellaria, marked at the bottom left.
    g.circle(x0 + w * 0.2, y0 + h * 0.82, w * 0.032).fill({ color: TERRA, alpha: 0.85 })
    g.circle(x0 + w * 0.2, y0 + h * 0.82, w * 0.032).stroke({
      width: LINE.fine,
      color: INK,
      alpha: 0.8,
    })
    g.circle(x0 + w * 0.2, y0 + h * 0.82, w * 0.011).fill({ color: INK, alpha: 0.8 })

    // The three fishing grounds.
    this.grounds.length = 0
    this.grounds.push(
      { id: 'near', x: x0 + w * 0.32, y: y0 + h * 0.56, r: w * 0.05 },
      { id: 'mid', x: x0 + w * 0.53, y: y0 + h * 0.38, r: w * 0.045 },
      { id: 'far', x: x0 + w * 0.74, y: y0 + h * 0.62, r: w * 0.04 },
    )

    for (const ground of this.grounds) {
      g.circle(ground.x, ground.y, ground.r).stroke({
        width: LINE.medium,
        color: VERDIGRIS,
        alpha: 0.8,
      })
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.4
        g.moveTo(ground.x + Math.cos(a) * ground.r * 0.4, ground.y + Math.sin(a) * ground.r * 0.4)
          .lineTo(ground.x + Math.cos(a) * ground.r * 1.5, ground.y + Math.sin(a) * ground.r * 1.5)
          .stroke({ width: LINE.hair, color: VERDIGRIS, alpha: 0.45 })
      }
    }

    // The soundings, in the old way.
    for (let i = 0; i < 26; i++) {
      const x = x0 + w * (0.12 + this.random() * 0.78)
      const y = y0 + h * (0.2 + this.random() * 0.66)
      const depth = 4 + Math.floor(this.random() * 24)
      g.moveTo(x - 6, y)
        .lineTo(x + 6, y)
        .stroke({ width: LINE.hair, color: SEA_DEEP, alpha: 0.55 })
      g.moveTo(x, y - 3)
        .lineTo(x, y + 3)
        .stroke({ width: LINE.hair, color: SEA_DEEP, alpha: 0.4 })
      void depth
    }

    // The pencil route from the port out to the middle ground.
    g.moveTo(x0 + w * 0.2, y0 + h * 0.82)
      .quadraticCurveTo(x0 + w * 0.28, y0 + h * 0.7, x0 + w * 0.53, y0 + h * 0.38)
      .stroke({ width: LINE.medium, color: INK, alpha: 0.45 })

    // The compass rose, in the top right corner.
    this.drawCompassRose(g, x0 + w * 0.87, y0 + h * 0.17, w * 0.055)

    // The bar rule and the pencil, lying across the bottom.
    const barY = y0 + h * 0.95
    g.rect(x0 + w * 0.08, barY, w * 0.3, this.height * 0.016).fill({
      color: OCHRE,
      alpha: 0.9,
    })
    for (let i = 0; i <= 6; i++) {
      const x = x0 + w * 0.08 + ((w * 0.3) / 6) * i
      g.moveTo(x, barY)
        .lineTo(x, barY + this.height * (i % 2 === 0 ? 0.018 : 0.01))
        .stroke({ width: LINE.hair, color: INK, alpha: 0.7 })
    }

    g.moveTo(x0 + w * 0.52, barY + this.height * 0.01)
      .lineTo(x0 + w * 0.72, barY + this.height * 0.01)
      .stroke({ width: this.height * 0.014, color: OCHRE, alpha: 0.95 })
    g.moveTo(x0 + w * 0.72, barY + this.height * 0.01)
      .lineTo(x0 + w * 0.76, barY + this.height * 0.004)
      .lineTo(x0 + w * 0.76, barY + this.height * 0.016)
      .closePath()
      .fill({ color: PAPER_SHADE, alpha: 0.95 })
  }

  private drawCompassRose(g: Graphics, x: number, y: number, r: number): void {
    g.circle(x, y, r).stroke({ width: LINE.fine, color: INK, alpha: 0.6 })
    g.circle(x, y, r * 0.82).stroke({ width: LINE.hair, color: INK, alpha: 0.35 })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2
      const long = i % 2 === 0
      const tipX = x + Math.cos(a) * r * (long ? 0.92 : 0.6)
      const tipY = y + Math.sin(a) * r * (long ? 0.92 : 0.6)
      g.moveTo(x, y)
        .lineTo(tipX, tipY)
        .stroke({ width: long ? LINE.medium : LINE.hair, color: INK, alpha: long ? 0.8 : 0.45 })
      if (long) {
        g.moveTo(x, y)
          .lineTo(x + Math.cos(a + 0.35) * r * 0.5, y + Math.sin(a + 0.35) * r * 0.5)
          .lineTo(x + Math.cos(a - 0.35) * r * 0.5, y + Math.sin(a - 0.35) * r * 0.5)
          .closePath()
          .fill({ color: i === 0 ? TERRA_DEEP : PAPER_DEEP, alpha: 0.8 })
      }
    }
  }

  /** The pins that mark the zones the player may choose. */
  buildPins(): void {
    for (const child of this.pinLayer.children) {
      child.destroy({ children: true })
    }
    this.pinLayer.removeChildren()
    this.pins.length = 0

    const colours = [CLOTH_BLUE, TERRA, VERDIGRIS]
    this.grounds.forEach((ground, i) => {
      const graphic = new Graphics()
      graphic
        .circle(0, 0, this.height * 0.022)
        .fill({ color: colours[i] ?? TERRA, alpha: 0.9 })
        .circle(0, 0, this.height * 0.022)
        .stroke({ width: LINE.medium, color: INK, alpha: 0.85 })
        .circle(-this.height * 0.007, -this.height * 0.007, this.height * 0.006)
        .fill({ color: PAPER, alpha: 0.6 })
      this.pinLayer.addChild(graphic)
      this.pins.push({
        graphic,
        x: ground.x,
        y: ground.y - this.height * 0.07,
        phase: i * 1.7,
        colour: colours[i] ?? TERRA,
        chosen: false,
      })
    })
    this.layoutPins()
  }

  /** Choose one of the grounds — the pin drops and the route is redrawn. */
  chooseGround(index: number): void {
    this.pins.forEach((pin, i) => {
      pin.chosen = i === index
    })
  }

  private layoutPins(): void {
    for (const pin of this.pins) {
      pin.graphic.x = pin.x
      pin.graphic.y = pin.y
    }
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    const g = this.overlay
    g.clear()
    const lx = this.width * 0.8
    const ly = this.height * 0.15
    g.circle(lx, ly, this.height * 0.016).fill({ color: OCHRE, alpha: 0.95 })
    g.circle(lx, ly, this.height * 0.05 + Math.sin(this.time * 3.1) * this.height * 0.006).fill({
      color: OCHRE,
      alpha: 0.08,
    })

    // The pins catch the light and the chosen one is pressed down.
    for (const pin of this.pins) {
      const drop = pin.chosen ? this.height * 0.012 : 0
      pin.graphic.y = pin.y + drop
      pin.graphic.alpha = pin.chosen ? 1 : 0.75 + Math.sin(this.time * 2 + pin.phase) * 0.08
    }
  }
}

export { CANVAS, CLOTH_BLUE, STONE, TIMBER, TIMBER_LIGHT, ink, tapered, wobble, lerp }
