/**
 * The hold counter.
 *
 * A row of crates that fills as the day fills, with the count beside it. The
 * crates are the same little drawings the boat carries, so the number in the
 * corner and the crates on the deck are visibly the same fish.
 */

import { Container, Sprite, Text, type Texture } from 'pixi.js'

const INK = 0x241b14
const RULE = 0x6f5730

export class HoldCounter {
  readonly container = new Container()

  private readonly crates = new Container()
  private readonly count: Text
  private readonly capacity: Text
  private crateTexture: Texture
  private capacityValue = 0
  private shown = 0

  constructor(crateTexture: Texture) {
    this.crateTexture = crateTexture

    this.count = new Text({
      text: '0',
      style: {
        fontFamily: 'EB Garamond, Georgia, serif',
        fontSize: 22,
        fill: INK,
        fontWeight: '700',
      },
    })
    this.count.anchor.set(0, 0)

    this.capacity = new Text({
      text: '/ 0',
      style: {
        fontFamily: 'EB Garamond, Georgia, serif',
        fontSize: 13,
        fill: RULE,
      },
    })
    this.capacity.anchor.set(0, 0)

    this.container.addChild(this.crates, this.count, this.capacity)
  }

  /** Lay the counter out inside the given box. */
  resize(width: number, height: number): void {
    const boxWidth = Math.max(60, width)
    const boxHeight = Math.max(24, height)

    this.crates.x = 0
    this.crates.y = boxHeight * 0.1

    this.count.x = boxWidth
    this.count.y = 0
    this.count.anchor.set(1, 0)

    this.capacity.x = boxWidth
    this.capacity.y = boxHeight * 0.52
    this.capacity.anchor.set(1, 0)

    this.layoutCrates(boxWidth, boxHeight)
  }

  /** Set how full the hold is. */
  setCount(count: number, capacity: number): void {
    this.capacityValue = Math.max(0, capacity)
    this.shown = Math.max(0, Math.floor(count))
    this.capacity.text = `/ ${this.capacityValue}`
    this.layoutCrates(this.width, this.height)
  }

  /** The number of crates currently drawn. */
  get crateCount(): number {
    return this.shown
  }

  private width = 120
  private height = 48

  private layoutCrates(width: number, height: number): void {
    this.width = width
    this.height = height

    for (const child of this.crates.removeChildren()) {
      if (child instanceof Sprite) child.destroy()
    }

    const size = Math.min(18, Math.max(10, height * 0.38))
    const gap = size * 0.86
    const maxVisible = Math.max(1, Math.floor((width * 0.52) / gap))
    const shown = Math.min(this.shown, maxVisible)

    for (let i = 0; i < shown; i++) {
      const sprite = new Sprite(this.crateTexture)
      sprite.anchor.set(0)
      sprite.scale.set(size / 24)
      sprite.x = i * gap
      sprite.y = 0
      sprite.alpha = 0.95
      this.crates.addChild(sprite)
    }

    // When the hold is overfull, the number carries the truth.
    this.count.text = String(this.shown)
  }
}
