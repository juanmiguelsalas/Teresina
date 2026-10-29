/**
 * The route gauge.
 *
 * A lead line: the distance from the port, drawn as a sounding scale down the
 * side of the picture. The port is at the bottom, the fishing ground at the
 * top, and the boat's mark slides between them as it works its way out and
 * comes home. It is the oldest instrument on the bridge and the least
 * ambiguous — the way out is up.
 */

import { Container, Graphics, Text } from 'pixi.js'
import { clamp } from '../runtime/Easing.js'

const INK = 0x241b14
const RULE = 0x6f5730

export class RouteChart {
  readonly container = new Container()

  private readonly rule = new Graphics()
  private readonly travelled = new Graphics()
  private readonly marker = new Graphics()
  private readonly label: Text
  private readonly caption: Text

  private width = 60
  private height = 300
  private position = 0
  private targetPosition = 0

  constructor() {
    this.label = new Text({
      text: '0%',
      style: {
        fontFamily: 'EB Garamond, Georgia, serif',
        fontSize: 12,
        fill: INK,
      },
    })
    this.label.anchor.set(0.5, 0.5)

    this.caption = new Text({
      text: 'PORT',
      style: {
        fontFamily: 'EB Garamond, Georgia, serif',
        fontSize: 12,
        fill: RULE,
        letterSpacing: 1.6,
      },
    })
    this.caption.anchor.set(0.5, 0.5)

    this.container.addChild(this.rule, this.travelled, this.marker, this.label, this.caption)
  }

  resize(width: number, height: number): void {
    this.width = Math.max(24, width)
    this.height = Math.max(60, height)
    this.drawRule()
  }

  /**
   * Put the boat on the scale.
   *
   * `distance` is how far out it is and `total` is the distance of the ground
   * being fished. A boat that is returning moves back the other way.
   */
  setPosition(distance: number, total: number): void {
    const span = Math.max(1, total)
    this.targetPosition = clamp(distance / span, 0, 1)
  }

  /** Where the boat is on the scale, 0 at the port and 1 at the ground. */
  get positionRatio(): number {
    return this.position
  }

  update(dtMs: number): void {
    const t = 1 - Math.exp(-3.4 * (dtMs / 1000))
    this.position += (this.targetPosition - this.position) * t

    const x = this.width * 0.42
    const bottom = this.height * 0.94
    const top = this.height * 0.08
    const y = bottom - (bottom - top) * this.position

    // The line already run: from the port up to where the boat is.
    this.travelled.clear()
    this.travelled
      .moveTo(x, bottom)
      .lineTo(x, y)
      .stroke({ width: 2.4, color: 0x24404f, alpha: 0.8 })

    // The mark: a little boat, pointing the way it is going.
    this.marker.clear()
    this.marker
      .moveTo(x - 8, y + 4)
      .lineTo(x + 7, y - 4)
      .lineTo(x + 7, y + 4)
      .closePath()
      .fill({ color: INK, alpha: 0.92 })

    this.label.x = x + 22
    this.label.y = y
    this.label.text = `${Math.round(this.position * 100)}%`
  }

  private drawRule(): void {
    const x = this.width * 0.42
    const bottom = this.height * 0.94
    const top = this.height * 0.08

    this.rule.clear()
    this.rule
      .moveTo(x, top)
      .lineTo(x, bottom)
      .stroke({ width: 1.3, color: RULE, alpha: 0.55 })

    // The soundings: a tick every tenth.
    for (let i = 0; i <= 10; i++) {
      const t = i / 10
      const y = bottom - (bottom - top) * t
      const w = i % 5 === 0 ? 8 : 4
      this.rule
        .moveTo(x - w, y)
        .lineTo(x, y)
        .stroke({ width: i % 5 === 0 ? 1.3 : 0.8, color: RULE, alpha: 0.5 })
    }

    // The port, at the foot of the scale.
    this.rule
      .rect(x - 7, bottom - 4, 14, 8)
      .fill({ color: RULE, alpha: 0.3 })
      .rect(x - 7, bottom - 4, 14, 8)
      .stroke({ width: 1.1, color: RULE, alpha: 0.7 })

    // The fishing ground, at the head of it.
    this.rule
      .moveTo(x - 6, top + 3)
      .lineTo(x + 6, top + 9)
      .moveTo(x + 6, top + 3)
      .lineTo(x - 6, top + 9)
      .stroke({ width: 1.3, color: RULE, alpha: 0.65 })

    this.caption.x = x + 22
    this.caption.y = bottom - 4
    this.caption.text = 'PORT'
  }
}
