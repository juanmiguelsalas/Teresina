/**
 * The sea.
 *
 * Five layers of water: the body of it falling from the sky-mirrored far
 * water to the ink of the foreground, three bands of wave crests running at
 * different speeds, the sun's path broken across it, and a line of foam at
 * the horizon. The swell — how big the sea is running — is driven by the
 * wind, so the same water looks different inshore at dawn and offshore in a
 * bora.
 *
 * The crest bands are vector drawings baked into tiling textures, so they
 * scroll for the price of a texture position and still read as drawn waves
 * rather than as a photograph of water.
 */

import {
  Container,
  DisplacementFilter,
  FillGradient,
  Graphics,
  Sprite,
  TilingSprite,
  type Texture,
} from 'pixi.js'
import { clamp, lerp } from '../runtime/Easing.js'
import { sunGlint } from '../art/paint.js'

export interface OceanPalette {
  /** The far water, where the sky lies on it. */
  mirror: number
  /** The near water, in the shadow of the viewer. */
  deep: number
  /** The shallow water between them. */
  shallow: number
  crest: number
  /** The colour where the water meets the sky. */
  surface: number
  /** The colour of the sun's path on the water. */
  glint: number
}

export const SEA_PALETTES: Record<string, OceanPalette> = {
  day: {
    mirror: 0xa9c9d5,
    deep: 0x1d4553,
    shallow: 0x5e93a4,
    crest: 0xdfeeea,
    surface: 0x7fa8b4,
    glint: 0xfff1cf,
  },
  dawn: {
    mirror: 0xd8b090,
    deep: 0x22384a,
    shallow: 0x4a6274,
    crest: 0xf0dcc0,
    surface: 0x6a8296,
    glint: 0xffd9a8,
  },
  dusk: {
    mirror: 0xd09a78,
    deep: 0x1c2c40,
    shallow: 0x3c5568,
    crest: 0xf0cfa8,
    surface: 0x587084,
    glint: 0xffc890,
  },
  night: {
    mirror: 0x36495c,
    deep: 0x0c1622,
    shallow: 0x1c2c3c,
    crest: 0x8fa8b8,
    surface: 0x24364a,
    glint: 0xd8e0e8,
  },
  storm: {
    mirror: 0x76868c,
    deep: 0x182a32,
    shallow: 0x39505a,
    crest: 0xc8d4d0,
    surface: 0x425860,
    glint: 0xc8d4d8,
  },
}

/** How the bands of crests are laid out down the water. */
interface CrestBand {
  sprite: TilingSprite
  /** How fast this band runs, relative to the others. */
  speed: number
  /** How far down the water this band sits, 0 to 1. */
  depth: number
  /** How big the waves in this band are. */
  scale: number
}

export class Ocean {
  readonly container = new Container()

  private readonly body = new Graphics()
  private readonly feather = new Graphics()
  private readonly glintLayer = new Graphics()
  private readonly foam = new Graphics()
  private readonly map: Sprite
  private readonly displacement: DisplacementFilter
  private readonly bands: CrestBand[] = []

  private palette: OceanPalette = SEA_PALETTES.day!
  private width = 1
  private height = 1
  private horizon = 0.6
  private swell = 0
  private scroll = 0
  private time = 0
  /** The sun across the water, 0 to 1, and how hard it strikes. */
  private sunX = 0.5
  private sunStrength = 0

  constructor(waveTexture: Texture, displacementTexture: Texture) {
    this.map = new Sprite(displacementTexture)
    this.map.renderable = false

    this.displacement = new DisplacementFilter({ sprite: this.map, scale: 8 })

    // Four bands: the swell near the horizon, the middle water, and the
    // broken water in the foreground.
    const depths = [0.1, 0.32, 0.58, 0.86]
    const speeds = [0.35, 0.6, 0.9, 1.3]
    const scales = [0.4, 0.62, 0.95, 1.45]

    for (let i = 0; i < depths.length; i++) {
      const sprite = new TilingSprite({ texture: waveTexture, width: 1, height: 1 })
      sprite.alpha = 0.5
      this.bands.push({
        sprite,
        speed: speeds[i]!,
        depth: depths[i]!,
        scale: scales[i]!,
      })
    }

    // The order matters: the body of the water, then the crests drawn on it,
    // then the sun's path, then the feather at the horizon, then the foam.
    this.container.addChild(this.body)
    for (const band of this.bands) this.container.addChild(band.sprite)
    this.container.addChild(this.glintLayer, this.feather, this.foam)
    this.container.addChild(this.map)
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.horizon = this.height * 0.62
    this.layout()
  }

