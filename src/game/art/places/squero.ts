/**
 * The squero.
 *
 * The boatyard of Bellaria: a shed with a slipway running down into the
 * canal, a hull on the stocks under repair, the timber stacked along the
 * wall, the caulking benches and the tools, and — from the second era — the
 * engine waiting to be fitted.
 *
 * The place is a working one. Everything in it has been used: the sawdust is
 * on the floor, the caulking irons are in a bucket, the ladder is leaning
 * where somebody left it.
 */

import { Container, Graphics } from 'pixi.js'
import { clamp, lerp } from '../../runtime/Easing.js'
import { LINE, hatch } from '../ink.js'
import {
  CANVAS,
  CLOTH_BLUE,
  CLOTH_GREY,
  FOAM,
  INK,
  IRON,
  LAMP,
  OCHRE,
  PAPER,
  PAPER_DEEP,
  RUST,
  STONE,
  STONE_SHADE,
  TERRA,
  TIMBER,
  TIMBER_DEEP,
  TIMBER_LIGHT,
} from '../palette.js'
import type { Place } from '../place.js'
import { barrel, crate, figure, net, plank, ropeCoil, window_ } from '../props.js'

interface Hammer {
  graphic: Graphics
  x: number
  y: number
  phase: number
}

export interface SqueroOptions {
  random: () => number
  /** True from the second era, when the boat has an engine. */
  hasEngine?: boolean
}

export class Squero implements Place {
  readonly container = new Container()

  private readonly shed = new Graphics()
  private readonly floor = new Graphics()
  private readonly hullLayer = new Container()
  private readonly propLayer = new Container()
  private readonly actorLayer = new Container()

  private readonly hammers: Hammer[] = []
  private readonly random: () => number
  private readonly hasEngine: boolean

  private width = 1
  private height = 1
  private time = 0
  private daylight = 0.5
  private weather = 0

  constructor(options: SqueroOptions) {
    this.random = options.random
    this.hasEngine = options.hasEngine ?? false

    this.container.addChild(this.shed, this.floor, this.hullLayer, this.propLayer, this.actorLayer)
    this.buildHull()
    this.buildHammers()
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.drawShed()
    this.drawFloor()
    this.layoutHull()
  }

  setDaylight(t: number): void {
    this.daylight = clamp(t, 0, 1)
    this.drawShed()
    this.drawFloor()
  }

  setWeather(atmosphere: number): void {
    this.weather = clamp(atmosphere, 0, 1)
    this.drawFloor()
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    // The hammers: a man caulking the seams, three strokes and a pause.
    for (const hammer of this.hammers) {
      const t = (this.time * 2.4 + hammer.phase) % 1
      const strike = t < 0.12 ? Math.sin((t / 0.12) * Math.PI) : 0
      hammer.graphic.y = hammer.y - strike * 9
      hammer.graphic.rotation = -0.5 + strike * 0.8
    }
  }

  private get lit(): boolean {
    return this.daylight < 0.22 || this.daylight > 0.84
  }

  private drawShed(): void {
    const g = this.shed
    g.clear()

    const back = this.lit ? 0x363029 : PAPER_DEEP

    // The back wall of the shed.
    g.rect(0, 0, this.width, this.height * 0.72).fill({ color: back, alpha: 0.98 })
    hatch(
      g,
      0,
      0,
      this.width,
      this.height * 0.72,
      10,
      70,
      INK,
      0.12,
      LINE.hair,
    )

    // The roof beams, running away from the viewer.
    for (let i = 0; i < 7; i++) {
      const t = i / 7
      const y = lerp(this.height * 0.04, this.height * 0.3, t)
      const w = lerp(this.width * 0.5, this.width * 0.9, t)
      g.moveTo(this.width * 0.5 - w * 0.5, y)
        .lineTo(this.width * 0.5 + w * 0.5, y)
        .stroke({ width: lerp(4, 9, t), color: TIMBER_DEEP, alpha: 0.9 })
    }

    // The roof itself, and the light coming through the gap at the ridge.
    g.moveTo(0, this.height * 0.1)
      .lineTo(this.width * 0.5, 0)
      .lineTo(this.width, this.height * 0.1)
      .lineTo(this.width, 0)
      .lineTo(0, 0)
      .closePath()
      .fill({ color: TIMBER_DEEP, alpha: 0.95 })

    // The windows along the side, and the lamps hanging under the beams.
    for (let i = 0; i < 3; i++) {
      const x = this.width * (0.06 + i * 0.31)
      window_(g, x, this.height * 0.34, this.width * 0.1, this.height * 0.14, {
        random: this.random,
        lit: this.lit,
      })
    }

    for (let i = 0; i < 3; i++) {
      const x = this.width * (0.2 + i * 0.3)
      const y = this.height * 0.26
      g.moveTo(x, y - this.height * 0.05)
        .lineTo(x, y)
        .stroke({ width: 1.6, color: INK, alpha: 0.8 })
      g.circle(x, y + this.height * 0.012, this.height * 0.018).fill({
        color: this.lit ? LAMP : PAPER_DEEP,
        alpha: this.lit ? 0.95 : 0.85,
      })
      if (this.lit) {
        g.circle(x, y + this.height * 0.012, this.height * 0.075).fill({
          color: LAMP,
          alpha: 0.07 + Math.sin(this.time * 1.8 + i) * 0.015,
        })
      }
    }

    // The big door at the end, open on the canal.
    g.rect(this.width * 0.62, this.height * 0.36, this.width * 0.3, this.height * 0.36).fill({
      color: this.lit ? 0x1e2a30 : 0x8ea9b4,
      alpha: 0.95,
    })
    g.rect(this.width * 0.62, this.height * 0.36, this.width * 0.3, this.height * 0.36).stroke({
      width: LINE.heavy,
      color: INK,
      alpha: 0.8,
    })
    for (let i = 0; i < 6; i++) {
      const x = this.width * 0.62 + (this.width * 0.3 / 6) * (i + 0.5)
      g.moveTo(x, this.height * 0.36)
        .lineTo(x, this.height * 0.72)
        .stroke({ width: LINE.hair, color: INK, alpha: 0.3 })
    }
  }

