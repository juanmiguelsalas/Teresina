/**
 * Particle fields.
 *
 * A field owns one `ParticleContainer`, one texture, and a pool of particles
 * that are recycled rather than allocated. Everything here follows the v8
 * rules that the old layer got wrong:
 *
 *   - the container's `boundsArea` is always set, because v8 does not compute
 *     particle bounds
 *   - scale is a vertex transform, so a field that animates size asks for
 *     `vertex: true`; there is no `scale` dynamic property in v8
 *   - every position, colour and vertex change is written to the particle
 *     itself, and the container re-uploads it on the next frame
 */

import { Particle, ParticleContainer, type Rectangle, type Texture } from 'pixi.js'
import { clamp } from '../runtime/Easing.js'

export interface ParticleFieldOptions {
  texture: Texture
  /** How many particles the field can hold. */
  capacity: number
  /** The area the particles live in. */
  bounds: Rectangle
  /** Whether size changes each frame. Costs a vertex rebuild. */
  animateSize?: boolean
  /** Whether particles spin each frame. */
  animateRotation?: boolean
  /** Whether colour and opacity change each frame. */
  animateColor?: boolean
}

interface ParticleState {
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  spin: number
  alpha: number
  tint: number
  gravity: number
  drag: number
}

export interface SpawnOptions {
  vx?: number
  vy?: number
  life?: number
  size?: number
  spin?: number
  alpha?: number
  tint?: number
  gravity?: number
  drag?: number
}

export class ParticleField {
  readonly container: ParticleContainer
  private readonly particles: Particle[] = []
  private readonly states: ParticleState[] = []
  private readonly texture: Texture
  private readonly capacity: number
  private readonly random: () => number
  private readonly animateSize: boolean
  private cursor = 0

  constructor(options: ParticleFieldOptions, random: () => number) {
    this.texture = options.texture
    this.capacity = options.capacity
    this.random = random
    this.animateSize = options.animateSize ?? false

    this.container = new ParticleContainer({
      dynamicProperties: {
        position: true,
        vertex: options.animateSize ?? false,
        rotation: options.animateRotation ?? false,
        color: options.animateColor ?? true,
      },
    })
    this.container.boundsArea = options.bounds

    for (let i = 0; i < options.capacity; i++) {
      const particle = new Particle({
        texture: this.texture,
        anchorX: 0.5,
        anchorY: 0.5,
        alpha: 0,
      })
      particle.x = -9999
      particle.y = -9999
      this.container.addParticle(particle)
      this.particles.push(particle)
      this.states.push({
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 1,
        spin: 0,
        alpha: 1,
        tint: 0xffffff,
        gravity: 0,
        drag: 0,
      })
    }
  }

  /** The number of particles currently alive. */
  get alive(): number {
    let count = 0
    for (const state of this.states) if (state.life > 0) count++
    return count
  }

  /** Put a particle into the world. The oldest particle is recycled if full. */
  spawn(x: number, y: number, options: SpawnOptions = {}): void {
    const index = this.cursor
    this.cursor = (this.cursor + 1) % this.capacity

    const particle = this.particles[index]!
    const state = this.states[index]!

    state.vx = options.vx ?? 0
    state.vy = options.vy ?? 0
    state.life = options.life ?? 1000
    state.maxLife = state.life
    state.size = options.size ?? 1
    state.spin = options.spin ?? 0
    state.alpha = options.alpha ?? 1
    state.tint = options.tint ?? 0xffffff
    state.gravity = options.gravity ?? 0
    state.drag = options.drag ?? 0

    particle.x = x
    particle.y = y
    particle.scaleX = state.size
    particle.scaleY = state.size
    particle.rotation = 0
    particle.tint = state.tint
    particle.alpha = state.alpha
  }

  /** Advance the field. */
  update(dtMs: number): void {
    const dt = dtMs / 1000

    for (let i = 0; i < this.particles.length; i++) {
      const particle = this.particles[i]!
      const state = this.states[i]!

      if (state.life <= 0) continue

      state.life -= dtMs
      if (state.life <= 0) {
        particle.alpha = 0
        particle.x = -9999
        particle.y = -9999
        continue
      }

      if (state.drag > 0) {
        const factor = Math.exp(-state.drag * dt)
        state.vx *= factor
        state.vy *= factor
      }
      state.vy += state.gravity * dt

      particle.x += state.vx * dt
      particle.y += state.vy * dt
      particle.rotation += state.spin * dt

      // An envelope: a quick bloom in, a slow wash out. A particle that
      // simply counts down reads as a light being switched off.
      const remaining = state.life / state.maxLife
      const age = 1 - remaining
      const fadeIn = clamp(age / 0.1, 0, 1)
      const fadeOut = clamp(remaining / 0.35, 0, 1)
      particle.alpha = state.alpha * Math.min(fadeIn, fadeOut)

      if (this.animateSize) {
        const scale = state.size * (0.5 + 0.5 * fadeOut) * (0.6 + 0.4 * fadeIn)
        particle.scaleX = scale
        particle.scaleY = scale
      }
    }
  }

  /** Kill every particle. */
  clear(): void {
    for (let i = 0; i < this.particles.length; i++) {
      const particle = this.particles[i]!
      const state = this.states[i]!
      state.life = 0
      particle.alpha = 0
      particle.x = -9999
      particle.y = -9999
    }
  }

  /** A random point inside the field's bounds. */
  randomPoint(): { x: number; y: number } {
    const bounds = this.container.boundsArea
    return {
      x: bounds.x + this.random() * bounds.width,
      y: bounds.y + this.random() * bounds.height,
    }
  }
}

/**
 * A field that keeps a steady population alive — rain, snow, spray, dust.
 * The emitters are cheap: a particle is respawned the moment it dies.
 */
export class AmbientField {
  readonly field: ParticleField
  /** How many particles are spawned each second. */
  rate: number
  private accumulator = 0
  private readonly spawnAt: () => { x: number; y: number; options: SpawnOptions }

  constructor(
    field: ParticleField,
    ratePerSecond: number,
    spawnAt: () => { x: number; y: number; options: SpawnOptions },
  ) {
    this.field = field
    this.rate = ratePerSecond
    this.spawnAt = spawnAt
  }

  update(dtMs: number): void {
    this.accumulator += (dtMs / 1000) * this.rate
    while (this.accumulator >= 1) {
      this.accumulator -= 1
      const { x, y, options } = this.spawnAt()
      this.field.spawn(x, y, options)
    }
    this.field.update(dtMs)
  }

  clear(): void {
    this.field.clear()
    this.accumulator = 0
  }
}