  /** Set where the horizon sits, as a fraction of the stage height. */
  setHorizon(fraction: number): void {
    this.horizon = this.height * clamp(fraction, 0.1, 0.95)
    this.layout()
  }

  setPalette(palette: OceanPalette): void {
    this.palette = palette
    this.layout()
  }

  /**
   * Where the sun is, and how hard it strikes the water.
   *
   * The glint column follows the sun across the day; a storm flattens it.
   */
  setGlint(sunX: number, strength: number): void {
    this.sunX = clamp(sunX, 0, 1)
    this.sunStrength = clamp(strength, 0, 1)
  }

  /**
   * Use a different displacement map.
   *
   * A storm needs a rougher map than a calm morning, and swapping the texture
   * is cheaper and steadier than rebuilding the filter.
   */
  setDisplacement(texture: Texture): void {
    this.map.texture = texture
  }

  /**
   * How big the sea is running, 0 (calm) to 3 (a bora).
   * It sets the scroll speed, the wave height and the displacement amount.
   */
  setSwell(swell: number): void {
    this.swell = clamp(swell, 0, 3)
  }

  get currentSwell(): number {
    return this.swell
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    const speed = lerp(8, 52, this.swell / 3)
    this.scroll += speed * dt

    for (const band of this.bands) {
      band.sprite.tilePosition.x = this.scroll * band.speed
      band.sprite.tilePosition.y = Math.sin(this.time * 0.7 + band.depth * 4) * (1.5 + this.swell)
      band.sprite.alpha = lerp(0.34, 0.74, this.swell / 3) * (1.25 - band.depth * 0.35)
    }

    // The feather under the horizon shimmers: light catching the far water.
    this.feather.alpha = 0.9 + Math.sin(this.time * 0.8) * 0.1

    this.drawGlint()

    this.map.x = (this.scroll * 0.6) % 128
    this.map.y = (this.time * 6) % 128

    const amount = lerp(2, 26, this.swell / 3)
    this.displacement.scale.set(amount, amount * 0.6)
  }

  /** The y coordinate of the waterline, in stage pixels. */
  get waterline(): number {
    return this.horizon
  }

  private drawGlint(): void {
    const g = this.glintLayer
    g.clear()
    const seaHeight = Math.max(1, this.height - this.horizon)
    sunGlint(
      g,
      this.sunX,
      this.horizon,
      seaHeight,
      this.width,
      this.palette.glint,
      this.sunStrength * (1 - this.swell / 6),
      this.time,
    )
  }

  private layout(): void {
    const seaHeight = Math.max(1, this.height - this.horizon)

    // The body of the water falls from the sky-mirrored far edge through the
    // shallow green to the ink of the foreground.
    const gradient = new FillGradient({
      type: 'linear',
      start: { x: 0, y: this.horizon },
      end: { x: 0, y: this.height },
      textureSpace: 'global',
    })
    gradient.addColorStop(0, this.palette.mirror)
    gradient.addColorStop(0.22, this.palette.shallow)
    gradient.addColorStop(1, this.palette.deep)

    this.body.clear()
    this.body.rect(0, this.horizon, this.width, seaHeight).fill(gradient)

    // The feather: a thin rim of the surface colour just under the horizon, so
    // the water catches the light where it meets the sky and then settles
    // into the body of it. It sits *below* the horizon on purpose — painting
    // it above would lay a grey slab across the sky.
    this.feather.clear()
    const band = Math.max(4, seaHeight * 0.09)
    for (let i = 0; i < 16; i++) {
      const t = i / 16
      const y = this.horizon + band * t
      const h = band / 16 + 1
      this.feather
        .rect(0, y, this.width, h)
        .fill({ color: this.palette.surface, alpha: (1 - t) * 0.34 })
    }

    // The bands of crests, each one wholly on the water.
    for (const band of this.bands) {
      const h = seaHeight * (0.14 + band.depth * 0.22)
      band.sprite.x = -this.width * 0.2
      band.sprite.y = this.horizon + seaHeight * band.depth * 0.7
      band.sprite.width = this.width * 1.4
      band.sprite.height = h
      band.sprite.tileScale.set(band.scale * (1 + this.swell * 0.16))
      band.sprite.tint = this.palette.crest
    }

    this.foam.clear()
    this.foam
      .rect(0, this.horizon - 2, this.width, 3)
      .fill({ color: this.palette.crest, alpha: 0.16 })
      .rect(0, this.horizon - 1, this.width, 1)
      .fill({ color: 0xffffff, alpha: 0.12 })
  }
}
