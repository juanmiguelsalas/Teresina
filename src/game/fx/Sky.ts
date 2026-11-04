/**
 * The sky.
 *
 * A gradient that changes with the hour of the daylight block the boat is in,
 * and with the era the campaign has reached. It is the cheapest way to make a
 * game feel like time is passing: block 0 is a cold 04:00 grey, block 4 is a
 * hard noon white, block 7 is the amber that comes off the water at eight in
 * the evening.
 */

import { BlurFilter, Container, FillGradient, Graphics } from 'pixi.js'
import { cloud } from '../art/props.js'
import { glow } from '../art/paint.js'

export interface SkyPalette {
  /** The colour at the top of the frame. */
  top: number
  /** The colour between the zenith and the horizon. */
  mid: number
  /** The colour at the horizon. */
  horizon: number
  /** The colour of the haze sitting on the horizon line. */
  haze: number
  /** The colour below the horizon, where the sea begins. */
  sea: number
  /** The colour of the sun or moon disc. */
  disc: number
  /** How strongly the disc reads against the sky. */
  discAlpha: number
}

/** The palette for each daylight block, 04:00 through 20:00. */
export const SKY_PALETTES: SkyPalette[] = [
  {
    top: 0x1c2a48,
    mid: 0x33456a,
    horizon: 0x8a5f58,
    haze: 0xa87a66,
    sea: 0x22344a,
    disc: 0xd8d2c0,
    discAlpha: 0.45,
  },
  {
    top: 0x2e4a74,
    mid: 0x6d7fa0,
    horizon: 0xe8a06a,
    haze: 0xe8b98a,
    sea: 0x2c4258,
    disc: 0xffdca0,
    discAlpha: 0.55,
  },
  {
    top: 0x3f6ea2,
    mid: 0x7fa3c2,
    horizon: 0xe8c99c,
    haze: 0xd8cdb2,
    sea: 0x3a5a72,
    disc: 0xffe8b8,
    discAlpha: 0.7,
  },
  {
    top: 0x4680b8,
    mid: 0x8fb4d0,
    horizon: 0xe0d8bc,
    haze: 0xcfd6d4,
    sea: 0x406684,
    disc: 0xfff0cc,
    discAlpha: 0.85,
  },
  {
    top: 0x4a86c2,
    mid: 0x94bcd8,
    horizon: 0xd8dee0,
    haze: 0xc8d8dc,
    sea: 0x44688a,
    disc: 0xfff6dc,
    discAlpha: 1,
  },
  {
    top: 0x447fb8,
    mid: 0x8cb2d2,
    horizon: 0xdcdcc0,
    haze: 0xccd8d6,
    sea: 0x436686,
    disc: 0xfff2cc,
    discAlpha: 0.95,
  },
  {
    top: 0x3e6ca4,
    mid: 0x7f9fc0,
    horizon: 0xe2c49a,
    haze: 0xd8c8a8,
    sea: 0x3c5c78,
    disc: 0xffe0a8,
    discAlpha: 0.8,
  },
  {
    top: 0x2c4878,
    mid: 0x607498,
    horizon: 0xe0985e,
    haze: 0xd89a70,
    sea: 0x2c4260,
    disc: 0xffb870,
    discAlpha: 0.6,
  },
]

/** The palettes of the three lights of day. */
export const NIGHT_PALETTE: SkyPalette = {
  top: 0x0c1626,
  mid: 0x16243c,
  horizon: 0x2c3e54,
  haze: 0x3c5066,
  sea: 0x101c2c,
  disc: 0xf2ead2,
  discAlpha: 0.7,
}

export const DUSK_PALETTE: SkyPalette = {
  top: 0x1e2c4e,
  mid: 0x3c4a6e,
  horizon: 0xa4644a,
  haze: 0x9c6a50,
  sea: 0x1c2c42,
  disc: 0xf0b070,
  discAlpha: 0.55,
}

