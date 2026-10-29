/**
 * The tension gauge.
 *
 * A brass arc divided into ten segments, the way a barometer face is divided.
 * The needle climbs as the lines pull; the segments past seven light in the
 * colour of a warning. It is animated rather than redrawn: the needle eases
 * toward its new reading instead of jumping, so a player sees the sea tighten
 * even when they are not looking at the number.
 *
 * The DOM keeps the number itself, for screen readers; this is the instrument.
 */

import { Container, Graphics, Text } from 'pixi.js'
import { clamp } from '../runtime/Easing.js'

const INK = 0x241b14
const BRASS = 0xb08d4f
const BRASS_DARK = 0x6f5730
const HOT = 0xb8503a

export class TensionGauge {
  readonly container = new Container()

  private readonly face = new Graphics()
  private readonly lit = new Graphics()
  private readonly needle = new Graphics()
  private readonly label: Text
  private readonly value: Text

  private current = 0
  private target = 0
  private max = 10
  private width = 120
  private height = 120

  constructor() {
    this.label = new Text({
      text: 'TENSION',
      style: {
        fontFamily: 'EB Garamond, Georgia, serif',
        fontSize: 11,
        fill: BRASS_DARK,
        letterSpacing: 1.6,
      },
    })
    this.label.anchor.set(0.5, 0)

    this.value = new Text({
      text: '0',
      style: {
        fontFamily: 'EB Garamond, Georgia, serif',
        fontSize: 20,
        fill: INK,
        fontWeight: '700',
      },
    })
    this.value.anchor.set(0.5, 0)

    this.container.addChild(this.face, this.lit, this.needle, this.label, this.value)
  }

  /** Lay the gauge out inside the given box. */
  resize(width: number, height: number): void {
    this.width = Math.max(40, width)
    this.height = Math.max(40, height)

    const radius = Math.min(this.width, this.height) * 0.42
    const cx = this.width * 0.5
    const cy = this.height * 0.56

    this.face.clear()

    // The bezel.
    this.face.circle(cx, cy, radius + 8).fill({ color: 0xf3ead6, alpha: 0.92 })
    this.face.circle(cx, cy, radius + 8).stroke({ width: 2, color: BRASS_DARK, alpha: 0.85 })
    this.face.circle(cx, cy, radius).fill({ color: 0xe8ddc6, alpha: 0.95 })
    this.face.circle(cx, cy, radius).stroke({ width: 1.2, color: BRASS, alpha: 0.7 })

    // The segments: ten divisions across the top half.
    const start = Math.PI * 1.08
    const sweep = Math.PI * 0.84
    for (let i = 0; i < this.max; i++) {
      const t = i / (this.max - 1)
      const a0 = start + sweep * t
      const a1 = a0 + sweep / this.max - 0.035
      const inner = radius * 0.78
      const outer = radius * 0.96
      this.face
        .arc(cx, cy, outer, a0, a1)
        .arc(cx, cy, inner, a1, a0, true)
        .closePath()
        .fill({ color: i >= 6 ? HOT : BRASS, alpha: 0.16 })
    }

    this.face.circle(cx, cy, radius * 0.2).fill({ color: BRASS_DARK, alpha: 0.85 })

    this.needle.clear()

    this.label.x = cx
    this.label.y = cy + radius * 0.3
    this.value.x = cx
    this.value.y = cy + radius * 0.55
  }

  /** Set the reading. The needle eases toward it. */
  setTension(tension: number, max = 10): void {
    this.max = Math.max(1, max)
    this.target = clamp(tension, 0, this.max)
  }

  /** Jump the needle to its reading with no easing. */
  snapTension(tension: number, max = 10): void {
    this.setTension(tension, max)
    this.current = this.target
  }

  update(dtMs: number): void {
    if (Math.abs(this.target - this.current) > 0.001) {
      const t = 1 - Math.exp(-7 * (dtMs / 1000))
      this.current += (this.target - this.current) * t
    } else {
      this.current = this.target
    }

    const radius = Math.min(this.width, this.height) * 0.42
    const cx = this.width * 0.5
    const cy = this.height * 0.56
    const ratio = this.current / this.max
    const angle = Math.PI * 1.08 + Math.PI * 0.84 * ratio

    // The lit part of the arc.
    this.lit.clear()
    const start = Math.PI * 1.08
    const sweep = Math.PI * 0.84
    const litCount = Math.round(ratio * this.max)
    for (let i = 0; i < litCount; i++) {
      const t = i / (this.max - 1)
      const a0 = start + sweep * t
      const a1 = a0 + sweep / this.max - 0.035
      const inner = radius * 0.78
      const outer = radius * 0.96
      this.lit
        .arc(cx, cy, outer, a0, a1)
        .arc(cx, cy, inner, a1, a0, true)
        .closePath()
        .fill({ color: i >= 6 ? HOT : BRASS, alpha: 0.9 })
    }

    this.needle.clear()
    this.needle
      .moveTo(cx, cy)
      .lineTo(cx + Math.cos(angle) * radius * 0.82, cy + Math.sin(angle) * radius * 0.82)
      .stroke({ width: 2.4, color: ratio >= 0.7 ? HOT : INK, alpha: 0.92 })
    this.needle.circle(cx, cy, 4).fill({ color: BRASS_DARK })

    this.value.text = String(Math.round(this.current))
    this.value.style.fill = ratio >= 0.7 ? HOT : INK
  }
}
