/**
 * Weather: rain, snow, fog and lightning.
 *
 * Each effect is a layer the scene can dial up and down. Rain and snow are
 * ambient particle fields that keep a steady population alive; fog is a tiling
 * sprite that drifts; lightning is a flash the scene triggers.
 */

import { Container, Rectangle, Sprite, TilingSprite, type Texture } from 'pixi.js'
import { AmbientField, ParticleField } from './ParticleFX.js'
import { clamp } from '../runtime/Easing.js'

/** How long one lightning strike lives, in ms. */
const FLASH_MS = 420

export interface WeatherTextures {
  rain: Texture
  snow: Texture
  fog: Texture
  lightning: Texture
}

export class WeatherFX {
  readonly container = new Container()

  private readonly rainField: ParticleField
  private readonly snowField: ParticleField
  private readonly rainAmbient: AmbientField
  private readonly snowAmbient: AmbientField
  private readonly fogSprite: TilingSprite
  private readonly lightningSprite: Sprite

  private rain = 0
  private snow = 0
  private fogAmount = 0
  private flash = 0
  /** Milliseconds since the last strike; drives the strobe pattern. */
  private flashTime = 0
  /** Where the last strike sits, as a fraction of the width. */
  private flashX = 0.68
  private time = 0
  private width = 1
  private height = 1
  private readonly random: () => number

  constructor(textures: WeatherTextures, random: () => number) {
    this.random = random
    const bounds = new Rectangle(-200, -200, 2000, 2000)

    this.rainField = new ParticleField({ texture: textures.rain, capacity: 420, bounds }, random)
    this.snowField = new ParticleField({ texture: textures.snow, capacity: 260, bounds }, random)

    this.rainAmbient = new AmbientField(this.rainField, 0, () => ({
      x: -80 + random() * (this.width + 160),
      y: -40,
      options: {
        vx: -90,
        vy: 620 + random() * 220,
        life: 2200,
        size: 0.8 + random() * 0.6,
        alpha: 0.28 + random() * 0.3,
        tint: 0xbdd2e2,
      },
    }))

    this.snowAmbient = new AmbientField(this.snowField, 0, () => ({
      x: -60 + random() * (this.width + 120),
      y: -30,
      options: {
        vx: -22 + random() * 44,
        vy: 42 + random() * 40,
        life: 9000,
        size: 0.4 + random() * 0.8,
        alpha: 0.4 + random() * 0.5,
        tint: 0xffffff,
      },
    }))

    this.fogSprite = new TilingSprite({ texture: textures.fog, width: 1, height: 1 })
    this.fogSprite.alpha = 0

    this.lightningSprite = new Sprite(textures.lightning)
    this.lightningSprite.anchor.set(0.5)
    this.lightningSprite.alpha = 0
    this.lightningSprite.blendMode = 'add'

    this.container.addChild(this.fogSprite, this.rainField.container, this.snowField.container)
    this.container.addChild(this.lightningSprite)
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.fogSprite.width = this.width
    this.fogSprite.height = this.height
    this.rainField.container.boundsArea = new Rectangle(
      -100,
      -100,
      this.width + 200,
      this.height + 200,
    )
    this.snowField.container.boundsArea = new Rectangle(
      -100,
      -100,
      this.width + 200,
      this.height + 200,
    )
  }

  /** How hard the rain is falling, 0 to 1. */
  setRain(amount: number): void {
    this.rain = clamp(amount, 0, 1)
  }

  /** How hard the snow is falling, 0 to 1. */
  setSnow(amount: number): void {
    this.snow = clamp(amount, 0, 1)
  }

  /** How thick the fog is, 0 to 1. */
  setFog(amount: number): void {
    this.fogAmount = clamp(amount, 0, 1)
  }

  /** Strike the lightning. */
  strike(): void {
    this.flash = 1
    this.flashTime = 0
    // A bolt is never twice in the same place.
    this.flashX = 0.5 + this.random() * 0.38
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    this.rainAmbient.rate = this.rain * 180
    this.snowAmbient.rate = this.snow * 70
    this.rainAmbient.update(dtMs)
    this.snowAmbient.update(dtMs)

    this.fogSprite.alpha = this.fogAmount * 0.75
    this.fogSprite.tilePosition.x = (this.time * 14) % 256
    this.fogSprite.tilePosition.y = Math.sin(this.time * 0.2) * 10

    if (this.flash > 0) {
      this.flashTime += dtMs
      // A strike reads as a double strobe: a hard first spike, a beat of
      // dark, a second spike, then the glow washes out.
      this.flash = Math.max(0, 1 - this.flashTime / FLASH_MS)
      const spike =
        this.flashTime < 90
          ? 1
          : this.flashTime < 150
            ? 0.25
            : this.flashTime < 260
              ? 0.8
              : Math.max(0, 1 - (this.flashTime - 260) / (FLASH_MS - 260))
      this.lightningSprite.alpha = this.flash * spike * 0.9
      this.lightningSprite.x = this.width * this.flashX
      this.lightningSprite.y = this.height * 0.16
    } else {
      this.lightningSprite.alpha = 0
    }
  }

  /** Remove every weather effect. */
  clear(): void {
    this.rain = 0
    this.snow = 0
    this.fogAmount = 0
    this.rainField.clear()
    this.snowField.clear()
  }
}