interface Cloud {
  graphic: Graphics
  x: number
  y: number
  speed: number
  scale: number
  /** How strongly the cloud reads, so the sky has depth. */
  alpha: number
}

/** How the star field is split, so it can twinkle in groups. */
const STAR_LAYERS = 3
const STARS_PER_LAYER = 30

export class Sky {
  readonly container = new Container()
  private readonly gradient = new Graphics()
  private readonly hazeBand = new Graphics()
  private readonly disc = new Graphics()
  private readonly starLayers: Graphics[] = []
  private readonly cloudLayer = new Container()
  private readonly clouds: Cloud[] = []
  private random: () => number = () => 0.5
  private starsShown = false
  private time = 0
  /** Where the disc was last drawn, so it can breathe without a re-layout. */
  private discX = 0
  private discY = 0
  private discRadius = 8
  private fill: FillGradient = new FillGradient({
    type: 'linear',
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    textureSpace: 'global',
  })
  private palette: SkyPalette = SKY_PALETTES[0]!
  private width = 1
  private height = 1

  constructor() {
    this.fill = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      textureSpace: 'global',
    })
    for (let i = 0; i < STAR_LAYERS; i++) {
      const layer = new Graphics()
      layer.visible = false
      this.starLayers.push(layer)
    }
    // The clouds are blurred a little, the way everything at their distance
    // is soft: a crisp cloud edge reads as paper, not as vapour.
    this.cloudLayer.filters = [new BlurFilter({ strength: 3, quality: 2 })]
    this.container.addChild(
      this.gradient,
      this.hazeBand,
      ...this.starLayers,
      this.disc,
      this.cloudLayer,
    )
  }

  /**
   * Give the sky its clouds.
   *
   * The clouds drift at their own pace, which is the cheapest way to make a
   * still picture feel like it has weather in it.
   */
  setClouds(random: () => number, count = 7): void {
    this.random = random
    this.clouds.length = 0
    for (const child of this.cloudLayer.removeChildren()) child.destroy()

    for (let i = 0; i < count; i++) {
      const graphic = new Graphics()
      this.cloudLayer.addChild(graphic)
      this.clouds.push({
        graphic,
        x: random() * 1600,
        // Clouds live in the upper half of the sky; one drifting to the
        // horizon reads as a fog bank.
        y: random() * Math.min(320, this.height * 0.4),
        speed: 3 + random() * 9,
        scale: 0.6 + random() * 1.1,
        alpha: 0.62 + random() * 0.38,
      })
    }
    this.drawClouds()
  }

  private drawClouds(): void {
    for (const c of this.clouds) {
      c.graphic.clear()
      c.graphic.alpha = c.alpha
      const width = 110 * c.scale
      const height = 26 * c.scale
      cloud(c.graphic, c.x - width * 0.5, c.y - height * 0.5, width, height, {
        random: this.random,
      })
    }
  }

  /** Resize the sky to the stage. */
  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.redraw()
    this.layoutClouds()
  }

  /** Advance the clouds, the disc's breathing and the stars' twinkle. */
  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    let moved = false
    for (const c of this.clouds) {
      c.x += c.speed * dt
      if (c.x > this.width + 300) {
        c.x = -300
        c.y = this.random() * this.height * 0.34
        moved = true
      }
    }
    if (moved) this.drawClouds()

    // The disc's halo breathes: light through haze, never quite steady.
    if (this.disc.visible) this.drawDisc()

    // Each layer of stars twinkles on its own clock, so the sky shimmers
    // rather than blinks.
    if (this.starsShown) {
      for (let i = 0; i < this.starLayers.length; i++) {
        const phase = i * 2.1
        this.starLayers[i]!.alpha = 0.62 + 0.38 * Math.sin(this.time * (0.9 + i * 0.35) + phase)
      }
    }
  }

  private layoutClouds(): void {
    this.drawClouds()
  }

  /**
   * Set the sky's colours. The gradient is rebuilt only when the palette
   * actually changes, so a per-frame call costs nothing.
   */
  setPalette(palette: SkyPalette): void {
    if (
      palette.top === this.palette.top &&
      palette.horizon === this.palette.horizon &&
      palette.sea === this.palette.sea
    ) {
      return
    }
    this.palette = palette
    this.redraw()
  }

  /** The palette currently in force. */
  get current(): SkyPalette {
    return this.palette
  }

  /**
   * Move the sun or moon. `t` runs from 0 (left horizon) to 1 (right horizon).
   * The disc is redrawn each frame by `update` so its halo can breathe.
   */
  setDisc(t: number, radius: number): void {
    this.discX = this.width * (0.08 + Math.max(0, Math.min(1, t)) * 0.84)
    this.discY =
      this.height * 0.62 - Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * this.height * 0.5
    this.discRadius = radius
    this.drawDisc()
  }

  /** Draw the disc and its halo at the stored position. */
  private drawDisc(): void {
    const breathe = 0.85 + 0.15 * Math.sin(this.time * 0.9)
    const haloAlpha = this.palette.discAlpha * 0.16 * breathe
    this.disc.clear()
    glow(this.disc, this.discX, this.discY, this.discRadius * 6.5, this.palette.disc, haloAlpha)
    this.disc
      .circle(this.discX, this.discY, this.discRadius)
      .fill({ color: this.palette.disc, alpha: this.palette.discAlpha })
  }

  /** Show a scatter of stars. Called once per night. */
  showStars(random: () => number): void {
    if (this.starsShown) return
    this.starsShown = true
    for (const layer of this.starLayers) {
      layer.clear()
      for (let i = 0; i < STARS_PER_LAYER; i++) {
        const x = random() * this.width
        const y = random() * this.height * 0.62
        const r = 0.4 + random() * 1.1
        layer.circle(x, y, r).fill({ color: 0xf4f0e2, alpha: 0.25 + random() * 0.6 })
      }
      layer.visible = true
      layer.alpha = 1
    }
  }

  hideStars(): void {
    this.starsShown = false
    for (const layer of this.starLayers) layer.visible = false
  }

  private redraw(): void {
    const horizon = this.height * 0.62

    // The gradient is in global pixels: the sky runs from the top of the frame
    // down to the horizon, and the horizon moves when the stage is resized.
    this.fill = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: Math.max(1, horizon) },
      textureSpace: 'global',
    })
    this.fill.addColorStop(0, this.palette.top)
    this.fill.addColorStop(0.55, this.palette.mid)
    this.fill.addColorStop(0.9, this.palette.horizon)
    this.fill.addColorStop(1, this.palette.haze)

    this.gradient.clear()
    this.gradient.rect(0, 0, this.width, horizon).fill(this.fill)

    // Below the horizon the sky gives way to the ground. The same colour the
    // gradient ends on, so the frame is never left with a gap in it.
    this.gradient
      .rect(0, horizon, this.width, Math.max(0, this.height - horizon))
      .fill({ color: this.palette.sea })

    // The haze: a pale bank of air sitting on the horizon, thick at the line
    // and gone a fifth of the way up the sky.
    const hazeHeight = Math.max(8, horizon * 0.22)
    const hazeFill = new FillGradient({
      type: 'linear',
      start: { x: 0, y: horizon - hazeHeight },
      end: { x: 0, y: horizon },
      textureSpace: 'global',
    })
    hazeFill.addColorStop(0, this.palette.mid)
    hazeFill.addColorStop(1, this.palette.haze)
    this.hazeBand.clear()
    this.hazeBand
      .rect(0, horizon - hazeHeight, this.width, hazeHeight)
      .fill({ fill: hazeFill, alpha: 0.5 })

    this.setDisc(0.5, Math.max(8, this.height * 0.045))
  }
}
