/**
 * The net loft.
 *
 * Where the family ends the day: a long room with the nets hanging from the
 * rafters, cork floats on a shelf, the ledger on the table, and the lamps
 * burning low. It is the quietest place in the game and the one the campaign
 * is really about — the debts are settled here, in person, over a table.
 */

import { Container, Graphics } from 'pixi.js'
import { clamp, lerp } from '../../runtime/Easing.js'
import { LINE, hatch, tapered } from '../ink.js'
import {
  CANVAS,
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
  STONE,
  TIMBER,
  TIMBER_DEEP,
  TIMBER_LIGHT,
} from '../palette.js'
import type { Place } from '../place.js'
import { barrel, crate, figure, net, window_ } from '../props.js'

export interface NetLoftOptions {
  random: () => number
}

export class NetLoft implements Place {
  readonly container = new Container()

  private readonly room = new Graphics()
  private readonly hanging = new Container()
  private readonly furniture = new Graphics()
  private readonly people = new Container()

  private readonly random: () => number
  private width = 1
  private height = 1
  private time = 0
  private daylight = 0.9

  constructor(options: NetLoftOptions) {
    this.random = options.random
    this.container.addChild(this.room, this.hanging, this.furniture, this.people)
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.drawRoom()
    this.layoutHanging()
  }

  setDaylight(t: number): void {
    this.daylight = clamp(t, 0, 1)
    this.drawRoom()
  }

  setWeather(atmosphere: number): void {
    void atmosphere
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    // The nets sway on their hooks.
    for (const child of this.hanging.children) {
      if (child instanceof Graphics) {
        child.rotation = Math.sin(this.time * 0.7 + child.x * 0.01) * 0.012
      }
    }
  }

  private drawRoom(): void {
    const g = this.room
    g.clear()

    const wall = this.daylight > 0.45 ? PAPER_DEEP : 0x3d352b

    // The walls, and the floor.
    g.rect(0, 0, this.width, this.height * 0.76).fill({ color: wall, alpha: 0.99 })
    g.rect(0, this.height * 0.76, this.width, this.height * 0.24).fill({
      color: TIMBER,
      alpha: 0.98,
    })
    hatch(g, 0, 0, this.width, this.height * 0.76, 11, 74, INK, 0.1, LINE.hair)

    // The rafters.
    for (let i = 0; i < 5; i++) {
      const x = (this.width / 5) * i + this.width * 0.05
      g.moveTo(x, 0)
        .lineTo(x, this.height * 0.16)
        .stroke({ width: 6, color: TIMBER_DEEP, alpha: 0.92 })
    }
    g.rect(0, this.height * 0.14, this.width, this.height * 0.035).fill({
      color: TIMBER_DEEP,
      alpha: 0.95,
    })
    g.rect(0, this.height * 0.14, this.width, this.height * 0.035).stroke({
      width: LINE.fine,
      color: INK,
      alpha: 0.7,
    })

    // The window, and the lamps.
    window_(g, this.width * 0.08, this.height * 0.3, this.width * 0.14, this.height * 0.18, {
      random: this.random,
      lit: this.daylight <= 0.45,
    })

    for (let i = 0; i < 2; i++) {
      const x = this.width * (0.42 + i * 0.32)
      const y = this.height * 0.2
      g.moveTo(x, y)
        .lineTo(x, y + this.height * 0.04)
        .stroke({ width: 1.6, color: INK, alpha: 0.8 })
      g.circle(x, y + this.height * 0.055, this.height * 0.016).fill({
        color: LAMP,
        alpha: 0.95,
      })
      g.circle(x, y + this.height * 0.055, this.height * 0.07).fill({
        color: LAMP,
        alpha: 0.07 + Math.sin(this.time * 1.9 + i * 1.3) * 0.015,
      })
    }

    // The shelf of cork floats.
    g.rect(this.width * 0.62, this.height * 0.34, this.width * 0.3, this.height * 0.02).fill({
      color: TIMBER_LIGHT,
      alpha: 0.95,
    })
    for (let i = 0; i < 11; i++) {
      const x = this.width * (0.64 + i * 0.026)
      const r = this.height * 0.012
      g.circle(x, this.height * 0.33, r).fill({ color: OCHRE, alpha: 0.95 })
      g.circle(x, this.height * 0.33, r).stroke({ width: LINE.hair, color: INK, alpha: 0.6 })
    }
  }

