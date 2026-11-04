/**
 * The wind compass.
 *
 * A card compass that points into the wind and shows its force in Beaufort
 * points. The needle does not snap when the wind turns — it swings through,
 * the way a card compass does when the boat heels, and it trembles when the
 * sea is running hard.
 */

import { Container, Graphics, Text } from 'pixi.js'
import type { Wind, WindDirection } from '../../core/types.js'
import { clamp } from '../runtime/Easing.js'

const INK = 0x241b14
const BRASS = 0xb08d4f
const BRASS_DARK = 0x6f5730

/** Where each wind comes from, in degrees, compass style. */
const DIRECTION_ANGLE: Record<WindDirection, number> = {
  maestrale: 315,
  scirocco: 135,
  bora: 45,
  garbino: 225,
  calm: 0,
}

const DIRECTION_NAME: Record<WindDirection, string> = {
  maestrale: 'MAESTRALE',
  scirocco: 'SCIROCCO',
  bora: 'BORA',
  garbino: 'GARBINO',
  calm: 'CALM',
}

export class WindCompass {
  readonly container = new Container()

  private readonly face = new Graphics()
  private readonly needle = new Graphics()
  private readonly label: Text
  private readonly force: Text

  private width = 120
  private height = 120
  private angle = 0
  private targetAngle = 0
  private strength = 0
  private time = 0

  constructor() {
    this.label = new Text({
      text: 'CALM',
      style: {
        fontFamily: 'EB Garamond, Georgia, serif',
        fontSize: 10,
        fill: BRASS_DARK,
        letterSpacing: 1.2,
      },
    })
    this.label.anchor.set(0.5, 0)

    this.force = new Text({
      text: '0B',
      style: {
        fontFamily: 'EB Garamond, Georgia, serif',
        fontSize: 15,
        fill: INK,
        fontWeight: '700',
      },
    })
    this.force.anchor.set(0.5, 0)

    this.container.addChild(this.face, this.needle, this.label, this.force)
  }

  resize(width: number, height: number): void {
    this.width = Math.max(40, width)
    this.height = Math.max(40, height)

    const radius = Math.min(this.width, this.height) * 0.42
    const cx = this.width * 0.5
    const cy = this.height * 0.56

    this.face.clear()
    this.face.circle(cx, cy, radius + 8).fill({ color: 0xf3ead6, alpha: 0.92 })
    this.face.circle(cx, cy, radius + 8).stroke({ width: 2, color: BRASS_DARK, alpha: 0.85 })
    this.face.circle(cx, cy, radius).fill({ color: 0xe8ddc6, alpha: 0.95 })
    this.face.circle(cx, cy, radius).stroke({ width: 1.2, color: BRASS, alpha: 0.7 })

    // The cardinal points, ticked on the card.
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI / 2
      const long = i % 4 === 0
      const r0 = radius * (long ? 0.74 : 0.84)
      const r1 = radius * 0.93
      this.face
        .moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
        .lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
        .stroke({
          width: long ? 1.6 : 0.8,
          color: long ? INK : BRASS_DARK,
          alpha: long ? 0.8 : 0.5,
        })
    }

    this.label.x = cx
    this.label.y = cy + radius * 0.28
    this.force.x = cx
    this.force.y = cy + radius * 0.52
  }

  /** Point the card at the wind. */
  setWind(wind: Wind): void {
    this.strength = clamp(wind.strength, 0, 3)
    this.targetAngle = (DIRECTION_ANGLE[wind.direction] * Math.PI) / 180
    this.label.text = DIRECTION_NAME[wind.direction]
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    // The needle swings the short way round and overshoots a little.
    let delta = this.targetAngle - this.angle
    while (delta > Math.PI) delta -= Math.PI * 2
    while (delta < -Math.PI) delta += Math.PI * 2
    this.angle += delta * (1 - Math.exp(-5 * dt))

    const radius = Math.min(this.width, this.height) * 0.42
    const cx = this.width * 0.5
    const cy = this.height * 0.56

    // A hard sea makes the card tremble.
    const tremble =
      this.strength >= 2
        ? (Math.sin(this.time * 21) * 0.5 + Math.sin(this.time * 13.7) * 0.5) * 0.02 * this.strength
        : 0
    const angle = this.angle + tremble

    this.needle.clear()
    const tipX = cx + Math.cos(angle) * radius * 0.78
    const tipY = cy + Math.sin(angle) * radius * 0.78
    const tailX = cx - Math.cos(angle) * radius * 0.2
    const tailY = cy - Math.sin(angle) * radius * 0.2
    this.needle.moveTo(tailX, tailY).lineTo(tipX, tipY).stroke({ width: 3, color: INK, alpha: 0.9 })
    this.needle
      .moveTo(cx, cy)
      .lineTo(cx + Math.cos(angle) * radius * 0.24, cy + Math.sin(angle) * radius * 0.24)
      .stroke({ width: 3, color: 0xb8503a, alpha: 0.9 })
    this.needle.circle(cx, cy, 4).fill({ color: BRASS_DARK })

    this.force.text = `${this.strength}B`
  }
}
