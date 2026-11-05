/**
 * The sky.
 *
 * A gradient that changes with the hour of the daylight block the boat is in,
 * and with the era the campaign has reached. It is the cheapest way to make a
 * game feel like time is passing: block 0 is a cold 04:00 grey, block 4 is a
 * hard noon white, block 7 is the amber that comes off the water at eight in
 * the evening.
 */

import { BlurFilter, Container, FillGradient, Graphics, Sprite, Texture } from 'pixi.js'
import { respectsReducedMotion, setKeyPoseCallback } from '../runtime/motion.js'

/** Create a baked radial gradient texture for the disc halo. */
function createHaloTexture(maxRadius: number): Texture {
  const size = maxRadius * 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(
    maxRadius,
    maxRadius,
    0,
    maxRadius,
    maxRadius,
    maxRadius,
  )
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.3, 'rgba(255,255,255,0.6)')
  gradient.addColorStop(0.6, 'rgba(255,255,255,0.2)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return Texture.from(canvas)
}

/** Cloud layer type for parallax. */
type CloudLayer = 'far' | 'mid' | 'near'

/** Bake a cloud to a texture at the given scale. */
function bakeCloudTexture(scale: number, random: () => number): Texture {
  const width = 110 * scale
  const height = 26 * scale
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const puffs = Math.max(4, Math.round(width / 24))
  for (let i = 0; i < puffs; i++) {
    const t = (i + 0.5) / puffs
    const cx = width * t
    const r = height * (0.42 + random() * 0.4)
    const cy = height * (0.66 - Math.sin(t * Math.PI) * 0.2)
    ctx.fillStyle = 'rgba(180,180,190,0.5)'
    ctx.beginPath()
    ctx.ellipse(cx, cy, r * 1.7, r * 0.9, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < puffs; i++) {
    const t = (i + 0.5) / puffs
    const cx = width * t
    const r = height * (0.44 + random() * 0.42)
    const cy = height * (0.5 - Math.sin(t * Math.PI) * 0.34)
    ctx.fillStyle = 'rgba(220,220,230,0.6)'
    ctx.beginPath()
    ctx.ellipse(cx - r * 0.2, cy - r * 0.22, r * 1.35, r * 0.86, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,250,240,0.55)'
    ctx.beginPath()
    ctx.ellipse(cx - r * 0.3, cy - r * 0.42, r * 1.0, r * 0.6, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  return Texture.from(canvas)
}

export interface SkyPalette {
  top: number
  mid: number
  horizon: number
  haze: number
  sea: number
  disc: number
  discAlpha: number
}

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
  sprite: Sprite
  x: number
  y: number
  speed: number
  scale: number
  alpha: number
  layer: CloudLayer
}

const STAR_LAYERS = 3
const STARS_PER_LAYER = 30

export class Sky {
  readonly container = new Container()
  private readonly gradient = new Graphics()
  private readonly hazeBand = new Graphics()
  private readonly disc = new Graphics()
  private readonly discHalo: Sprite
  private readonly starLayers: Graphics[] = []
  private readonly cloudLayer = new Container()
  private readonly clouds: Cloud[] = []
  private random: () => number = () => 0.5
  private starsShown = false
  private time = 0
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
    this.cloudLayer.filters = [new BlurFilter({ strength: 3, quality: 2 })]

    const maxHaloRadius = 60 * 6.5
    const haloTexture = createHaloTexture(maxHaloRadius)
    this.discHalo = new Sprite(haloTexture)
    this.discHalo.anchor.set(0.5)
    this.discHalo.blendMode = 'add'

    this.container.addChild(
      this.gradient,
      this.hazeBand,
      ...this.starLayers,
      this.discHalo,
      this.disc,
      this.cloudLayer,
    )

    setKeyPoseCallback((progress) => {
      if (progress === 1) {
        const pose = this.getKeyPose(1)
        for (let i = 0; i < this.clouds.length; i++) {
          const c = this.clouds[i]!
          const pos = pose.cloudPositions[i]
          if (pos) {
            c.x = pos.x
            c.y = pos.y
            c.sprite.x = pos.x
            c.sprite.y = pos.y
          }
        }
        this.discHalo.scale.set(1)
        this.discHalo.alpha = this.palette.discAlpha * 0.16
        if (this.starsShown) {
          for (const layer of this.starLayers) layer.alpha = 1
        }
      }
    })
  }

  setClouds(random: () => number, count = 7): void {
    this.random = random
    this.clouds.length = 0
    for (const child of this.cloudLayer.removeChildren()) child.destroy()

    const layers: CloudLayer[] = ['far', 'mid', 'near']
    const cloudsPerLayer = Math.ceil(count / 3)

    for (const layer of layers) {
      for (let i = 0; i < cloudsPerLayer; i++) {
        if (this.clouds.length >= count) break
        let speed: number, scale: number, alpha: number, yRange: number
        switch (layer) {
          case 'far':
            speed = 1 + random() * 3
            scale = 1.2 + random() * 0.8
            alpha = 0.25 + random() * 0.2
            yRange = this.height * 0.25
            break
          case 'mid':
            speed = 3 + random() * 6
            scale = 0.8 + random() * 0.6
            alpha = 0.45 + random() * 0.2
            yRange = this.height * 0.35
            break
          case 'near':
            speed = 6 + random() * 9
            scale = 0.5 + random() * 0.5
            alpha = 0.7 + random() * 0.2
            yRange = this.height * 0.4
            break
        }
        const texture = bakeCloudTexture(scale, random)
        const sprite = new Sprite(texture)
        sprite.anchor.set(0.5)
        sprite.alpha = alpha
        this.cloudLayer.addChild(sprite)
        this.clouds.push({
          sprite,
          x: random() * (this.width + 600) - 300,
          y: random() * yRange,
          speed,
          scale,
          alpha,
          layer,
        })
      }
    }
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.redraw()
    this.layoutClouds()
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    for (const c of this.clouds) {
      c.x += c.speed * dt
      if (c.x > this.width + 300) {
        c.x = -300
        let yRange: number
        switch (c.layer) {
          case 'far':
            yRange = this.height * 0.25
            break
          case 'mid':
            yRange = this.height * 0.35
            break
          case 'near':
            yRange = this.height * 0.4
            break
        }
        c.y = this.random() * yRange
      }
      c.sprite.x = c.x
      c.sprite.y = c.y
    }

    if (this.disc.visible) {
      const breathe = 0.85 + 0.15 * Math.sin(this.time * 0.9)
      const reduced = respectsReducedMotion()
      this.discHalo.scale.set(reduced ? 1 : breathe)
      this.discHalo.alpha = this.palette.discAlpha * 0.16 * (reduced ? 1 : breathe)
      this.discHalo.x = this.discX
      this.discHalo.y = this.discY
      this.discHalo.tint = this.palette.disc
    }

    if (this.starsShown) {
      for (let i = 0; i < this.starLayers.length; i++) {
        const phase = i * 2.1
        this.starLayers[i]!.alpha = 0.62 + 0.38 * Math.sin(this.time * (0.9 + i * 0.35) + phase)
      }
    }
  }

  private layoutClouds(): void {
    for (const c of this.clouds) {
      c.sprite.x = c.x
      c.sprite.y = c.y
    }
  }

  setPalette(palette: SkyPalette): void {
    if (
      palette.top === this.palette.top &&
      palette.horizon === this.palette.horizon &&
      palette.sea === this.palette.sea
    )
      return
    this.palette = palette
    this.redraw()
  }

  get current(): SkyPalette {
    return this.palette
  }

  setDisc(t: number, radius: number): void {
    this.discX = this.width * (0.08 + Math.max(0, Math.min(1, t)) * 0.84)
    this.discY =
      this.height * 0.62 - Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * this.height * 0.5
    this.discRadius = radius
    this.drawDisc()
    this.discHalo.x = this.discX
    this.discHalo.y = this.discY
    this.discHalo.tint = this.palette.disc
  }

  private drawDisc(): void {
    this.disc.clear()
    this.disc
      .circle(this.discX, this.discY, this.discRadius)
      .fill({ color: this.palette.disc, alpha: this.palette.discAlpha })
      .circle(this.discX, this.discY, this.discRadius)
      .stroke({ width: 1.5, color: this.palette.disc, alpha: this.palette.discAlpha * 0.5 })
  }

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
    this.gradient
      .rect(0, horizon, this.width, Math.max(0, this.height - horizon))
      .fill({ color: this.palette.sea })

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

  getDiscTexture(): Texture {
    return this.discHalo.texture
  }

  /** Where the sun is on the stage, in stage pixels. */
  getDiscPosition(): { x: number; y: number } {
    return { x: this.discX, y: this.discY }
  }

  getKeyPose(_progress: number): {
    cloudPositions: { x: number; y: number }[]
    discPosition: { x: number; y: number }
    starAlpha: number
  } {
    const cloudPositions = this.clouds.map((c) => ({ x: c.x, y: c.y }))
    return {
      cloudPositions,
      discPosition: { x: this.discX, y: this.discY },
      starAlpha: this.starsShown ? 1 : 0,
    }
  }

  destroy(): void {
    this.gradient.destroy()
    this.hazeBand.destroy()
    this.disc.destroy()
    this.discHalo.destroy()
    for (const layer of this.starLayers) layer.destroy()
    this.starLayers.length = 0
    for (const child of this.cloudLayer.removeChildren()) child.destroy()
    this.cloudLayer.destroy()
    this.clouds.length = 0
    this.container.destroy({ children: true })
  }
}
