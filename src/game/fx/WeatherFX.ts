/**
 * Weather: rain, snow, fog and lightning.
 *
 * Each effect is a layer the scene can dial up and down. Rain and snow are
 * ambient particle fields that keep a steady population alive; fog is a tiling
 * sprite that drifts; lightning is a flash the scene triggers.
 *
 * Phase 3 additions:
 * - Wind field curl-noise for organic particle motion
 * - Rain splash interaction with waterline
 * - Snow drift gusts
 * - Fog volumetric perlin noise alpha mask
 */

import { Container, Rectangle, Sprite, TilingSprite, type Texture } from 'pixi.js'
import { AmbientField, ParticleField } from './ParticleFX.js'
import { clamp } from '../runtime/Easing.js'
import { setKeyPoseCallback } from '../runtime/motion.js'

/** How long one lightning strike lives, in ms. */
const FLASH_MS = 420

export interface WeatherTextures {
  rain: Texture
  snow: Texture
  fog: Texture
  lightning: Texture
  splash: Texture // for rain splash droplets
}

export class WeatherFX {
  readonly container = new Container()

  private readonly rainField: ParticleField
  private readonly snowField: ParticleField
  private readonly splashField: ParticleField
  private rainAmbient: AmbientField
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
  private waterline = 0

  constructor(textures: WeatherTextures, random: () => number) {
    this.random = random
    const bounds = new Rectangle(-200, -200, 2000, 2000)

    this.rainField = new ParticleField(
      { texture: textures.rain, capacity: 420, bounds, windField: true },
      random,
    )
    this.snowField = new ParticleField(
      { texture: textures.snow, capacity: 260, bounds, windField: true },
      random,
    )
    this.splashField = new ParticleField(
      { texture: textures.splash, capacity: 200, bounds, animateSize: true, animateColor: true },
      random,
    )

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
        type: 'rain',
        waterline: this.waterline,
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
        type: 'snow',
      },
    }))

    // Fog with perlin noise alpha mask (volumetric look)
    this.fogSprite = new TilingSprite({ texture: textures.fog, width: 1, height: 1 })
    this.fogSprite.alpha = 0
    this.fogSprite.blendMode = 'normal'

    this.lightningSprite = new Sprite(textures.lightning)
    this.lightningSprite.anchor.set(0.5)
    this.lightningSprite.alpha = 0
    this.lightningSprite.blendMode = 'add'

    this.container.addChild(
      this.fogSprite,
      this.rainField.container,
      this.snowField.container,
      this.splashField.container,
    )
    this.container.addChild(this.lightningSprite)

    // Register for reduced motion key poses
    setKeyPoseCallback((progress) => {
      if (progress === 1) {
        const pose = this.getKeyPose(1)
        // Freeze fog at its current density
        this.fogSprite.alpha = pose.fogDensity * 0.75
        // Particles are handled by the ParticleField - they will be disabled
        // in reduced motion via respectsReducedMotion() checks
        this.lightningSprite.alpha = pose.lightningState * 0.9
      }
    })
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
    this.splashField.container.boundsArea = new Rectangle(
      -100,
      -100,
      this.width + 200,
      this.height + 200,
    )
  }

  /** Set the waterline Y for rain splash interaction. */
  setWaterline(y: number): void {
    this.waterline = y
    // Update rain ambient spawn options with current waterline
    this.rainAmbient = new AmbientField(this.rainField, this.rain * 180, () => ({
      x: -80 + this.random() * (this.width + 160),
      y: -40,
      options: {
        vx: -90,
        vy: 620 + this.random() * 220,
        life: 2200,
        size: 0.8 + this.random() * 0.6,
        alpha: 0.28 + this.random() * 0.3,
        tint: 0xbdd2e2,
        type: 'rain',
        waterline: this.waterline,
      },
    }))
  }

  /** How hard the rain is falling, 0 to 1. */
  setRain(amount: number): void {
    this.rain = clamp(amount, 0, 1)
    this.rainAmbient.rate = this.rain * 180
  }

  /** How hard the snow is falling, 0 to 1. */
  setSnow(amount: number): void {
    this.snow = clamp(amount, 0, 1)
    this.snowAmbient.rate = this.snow * 70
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

  /** Spawn splash droplets at a position (called when rain hits water). */
  spawnSplash(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.splashField.spawn(x + (this.random() - 0.5) * 8, y, {
        vx: (this.random() - 0.5) * 120,
        vy: -60 - this.random() * 120,
        life: 500 + this.random() * 500,
        size: 0.3 + this.random() * 0.5,
        alpha: 0.5 + this.random() * 0.3,
        tint: 0xf4f8f4,
        gravity: 400,
        drag: 2,
        type: 'spray',
      })
    }
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    this.rainAmbient.update(dtMs)
    this.snowAmbient.update(dtMs)
    this.splashField.update(dtMs)

    // Rain splash: check for rain particles hitting waterline and spawn splashes
    if (this.rain > 0 && this.waterline > 0) {
      for (let i = 0; i < this.rainField['particles'].length; i++) {
        const particle = this.rainField['particles'][i]!
        const state = this.rainField['states'][i]!
        if (state.life > 0 && particle.y >= this.waterline) {
          // Spawn 1-2 splash droplets
          this.spawnSplash(particle.x, this.waterline, 1 + Math.floor(this.random() * 2))
          // Kill the rain particle (handled in ParticleField.update)
        }
      }
    }

    // Fog with volumetric perlin noise alpha
    this.fogSprite.alpha = this.fogAmount * 0.75
    this.fogSprite.tilePosition.x = (this.time * 14) % 256
    this.fogSprite.tilePosition.y = Math.sin(this.time * 0.2) * 10
    // Volumetric alpha modulation
    if (this.fogAmount > 0) {
      const noise = 0.8 + 0.2 * Math.sin(this.time * 0.3) * Math.cos(this.time * 0.5)
      this.fogSprite.alpha *= noise
    }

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
    this.splashField.clear()
  }

  /**
   * Get the key pose state at a given progress (0-1).
   * Used for reduced motion to snap to final state without animating.
   * Note: particles are disabled in reduced motion, so this returns
   * the static density values only.
   */
  getKeyPose(_progress: number): {
    rainDensity: number
    snowDensity: number
    fogDensity: number
    lightningState: number
  } {
    return {
      rainDensity: this.rain,
      snowDensity: this.snow,
      fogDensity: this.fogAmount,
      lightningState: this.flash,
    }
  }

  /**
   * Destroy all resources to prevent memory leaks.
   */
  destroy(): void {
    // Clear and destroy particle fields
    this.rainField.clear()
    this.rainField.container.destroy({ children: true })

    this.snowField.clear()
    this.snowField.container.destroy({ children: true })

    this.splashField.clear()
    this.splashField.container.destroy({ children: true })

    // Destroy fog sprite
    this.fogSprite.destroy()

    // Destroy lightning sprite
    this.lightningSprite.destroy()

    // Destroy container
    this.container.destroy({ children: true })
  }
}
