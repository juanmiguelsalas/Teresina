/**
 * The village square.
 *
 * Where the boat goes when the day is over: the church with its campanile, the
 * well in the middle, the plane trees, the benches, and the three daily
 * actions of the village — the tavern, the chandler, the notice board —
 * standing round the edge of it.
 *
 * It is drawn at dusk, because the village is where the game ends its days.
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
  MOSS,
  OCHRE,
  PAPER,
  PAPER_DEEP,
  PAPER_SHADE,
  STONE,
  STONE_DEEP,
  TERRA,
  TERRA_DEEP,
  TIMBER_DEEP,
  TIMBER_LIGHT,
  VERDIGRIS,
} from '../palette.js'
import type { Place } from '../place.js'
import { awning, barrel, bellTower, bench, figure, lampPost, tree, window_ } from '../props.js'

export interface VillageOptions {
  random: () => number
}

export class Village implements Place {
  readonly container = new Container()

  private readonly skyBand = new Graphics()
  private readonly ground = new Graphics()
  private readonly buildings = new Graphics()
  private readonly actorLayer = new Container()

  private readonly random: () => number
  private width = 1
  private height = 1
  private time = 0
  private daylight = 0.75
  private weather = 0

  constructor(options: VillageOptions) {
    this.random = options.random
    this.container.addChild(this.skyBand, this.ground, this.buildings, this.actorLayer)
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.drawGround()
    this.drawBuildings()
  }

  setDaylight(t: number): void {
    this.daylight = clamp(t, 0, 1)
    this.drawGround()
    this.drawBuildings()
  }

  setWeather(atmosphere: number): void {
    this.weather = clamp(atmosphere, 0, 1)
    this.drawGround()
  }

  update(dtMs: number): void {
    this.time += dtMs / 1000
  }

  private get dusk(): boolean {
    return this.daylight < 0.3 || this.daylight > 0.8
  }

  private drawGround(): void {
    const g = this.ground
    g.clear()

    const paving = this.dusk ? 0x5a564c : STONE

    // The square, paved, running away from the viewer.
    g.rect(0, this.height * 0.56, this.width, this.height * 0.44).fill({
      color: paving,
      alpha: 0.98,
    })

    // The flags of the paving, in perspective.
    for (let i = 0; i < 12; i++) {
      const t = i / 12
      const y = lerp(this.height * 0.56, this.height * 1.02, t)
      const w = lerp(this.width * 0.05, this.width * 0.11, t)
      for (let x = -w; x < this.width + w; x += w) {
        g.moveTo(x, y)
          .lineTo(x + w * 0.5, y + this.height * 0.06)
          .stroke({ width: LINE.hair, color: INK, alpha: 0.22 })
      }
    }

    // The strip of grass down the middle.
    g.moveTo(this.width * 0.3, this.height * 0.56)
      .lineTo(this.width * 0.7, this.height * 0.56)
      .lineTo(this.width * 0.86, this.height)
      .lineTo(this.width * 0.14, this.height)
      .closePath()
      .fill({ color: this.dusk ? 0x39412f : MOSS, alpha: 0.55 })

    // The shadow of the buildings along the far side.
    g.moveTo(0, this.height * 0.56)
      .lineTo(this.width, this.height * 0.56)
      .lineTo(this.width, this.height * 0.62)
      .lineTo(0, this.height * 0.6)
      .closePath()
      .fill({ color: INK, alpha: 0.16 })
  }

  private drawBuildings(): void {
    const g = this.buildings
    g.clear()

    const wallColour = this.dusk ? 0x4b453a : PAPER
    const roofColour = this.dusk ? 0x3c2c24 : TERRA

    // The row of houses along the far side of the square.
    const houses = [0, 1, 2, 3, 4]
    for (const i of houses) {
      const x = this.width * (i * 0.21 - 0.02)
      const w = this.width * 0.21
      const h = this.height * (0.24 + (i % 2) * 0.04)
      const baseY = this.height * 0.58

      g.rect(x, baseY - h, w, h).fill({ color: wallColour, alpha: 0.98 })
      g.rect(x, baseY - h, w, h).stroke({ width: LINE.medium, color: INK, alpha: 0.72 })
      hatch(g, x, baseY - h, w * 0.22, h, 8, 68, INK, 0.12, LINE.hair)

      // The roof.
      const roofH = h * 0.4
      g.moveTo(x - w * 0.05, baseY - h)
        .lineTo(x + w * 0.5, baseY - h - roofH)
        .lineTo(x + w * 1.05, baseY - h)
        .closePath()
        .fill({ color: roofColour, alpha: 0.95 })
        .stroke({ width: LINE.medium, color: INK, alpha: 0.7 })

      for (let row = 1; row <= 3; row++) {
        const t = row / 4
        const yTop = baseY - h + roofH * (1 - t)
        const half = (w / 2) * t
        g.moveTo(x + w * 0.5 - half, yTop)
          .lineTo(x + w * 0.5 + half, yTop)
          .stroke({ width: LINE.hair, color: INK, alpha: 0.35 })
      }

      // The windows.
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 2; col++) {
          window_(
            g,
            x + w * (0.16 + col * 0.42),
            baseY - h * (0.66 - row * 0.28),
            w * 0.18,
            h * 0.18,
            {
              random: this.random,
              lit: this.dusk && this.random() < 0.55,
            },
          )
        }
      }

      // The chimney.
      g.rect(x + w * 0.68, baseY - h - roofH * 0.55, w * 0.08, roofH * 0.7).fill({
        color: this.dusk ? 0x332721 : TERRA_DEEP,
        alpha: 0.95,
      })
    }

    // The church, with its campanile, at the end of the row.
    const churchX = this.width * 0.78
    const churchW = this.width * 0.2
    const churchH = this.height * 0.36
    const baseY = this.height * 0.58
    g.rect(churchX, baseY - churchH, churchW, churchH).fill({
      color: this.dusk ? 0x494338 : PAPER,
      alpha: 0.99,
    })
    g.rect(churchX, baseY - churchH, churchW, churchH).stroke({
      width: LINE.heavy,
      color: INK,
      alpha: 0.75,
    })
    g.moveTo(churchX - churchW * 0.06, baseY - churchH)
      .lineTo(churchX + churchW * 0.5, baseY - churchH - churchH * 0.22)
      .lineTo(churchX + churchW * 1.06, baseY - churchH)
      .closePath()
      .fill({ color: roofColour, alpha: 0.95 })
      .stroke({ width: LINE.medium, color: INK, alpha: 0.7 })

    // The rose window and the door.
    g.circle(churchX + churchW * 0.5, baseY - churchH * 0.66, churchW * 0.13).fill({
      color: this.dusk ? LAMP : 0x6b7d86,
      alpha: 0.85,
    })
    g.circle(churchX + churchW * 0.5, baseY - churchH * 0.66, churchW * 0.13).stroke({
      width: LINE.medium,
      color: INK,
      alpha: 0.8,
    })
    g.moveTo(churchX + churchW * 0.5, baseY - churchH * 0.79)
      .lineTo(churchX + churchW * 0.5, baseY - churchH * 0.53)
      .stroke({ width: LINE.fine, color: INK, alpha: 0.7 })

    g.moveTo(churchX + churchW * 0.4, baseY)
      .lineTo(churchX + churchW * 0.4, baseY - churchH * 0.26)
      .lineTo(churchX + churchW * 0.6, baseY - churchH * 0.26)
      .lineTo(churchX + churchW * 0.6, baseY)
      .closePath()
      .fill({ color: TIMBER_DEEP, alpha: 0.95 })
      .stroke({ width: LINE.medium, color: INK, alpha: 0.8 })

    bellTower(g, churchX + churchW * 0.86, baseY - churchH * 1.06, churchW * 0.22, churchH * 0.72, {
      random: this.random,
    })
  }

  /** The well, the trees, the lamps and the people. */
  buildSquareFurniture(g: Graphics): void {
    // The well in the middle of the square.
    const wx = this.width * 0.5
    const wy = this.height * 0.82
    const r = this.width * 0.05
    g.ellipse(wx, wy, r, r * 0.4).fill({ color: STONE_DEEP, alpha: 0.95 })
    g.ellipse(wx, wy, r * 0.82, r * 0.3).fill({ color: 0x101c22, alpha: 0.9 })
    g.ellipse(wx, wy, r, r * 0.4).stroke({ width: LINE.medium, color: INK, alpha: 0.85 })
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      g.moveTo(wx + Math.cos(a) * r * 0.86, wy + Math.sin(a) * r * 0.32)
        .lineTo(wx + Math.cos(a) * r, wy + Math.sin(a) * r * 0.4)
        .stroke({ width: LINE.hair, color: INK, alpha: 0.5 })
    }

    // The frame and the bucket.
    g.moveTo(wx - r * 0.7, wy)
      .lineTo(wx - r * 0.7, wy - this.height * 0.11)
      .stroke({ width: 3, color: TIMBER_DEEP, alpha: 0.9 })
    g.moveTo(wx + r * 0.7, wy)
      .lineTo(wx + r * 0.7, wy - this.height * 0.11)
      .stroke({ width: 3, color: TIMBER_DEEP, alpha: 0.9 })
    g.moveTo(wx - r * 0.9, wy - this.height * 0.11)
      .lineTo(wx + r * 0.9, wy - this.height * 0.11)
      .stroke({ width: 3, color: TIMBER_DEEP, alpha: 0.9 })
    g.moveTo(wx, wy - this.height * 0.11)
      .lineTo(wx, wy - this.height * 0.075)
      .stroke({ width: 1.2, color: INK, alpha: 0.8 })
    g.rect(wx - r * 0.18, wy - this.height * 0.075, r * 0.36, this.height * 0.03).fill({
      color: TIMBER_LIGHT,
      alpha: 0.95,
    })

    // The plane trees.
    tree(g, this.width * 0.16, this.height * 0.76, this.height * 0.26, { random: this.random })
    tree(g, this.width * 0.86, this.height * 0.72, this.height * 0.22, { random: this.random })

    // The lamps round the square.
    for (const t of [0.26, 0.62]) {
      lampPost(g, this.width * t, this.height * 0.7, this.height * 0.16, {
        random: this.random,
        lit: this.dusk,
      })
    }

    // The three daily actions, each with its own sign.
    const shops = [
      { x: 0.3, colour: TERRA, label: 'tavern' },
      { x: 0.46, colour: OCHRE, label: 'chandler' },
      { x: 0.62, colour: VERDIGRIS, label: 'notice' },
    ]
    for (const shop of shops) {
      const x = this.width * shop.x
      const y = this.height * 0.66
      awning(
        g,
        x - this.width * 0.05,
        y - this.height * 0.075,
        this.width * 0.1,
        this.height * 0.035,
        {
          random: this.random,
          colour: shop.colour,
        },
      )
      g.moveTo(x - this.width * 0.045, y)
        .lineTo(x - this.width * 0.045, y - this.height * 0.075)
        .stroke({ width: 2.4, color: TIMBER_DEEP, alpha: 0.9 })
      g.moveTo(x + this.width * 0.045, y)
        .lineTo(x + this.width * 0.045, y - this.height * 0.075)
        .stroke({ width: 2.4, color: TIMBER_DEEP, alpha: 0.9 })
    }

    // The people of the village.
    figure(g, this.width * 0.22, this.height * 0.88, this.height * 0.15, {
      random: this.random,
      cloth: CLOTH_RED,
      hat: false,
    })
    figure(g, this.width * 0.72, this.height * 0.9, this.height * 0.16, {
      random: this.random,
      cloth: CLOTH_BLUE,
      hat: true,
      carrying: 'basket',
    })
    figure(g, this.width * 0.58, this.height * 0.94, this.height * 0.13, {
      random: this.random,
      cloth: CLOTH_GREY,
      hat: false,
      facing: -1,
    })

    // The bench, and the barrel outside the tavern.
    bench(g, this.width * 0.36, this.height * 0.92, this.width * 0.1, { random: this.random })
    barrel(g, this.width * 0.24, this.height * 0.78, this.width * 0.035, this.height * 0.07, {
      random: this.random,
    })
  }
}

export { PAPER, PAPER_DEEP, PAPER_SHADE, FOAM, VERDIGRIS, tapered }
