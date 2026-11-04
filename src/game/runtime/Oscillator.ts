/**
 * Spring-damper oscillator system for layered physical motion.
 *
 * A lightweight second-order system: position, velocity, stiffness, damping, mass.
 * Used for boat degrees of freedom, rigging pendulums, and camera trauma.
 */

export class SpringDamper {
  position = 0
  velocity = 0
  private stiffness: number
  private damping: number
  private mass: number

  constructor(stiffness: number, damping: number, mass: number) {
    this.stiffness = stiffness
    this.damping = damping
    this.mass = mass
  }

  /** Advance the oscillator by dt seconds toward target (default 0). Returns new position. */
  update(dt: number, target = 0): number {
    if (dt <= 0) return this.position

    // Spring force: -k * (x - target)
    // Damping force: -d * v
    // Acceleration: force / mass
    const displacement = this.position - target
    const springForce = -this.stiffness * displacement
    const dampingForce = -this.damping * this.velocity
    const acceleration = (springForce + dampingForce) / this.mass

    // Semi-implicit Euler for stability
    this.velocity += acceleration * dt
    this.position += this.velocity * dt

    return this.position
  }

  /** Reset to rest at zero. */
  reset(): void {
    this.position = 0
    this.velocity = 0
  }

  /** Set oscillator state directly. */
  setState(position: number, velocity: number): void {
    this.position = position
    this.velocity = velocity
  }

  /** Get current state. */
  getState(): { position: number; velocity: number } {
    return { position: this.position, velocity: this.velocity }
  }
}

/** Factory for common oscillator presets. */
export function createOscillator(stiffness: number, damping: number, mass: number): SpringDamper {
  return new SpringDamper(stiffness, damping, mass)
}

/** Pre-tuned oscillators for boat degrees of freedom. */
export const OscillatorPresets = {
  /** Heave (bob) - driven by swell encounter frequency. */
  heave: (encounterFreq: number) =>
    createOscillator(
      (2 * Math.PI * encounterFreq) ** 2, // stiffness = ω²
      2 * 0.15 * (2 * Math.PI * encounterFreq), // damping = 2ζω, ζ=0.15 light
      1,
    ),

  /** Roll - driven by swell + wind heel + hull damping. */
  roll: (encounterFreq: number) =>
    createOscillator(
      (2 * Math.PI * encounterFreq * 0.9) ** 2,
      2 * 0.25 * (2 * Math.PI * encounterFreq * 0.9), // ζ=0.25 more hull damping
      1,
    ),

  /** Pitch - driven by wave encounter (wavelength vs boat length). */
  pitch: (encounterFreq: number) =>
    createOscillator(
      (2 * Math.PI * encounterFreq * 1.1) ** 2,
      2 * 0.2 * (2 * Math.PI * encounterFreq * 1.1), // ζ=0.2
      1,
    ),

  /** Yaw - slight weathervaning from wind. */
  yaw: () =>
    createOscillator(
      (2 * Math.PI * 0.08) ** 2, // very slow ~12s period
      2 * 0.4 * (2 * Math.PI * 0.08), // ζ=0.4 heavy damping
      1,
    ),

  /** Heel - quasi-static from wind force, with roll coupling. */
  heel: () =>
    createOscillator(
      (2 * Math.PI * 0.3) ** 2, // ~3s response
      2 * 0.6 * (2 * Math.PI * 0.3), // ζ=0.6 critically damped-ish
      1,
    ),

  /** Mast bend - fast response to strain. */
  mastBend: () => createOscillator((2 * Math.PI * 1.5) ** 2, 2 * 0.3 * (2 * Math.PI * 1.5), 1),

  /** Yard swing - pendulum ~2.5s period. */
  yardSwing: () =>
    createOscillator(
      (2 * Math.PI * 0.4) ** 2,
      2 * 0.1 * (2 * Math.PI * 0.4), // ζ=0.1 light damping
      1,
    ),

  /** Sail luffing - high frequency 3-5 Hz shake. */
  sailLuff: () =>
    createOscillator(
      (2 * Math.PI * 4) ** 2,
      2 * 0.05 * (2 * Math.PI * 4), // ζ=0.05 very light
      1,
    ),

  /** Camera trauma - springy recovery. */
  trauma: () => createOscillator((2 * Math.PI * 6) ** 2, 2 * 0.35 * (2 * Math.PI * 6), 1),
}
