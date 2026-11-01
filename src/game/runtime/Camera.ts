/**
 * The camera: a position, a zoom, and a shake.
 *
 * The camera owns no display objects. It writes into the scene's layers, so a
 * scene that wants a fixed camera simply never moves it.
 */

import { clamp } from './Easing.js'
import type { RenderStack } from './RenderStack.js'

/** Amplitude cap, in pixels: a storm shakes, it does not telegraph. */
const MAX_SHAKE = 16
/** How fast the shake dies away, per second. */
const SHAKE_DECAY = 3.4
/** Shake below this amplitude reads as still. */
const SHAKE_FLOOR = 0.05

export class Camera {
  /** World-space point the camera is centred on. */
  x = 0
  y = 0
  zoom = 1

  /** Where the camera is heading. */
  targetX = 0
  targetY = 0
  targetZoom = 1

  /** How much slower the backdrop moves than the world, 0 = locked, 1 = same. */
  parallax = 0.35

  /**
   * How much the interface layer follows the camera.
   *
   * Zero keeps the instruments pinned to the frame, which is what a gauge and
   * a compass want: they are read against the world, not carried by it.
   */
  interfaceFollow = 0

  /**
   * How far the camera may travel before the edge of the drawing shows.
   *
   * The world is a picture, and a picture has edges. When the camera pans,
   * the drawing is drawn wider than the frame by this much on each side, and
   * the camera is not allowed to travel further than it. A scene with no
   * margin has no room to move and its camera stays put.
   */
  margin = 0

  /** Shake amplitude in pixels; decays on its own. */
  shake = 0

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

  /** Kick the camera. Amount is in pixels of displacement. */
  kick(amount: number): void {
    this.shake = Math.min(MAX_SHAKE, this.shake + amount)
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

    // The shake dies away exponentially, so a kick fades instead of stopping.
    if (this.shake > 0) {
      this.shake *= Math.exp(-SHAKE_DECAY * dtSeconds)
      if (this.shake < SHAKE_FLOOR) this.shake = 0
    }
  }

  /** Writes the camera's transform into the scene's layers. */
  apply(stack: RenderStack): void {
    const shakeX = this.shake > 0 ? this.noise(this.shakePhase * 47) * this.shake : 0
    const shakeY = this.shake > 0 ? this.noise(this.shakePhase * 47 + 1.7) * this.shake : 0

    stack.world.scale.set(this.zoom)
    stack.world.x = -this.x * this.zoom + shakeX
    stack.world.y = -this.y * this.zoom + shakeY

    stack.backdrop.scale.set(this.zoom)
    stack.backdrop.x = -this.x * this.zoom * this.parallax + shakeX * 0.3
    stack.backdrop.y = -this.y * this.zoom * this.parallax + shakeY * 0.3

    stack.actors.scale.set(this.zoom)
    stack.actors.x = -this.x * this.zoom + shakeX
    stack.actors.y = -this.y * this.zoom + shakeY

    stack.interface.scale.set(this.zoom)
    stack.interface.x = -this.x * this.zoom * this.interfaceFollow + shakeX
    stack.interface.y = -this.y * this.zoom * this.interfaceFollow + shakeY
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
