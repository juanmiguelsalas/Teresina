/**
 * The camera: a position, a zoom, and a shake.
 *
 * The camera owns no display objects. It writes into the scene's layers, so a
 * scene that wants a fixed camera simply never moves it.
 */

import { clamp } from './Easing.js'
import type { RenderStack } from './RenderStack.js'
import { respectsReducedMotion } from './motion.js'

/** Amplitude cap, in pixels: a storm shakes, it does not telegraph. */
const MAX_SHAKE = 16
/** How fast the shake dies away, per second. */
const SHAKE_DECAY = 3.4
/** Shake below this amplitude reads as still. */
const SHAKE_FLOOR = 0.05

/** Trauma shake parameters. */
const TRAUMA_DECAY = 2.0 // trauma decays per second
const MAX_TRAUMA = 1.0
const MAX_TRAUMA_OFFSET = 12 // max pixel offset at trauma=1

export class Camera {
  /** World-space point the camera is centred on. */
  x = 0
  y = 0
  zoom = 1

  /** Where the camera is heading. */
  targetX = 0
  targetY = 0
  targetZoom = 1

  /** Parallax factors for each layer. */
  parallaxBackdrop = 0.1
  parallaxSea = 0.5
  parallaxActors = 1.0
  parallaxInterface = 0.0

  /** How far the camera may travel before the edge of the drawing shows. */
  margin = 0

  /** Legacy shake amplitude (deprecated, use trauma). */
  shake = 0

  /** Trauma shake: 0 = calm, 1 = maximum. */
  trauma = 0

  /** Seconds since the camera was created; drives the shake's noise. */
  time = 0

  private shakePhase = 0

  /** Move the camera toward a world point. */
  lookAt(x: number, y: number): void {
    this.targetX = x
    this.targetY = y
  }

  /** Snap the camera to a world point with no easing. */
  set(x: number, y: number): void {
    this.x = x
    this.y = y
    this.targetX = x
    this.targetY = y
  }

  setZoom(zoom: number): void {
    this.targetZoom = clamp(zoom, 0.25, 4)
  }

  /** Kick the camera (legacy). Amount is in pixels of displacement. */
  kick(amount: number): void {
    this.shake = Math.min(MAX_SHAKE, this.shake + amount)
  }

  /** Add trauma: 0 to 1. A cannon hit might be 0.3, a storm wave 0.6. */
  addTrauma(amount: number): void {
    this.trauma = Math.min(MAX_TRAUMA, this.trauma + amount)
  }

  update(dtSeconds: number): void {
    this.time += dtSeconds
    this.shakePhase += dtSeconds

    const easeRate = 6
    const t = 1 - Math.exp(-easeRate * dtSeconds)
    this.x += (this.targetX - this.x) * t
    this.y += (this.targetY - this.y) * t
    this.zoom += (this.targetZoom - this.zoom) * t

    // The camera never travels past the edge of the drawing.
    this.x = clamp(this.x, -this.margin, this.margin)
    this.y = clamp(this.y, -this.margin, this.margin)
    this.targetX = clamp(this.targetX, -this.margin, this.margin)
    this.targetY = clamp(this.targetY, -this.margin, this.margin)

    // Trauma shake: trauma² * maxOffset * perlin(time)
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - dtSeconds * TRAUMA_DECAY)
    }

    // Legacy shake decay
    if (this.shake > 0) {
      this.shake *= Math.exp(-SHAKE_DECAY * dtSeconds)
      if (this.shake < SHAKE_FLOOR) this.shake = 0
    }
  }

  /** Writes the camera's transform into the scene's layers. */
  apply(stack: RenderStack): void {
    const reduced = respectsReducedMotion()

    // Trauma shake offset
    let shakeX = 0
    let shakeY = 0
    if (!reduced) {
      const traumaAmount = this.trauma * this.trauma * MAX_TRAUMA_OFFSET
      shakeX = this.noise(this.shakePhase * 47) * traumaAmount
      shakeY = this.noise(this.shakePhase * 47 + 1.7) * traumaAmount

      // Legacy shake (for backwards compatibility)
      if (this.shake > 0) {
        shakeX += this.noise(this.shakePhase * 47) * this.shake
        shakeY += this.noise(this.shakePhase * 47 + 1.7) * this.shake
      }
    }

    stack.world.scale.set(this.zoom)
    stack.world.x = -this.x * this.zoom + shakeX
    stack.world.y = -this.y * this.zoom + shakeY

    // Parallax layers
    stack.backdrop.scale.set(this.zoom)
    stack.backdrop.x = -this.x * this.zoom * this.parallaxBackdrop + shakeX * this.parallaxBackdrop
    stack.backdrop.y = -this.y * this.zoom * this.parallaxBackdrop + shakeY * this.parallaxBackdrop

    stack.actors.scale.set(this.zoom)
    stack.actors.x = -this.x * this.zoom * this.parallaxActors + shakeX
    stack.actors.y = -this.y * this.zoom * this.parallaxActors + shakeY

    stack.interface.scale.set(this.zoom)
    stack.interface.x = -this.x * this.zoom * this.parallaxInterface + shakeX
    stack.interface.y = -this.y * this.zoom * this.parallaxInterface + shakeY
  }

  /**
   * Layered value noise in [-1, 1].
   *
   * Two frequencies: a fast judder that reads as impact and a slow sway that
   * reads as the sea moving under it. One frequency alone reads as a rattle.
   */
  private noise(phase: number): number {
    const fast = this.hash(phase)
    const slow = this.hash(phase * 0.23 + 5.1)
    return fast * 0.7 + slow * 0.3
  }

  /** Deterministic hash noise in [-1, 1]. */
  private hash(phase: number): number {
    const a = Math.sin(phase * 1.7) * 43758.5453
    const b = Math.sin(phase * 2.9 + 1.3) * 12345.6789
    return a - Math.floor(a) + (b - Math.floor(b)) - 1
  }
}
