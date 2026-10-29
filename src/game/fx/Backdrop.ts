/**
 * The backdrop: the plate the scene is built on.
 *
 * Every scene starts from one of the eighteen hand-coloured engravings. The
 * backdrop covers the stage the way a printed plate would fill a frame, and
 * carries a slow drift so the picture is never quite still. The camera's
 * parallax moves it more slowly than the world, which is what makes the
 * procedural layers feel like they are in front of it.
 */

import { Container, Sprite, type Texture } from 'pixi.js'

export interface BackdropOptions {
  /** How much the picture drifts, in pixels per second. */
  drift?: number
  /** A warm glow laid over the picture, breathing. */
  glow?: Texture
  /** The glow's colour. */
  glowTint?: number
  /** How strong the glow is, 0 to 1. */
  glowStrength?: number
}

export class Backdrop {
  readonly container = new Container()

  private readonly plate = new Sprite()
  private readonly glow = new Sprite()
  private texture: Texture | null = null
  private width = 1
  private height = 1
  private drift = 6
  private driftX = 0
  private driftY = 0
  private time = 0
  private glowStrength = 0
  private glowTint = 0xffd9a0
  private hasGlow = false

  constructor(options: BackdropOptions = {}) {
    this.drift = options.drift ?? 6
    this.glowStrength = options.glowStrength ?? 0
    this.glowTint = options.glowTint ?? 0xffd9a0

    this.plate.anchor.set(0.5, 0.5)
    this.glow.anchor.set(0.5)
    this.glow.blendMode = 'add'
    this.glow.alpha = 0

    this.container.addChild(this.plate)
    if (options.glow) {
      this.glow.texture = options.glow
      this.hasGlow = true
      this.container.addChild(this.glow)
    }
  }

  /** Put a plate behind the scene. */
  setTexture(texture: Texture): void {
    this.texture = texture
    this.plate.texture = texture
    this.layout()
  }

  /** The plate currently in use, if any. */
  get currentTexture(): Texture | null {
    return this.texture
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.layout()
  }

  /** Fade the glow in or out. */
  setGlowStrength(strength: number): void {
    this.glowStrength = strength
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    this.driftX += this.drift * dt
    this.driftY += Math.sin(this.time * 0.18) * this.drift * 0.22 * dt

    this.plate.x = this.width * 0.5 + Math.sin(this.driftX * 0.12) * this.drift * 2.4
    this.plate.y = this.height * 0.5 + this.driftY

    if (this.hasGlow) {
      const breathe = 0.5 + Math.sin(this.time * 0.42) * 0.5
      this.glow.alpha = this.glowStrength * (0.55 + breathe * 0.45)
      this.glow.tint = this.glowTint
    }
  }

  private layout(): void {
    if (!this.texture) return

    const texture = this.texture
    const textureWidth = texture.width || 1
    const textureHeight = texture.height || 1
    const scale = Math.max(this.width / textureWidth, this.height / textureHeight)

    this.plate.scale.set(scale)
    this.plate.x = this.width * 0.5
    this.plate.y = this.height * 0.5

    if (this.hasGlow) {
      this.glow.width = this.width * 1.5
      this.glow.height = this.width * 1.5
      this.glow.x = this.width * 0.32
      this.glow.y = this.height * 0.3
    }
  }
}