  /** The nets on their hooks, and the table with the ledger on it. */
  buildContents(): void {
    // The nets.
    for (let i = 0; i < 4; i++) {
      const graphic = new Graphics()
      const x = this.width * (0.16 + i * 0.22)
      const y = this.height * 0.17
      net(graphic, x - this.width * 0.07, y, this.width * 0.14, this.height * 0.4, {
        random: this.random,
        colour: MOSS,
        mesh: this.width * 0.014,
      })
      this.hanging.addChild(graphic)
    }

    const g = this.furniture

    // The table.
    const tx = this.width * 0.3
    const ty = this.height * 0.82
    g.rect(tx, ty - this.height * 0.02, this.width * 0.4, this.height * 0.035).fill({
      color: TIMBER_LIGHT,
      alpha: 0.96,
    })
    g.rect(tx, ty - this.height * 0.02, this.width * 0.4, this.height * 0.035).stroke({
      width: LINE.medium,
      color: INK,
      alpha: 0.8,
    })
    g.moveTo(tx + this.width * 0.03, ty + this.height * 0.015)
      .lineTo(tx + this.width * 0.025, this.height)
      .stroke({ width: 4, color: TIMBER_DEEP, alpha: 0.9 })
    g.moveTo(tx + this.width * 0.37, ty + this.height * 0.015)
      .lineTo(tx + this.width * 0.375, this.height)
      .stroke({ width: 4, color: TIMBER_DEEP, alpha: 0.9 })

    // The ledger, open, and the lamp beside it.
    g.moveTo(tx + this.width * 0.13, ty - this.height * 0.022)
      .lineTo(tx + this.width * 0.25, ty - this.height * 0.022)
      .lineTo(tx + this.width * 0.25, ty - this.height * 0.06)
      .lineTo(tx + this.width * 0.13, ty - this.height * 0.06)
      .closePath()
      .fill({ color: PAPER, alpha: 0.97 })
      .stroke({ width: LINE.fine, color: INK, alpha: 0.75 })
    for (let i = 0; i < 5; i++) {
      const y = ty - this.height * (0.03 + i * 0.006)
      g.moveTo(tx + this.width * 0.145, y)
        .lineTo(tx + this.width * 0.235, y)
        .stroke({ width: LINE.hair, color: INK, alpha: 0.35 })
    }

    // The crate of gear in the corner, and a barrel.
    crate(g, this.width * 0.76, this.height * 0.82, this.width * 0.1, this.height * 0.12, {
      random: this.random,
    })
    barrel(g, this.width * 0.88, this.height * 0.8, this.width * 0.06, this.height * 0.14, {
      random: this.random,
    })

    // The family round the table.
    figure(g, this.width * 0.26, this.height * 0.86, this.height * 0.19, {
      random: this.random,
      cloth: CLOTH_BLUE,
      hat: false,
      facing: 1,
    })
    figure(g, this.width * 0.66, this.height * 0.87, this.height * 0.2, {
      random: this.random,
      cloth: CLOTH_RED,
      hat: false,
      facing: -1,
    })
    figure(g, this.width * 0.5, this.height * 0.95, this.height * 0.15, {
      random: this.random,
      cloth: CLOTH_GREY,
      hat: false,
      facing: -1,
    })
  }

  private layoutHanging(): void {
    for (const child of this.hanging.children) {
      if (child instanceof Graphics) child.x = 0
    }
  }
}

export { CANVAS, FOAM, STONE, tapered, lerp }