  private drawFloor(): void {
    const g = this.floor
    g.clear()

    const floorColour = this.lit ? 0x30291f : TIMBER

    g.rect(0, this.height * 0.72, this.width, this.height * 0.28).fill({
      color: floorColour,
      alpha: 0.98,
    })

    // The boards of the floor, running away.
    for (let i = 0; i < 14; i++) {
      const t = i / 14
      const y = lerp(this.height * 0.72, this.height * 1.02, t)
      const w = lerp(this.width * 0.03, this.width * 0.09, t)
      for (let x = -w; x < this.width + w; x += w) {
        g.moveTo(x, y)
          .lineTo(x + w * 0.4, y + this.height * 0.04)
          .stroke({ width: LINE.hair, color: TIMBER_DEEP, alpha: 0.4 })
      }
    }

    // The sawdust and the shavings.
    for (let i = 0; i < 90; i++) {
      const x = this.random() * this.width
      const y = this.height * (0.74 + this.random() * 0.26)
      g.ellipse(x, y, 1.4 + this.random() * 2, 0.8 + this.random() * 1).fill({
        color: PAPER,
        alpha: 0.25,
      })
    }

    // The light from the open door, on the floor.
    g.moveTo(this.width * 0.62, this.height * 0.72)
      .lineTo(this.width * 0.92, this.height * 0.72)
      .lineTo(this.width * 1.02, this.height)
      .lineTo(this.width * 0.48, this.height)
      .closePath()
      .fill({ color: FOAM, alpha: this.lit ? 0.05 : 0.16 })
  }

  private buildHull(): void {
    const container = new Container()
    const g = new Graphics()

    // The hull on the stocks: the Teresina herself, upside down and open.
    g.moveTo(-190, -34)
      .bezierCurveTo(-140, 34, 60, 46, 170, 6)
      .lineTo(196, -22)
      .bezierCurveTo(120, 14, -60, 6, -172, -58)
      .closePath()
      .fill({ color: TIMBER, alpha: 0.96 })
      .stroke({ width: LINE.heavy, color: INK, alpha: 0.9 })

    // The frames inside her.
    for (let i = -6; i <= 6; i++) {
      const x = i * 26
      g.moveTo(x, -28 + Math.abs(i) * -1.4)
        .quadraticCurveTo(x + 4, 6, x, 30 - Math.abs(i) * 2)
        .stroke({ width: LINE.fine, color: TIMBER_DEEP, alpha: 0.6 })
    }

    // The keel and the garboard.
    g.moveTo(-172, -58)
      .quadraticCurveTo(0, -30, 196, -22)
      .stroke({ width: LINE.heavy, color: TIMBER_DEEP, alpha: 0.9 })

    // The caulking: the black seam between the planks.
    g.moveTo(-168, -54)
      .quadraticCurveTo(0, -26, 192, -19)
      .stroke({ width: LINE.medium, color: INK, alpha: 0.65 })

    container.addChild(g)
    this.hullLayer.addChild(container)
    this.hull = container
  }

  private hull!: Container

  private layoutHull(): void {
    this.hull.x = this.width * 0.42
    this.hull.y = this.height * 0.79
    this.hull.scale.set(Math.min(this.width / 1100, this.height / 620))
  }

