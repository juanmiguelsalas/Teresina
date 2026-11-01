/**
 * The sea.
 *
 * Four layers of water: the body of it, three bands of wave crests running
 * at different speeds, and a line of foam at the horizon. The swell — how big
 * the sea is running — is driven by the wind, so the same water looks
 * different inshore at dawn and offshore in a bora.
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

export interface OceanPalette {
  deep: number
  shallow: number
  crest: number
  /** The colour where the water meets the sky. */
  surface: number
}

export const SEA_PALETTES: Record<string, OceanPalette> = {
  day: { deep: 0x1e3444, shallow: 0x3d6472, crest: 0xd8e6e4, surface: 0x4c6d80 },
  dawn: { deep: 0x243043, shallow: 0x455266, crest: 0xe4d9c4, surface: 0x35485c },
  dusk: { deep: 0x1f2a3d, shallow: 0x414c5a, crest: 0xe8c9a0, surface: 0x28364a },
  night: { deep: 0x101a26, shallow: 0x1b2c3a, crest: 0x9fb8c4, surface: 0x16222f },
  storm: { deep: 0x18232b, shallow: 0x2b3c44, crest: 0xc8d2cc, surface: 0x25333a },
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
    // then the feather at the horizon, then the foam.
    this.container.addChild(this.body)
    for (const band of this.bands) this.container.addChild(band.sprite)
    this.container.addChild(this.feather, this.foam)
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
      band.sprite.alpha = lerp(0.46, 0.92, this.swell / 3) * (1.25 - band.depth * 0.35)
    }

    // The feather under the horizon shimmers: light catching the far water.
    this.feather.alpha = 0.9 + Math.sin(this.time * 0.8) * 0.1

    this.map.x = (this.scroll * 0.6) % 128
    this.map.y = (this.time * 6) % 128

    const amount = lerp(2, 26, this.swell / 3)
    this.displacement.scale.set(amount, amount * 0.6)
  }

  /** The y coordinate of the waterline, in stage pixels. */
  get waterline(): number {
    return this.horizon
  }

  private layout(): void {
    const seaHeight = Math.max(1, this.height - this.horizon)

    const gradient = new FillGradient({
      type: 'linear',
      start: { x: 0, y: this.horizon },
      end: { x: 0, y: this.height },
      textureSpace: 'global',
    })
    gradient.addColorStop(0, this.palette.shallow)
    gradient.addColorStop(1, this.palette.deep)

    this.body.clear()
    this.body.rect(0, this.horizon, this.width, seaHeight).fill(gradient)

    // The feather: a thin rim of the surface colour just under the horizon, so
    // the water catches the light where it meets the sky and then settles
    // into the body of it. It sits *below* the horizon on purpose — painting
    // it above would lay a grey slab across the sky.
    this.feather.clear()
    const band = Math.max(4, seaHeight * 0.07)
    for (let i = 0; i < 12; i++) {
      const t = i / 12
      const y = this.horizon + band * t
      const h = band / 12 + 1
      this.feather
        .rect(0, y, this.width, h)
        .fill({ color: this.palette.surface, alpha: (1 - t) * 0.42 })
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
      .fill({ color: this.palette.crest, alpha: 0.18 })
      .rect(0, this.horizon - 1, this.width, 1)
      .fill({ color: 0xffffff, alpha: 0.14 })
  }
}