  private buildHammers(): void {
    for (let i = 0; i < 2; i++) {
      const graphic = new Graphics()
      graphic
        .moveTo(0, 0)
        .lineTo(0, 22)
        .stroke({ width: 3, color: TIMBER_LIGHT, alpha: 0.95 })
        .rect(-7, 20, 14, 8)
        .fill({ color: IRON, alpha: 0.95 })
      this.actorLayer.addChild(graphic)
      this.hammers.push({
        graphic,
        x: this.width * (0.34 + i * 0.12),
        y: this.height * 0.62,
        phase: i * 0.5,
      })
    }
  }

  /** The caulking bench and the men at work. */
  buildWorkshop(g: Graphics): void {
    // The bench.
    plank(g, this.width * 0.05, this.height * 0.78, this.width * 0.2, this.height * 0.035, {
      random: this.random,
    })
    g.moveTo(this.width * 0.07, this.height * 0.815)
      .lineTo(this.width * 0.065, this.height * 0.92)
      .stroke({ width: 4, color: TIMBER_DEEP, alpha: 0.9 })
    g.moveTo(this.width * 0.23, this.height * 0.815)
      .lineTo(this.width * 0.235, this.height * 0.92)
      .stroke({ width: 4, color: TIMBER_DEEP, alpha: 0.9 })

    // The caulking irons in their bucket.
    g.rect(this.width * 0.17, this.height * 0.71, this.width * 0.022, this.height * 0.03).fill({
      color: IRON,
      alpha: 0.9,
    })
    for (let i = 0; i < 3; i++) {
      g.moveTo(this.width * (0.172 + i * 0.005), this.height * 0.71)
        .lineTo(this.width * (0.168 + i * 0.008), this.height * 0.66)
        .stroke({ width: 2, color: RUST, alpha: 0.9 })
    }

    // The man caulking, under the hull.
    figure(g, this.width * 0.4, this.height * 0.86, this.height * 0.17, {
      random: this.random,
      cloth: CLOTH_BLUE,
      hat: true,
      facing: -1,
    })

    // The master, watching.
    figure(g, this.width * 0.64, this.height * 0.9, this.height * 0.18, {
      random: this.random,
      cloth: CLOTH_GREY,
      hat: false,
      carrying: 'none',
      facing: -1,
    })
  }

  /** The timber, the nets and the barrels stacked along the wall. */
  buildStores(g: Graphics): void {
    // The stacks of plank.
    for (let i = 0; i < 5; i++) {
      const y = this.height * (0.62 + i * 0.028)
      plank(g, this.width * 0.03, y, this.width * 0.24, this.height * 0.024, {
        random: this.random,
        colour: i % 2 === 0 ? TIMBER_LIGHT : TIMBER,
      })
    }

    // The barrels.
    barrel(g, this.width * 0.3, this.height * 0.76, this.width * 0.05, this.height * 0.1, {
      random: this.random,
    })
    barrel(g, this.width * 0.36, this.height * 0.78, this.width * 0.045, this.height * 0.09, {
      random: this.random,
    })

    // The coil of rope.
    ropeCoil(g, this.width * 0.46, this.height * 0.88, this.width * 0.035, {
      random: this.random,
    })

    // The net thrown over the trestle.
    net(g, this.width * 0.52, this.height * 0.6, this.width * 0.11, this.height * 0.16, {
      random: this.random,
    })
  }

  /** The engine, from the second era. */
  buildEngine(g: Graphics): void {
    if (!this.hasEngine) return

    const x = this.width * 0.72
    const y = this.height * 0.86
    const w = this.width * 0.16
    const h = this.height * 0.16

    g.rect(x, y - h, w, h).fill({ color: IRON, alpha: 0.95 })
    g.rect(x, y - h, w, h).stroke({ width: LINE.medium, color: INK, alpha: 0.85 })
    g.rect(x + w * 0.1, y - h * 1.2, w * 0.3, h * 0.22).fill({ color: RUST, alpha: 0.9 })
    g.circle(x + w * 0.25, y - h * 0.45, h * 0.22).stroke({
      width: LINE.medium,
      color: INK,
      alpha: 0.7,
    })
    for (let i = 0; i < 4; i++) {
      g.moveTo(x + w * 0.68, y - h * 0.9 + i * h * 0.18)
        .lineTo(x + w * 0.92, y - h * 0.9 + i * h * 0.18)
        .stroke({ width: LINE.hair, color: INK, alpha: 0.5 })
    }
  }
}

export { CANVAS, OCHRE, PAPER, STONE, STONE_SHADE, TERRA, TIMBER_LIGHT, crate }
