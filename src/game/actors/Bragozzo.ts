/**
 * The bragozzo.
 *
 * A Venetian fishing boat: a broad flat hull, one raked mast, a lug sail that
 * hangs from a yard, and the trawl gear aft. It is drawn rather than
 * photographed — the project has no sprite sheet, and a hand-drawn boat in the
 * same ink-and-wash language as the plates belongs to the pictures more than a
 * cut-out would.
 *
 * The boat is the only thing in the sea scene that moves on its own, so it
 * carries its own state: the swell it is riding, the trim of the sail, the
 * strain in the rigging, the net going out and coming back, and the crates
 * stacking up in the hold as the day fills.
 */

import { Container, Graphics, GraphicsPath, Sprite, type Texture } from 'pixi.js'
import type { SailTrim, WindDirection } from '../../core/types.js'
import { clamp, lerp, Easings } from '../runtime/Easing.js'
import { ParticleField } from '../fx/ParticleFX.js'
import { Rectangle } from 'pixi.js'
import { respectsReducedMotion, setKeyPoseCallback } from '../runtime/motion.js'
import type { SpringDamper } from '../runtime/Oscillator.js'
import { OscillatorPresets } from '../runtime/Oscillator.js'

/** The palette of the ink-and-wash plates. */
const HULL = 0x6b4a35
const HULL_DARK = 0x3f2c20
const HULL_LIGHT = 0x8d6a4c
const INK = 0x241b14
const SAIL = 0xe4d6b8
const SAIL_SHADE = 0xc7b591
const NET = 0x6d6247

export interface BragozzoOptions {
  /** Texture for a single foam wisp in the wake. */
  foam: Texture
  /** Texture for one fish crate. */
  crate: Texture
  random: () => number
}

interface Crate {
  sprite: Sprite
  landed: boolean
  /** Toss motion, in pixels per second. */
  vx: number
  vy: number
  /** Tumble while airborne, in radians per second. */
  spin: number
  /** One landing bounce is allowed before the crate settles. */
  bounced: boolean
  /** Settle wobble timer, in seconds. */
  settleTimer: number
  /** Total settle duration, in seconds. */
  settleDuration: number
  /** Stack compression animation timer. */
  compressTimer: number
  /** Stack compression target offset. */
  compressOffset: number
}

/** Gravity on a tossed crate, in pixels per second². */
const CRATE_GRAVITY = 620
/** Where a crate in the hold comes to rest, in hold-layer coordinates. */
const CRATE_REST_Y = -8

export class Bragozzo {
  readonly container = new Container()

  /** The hull and its fittings. */
  readonly hullLayer = new Container()
  /** The sail and the rigging, which move with the wind. */
  readonly rigLayer = new Container()
  /** The crates stacked in the hold. */
  readonly holdLayer = new Container()
  /** The net, which swings out over the side. */
  readonly netLayer = new Container()

  private readonly hull = new Graphics()
  private readonly hullShade = new Graphics()
  private readonly mast = new Graphics()
  private readonly sail = new Graphics()
  private readonly yard = new Graphics()
  private readonly net = new Graphics()
  private readonly wake: ParticleField
  private readonly crates: Crate[] = []

  // Sail paths (built once at max size, transformed at draw time)
  private readonly sailOutlinePath = new GraphicsPath()
  private readonly sailSeamPaths: GraphicsPath[] = []
  private readonly yardPath = new GraphicsPath()
  private readonly boomPath = new GraphicsPath()

  private crateTexture: Texture
  private random: () => number

  private width = 1
  private height = 1

  private time = 0
  private swell = 0
  private trim: SailTrim = 'balanced'
  private windDirection: WindDirection = 'calm'
  private strain = 0

  /** Boat oscillators for 5 DOF: heave, roll, pitch, yaw, heel. */
  private oscHeave: SpringDamper
  private oscRoll: SpringDamper
  private oscPitch: SpringDamper
  private readonly oscYaw: SpringDamper
  private readonly oscHeel: SpringDamper

  /** Rigging oscillators. */
  private readonly oscMastBend: SpringDamper
  private readonly oscYardSwing: SpringDamper
  private readonly oscSailLuff: SpringDamper

  /** Current encounter frequency from wave spectrum (Hz). */
  private encounterFreq = 0.2

  /** Boat velocity for camera look-ahead. */
  private vx = 0
  private vy = 0
  private prevX = 0
  private prevY = 0

  /** Where the boat sits on the stage, in pixels. */
  private x = 0
  private y = 0
  private scale = 1
  /**
   * How far away the boat is drawn, 1 for close and less for far.
   *
   * This scales the boat's *drawing* and nothing else. Scaling the container
   * would scale the boat's position too, which would drag a boat out to sea
   * up towards the horizon it is supposed to be sailing away from.
   */
  private distance = 1

  /** 0 = net stowed, 1 = net fully out over the side. */
  private netOut = 0
  /** How many crates the hold shows. */
  private holdCount = 0
  private holdTarget = 0

  constructor(options: BragozzoOptions) {
    this.crateTexture = options.crate
    this.random = options.random

    this.wake = new ParticleField(
      {
        texture: options.foam,
        capacity: 180, // increased for bow spray + wake foam
        bounds: new Rectangle(-400, -300, 1200, 900),
        animateSize: true,
        animateColor: true,
        windField: true, // organic dispersion via curl noise
      },
      options.random,
    )

    // Initialize boat oscillators with default encounter frequency
    this.oscHeave = OscillatorPresets.heave(this.encounterFreq)
    this.oscRoll = OscillatorPresets.roll(this.encounterFreq)
    this.oscPitch = OscillatorPresets.pitch(this.encounterFreq)
    this.oscYaw = OscillatorPresets.yaw()
    this.oscHeel = OscillatorPresets.heel()

    // Initialize rigging oscillators
    this.oscMastBend = OscillatorPresets.mastBend()
    this.oscYardSwing = OscillatorPresets.yardSwing()
    this.oscSailLuff = OscillatorPresets.sailLuff()

    this.drawHull()
    this.drawRig()
    this.drawNet()

    this.container.addChild(
      this.wake.container,
      this.netLayer,
      this.hullLayer,
      this.rigLayer,
      this.holdLayer,
    )

    // Register for reduced motion key poses
    setKeyPoseCallback((progress) => {
      if (progress === 1) {
        const pose = this.getKeyPose(1)
        this.hullLayer.rotation = pose.hullRotation
        this.rigLayer.rotation = pose.rigRotation
        this.holdLayer.rotation = pose.hullRotation
        this.netLayer.rotation = pose.hullRotation
        this.netOut = pose.netPosition
        this.drawNet()
        this.drawSail()
        // Crates are already in their final positions
      }
    })
  }

  /** Put the boat on the stage. */
  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)

    this.scale = Math.min(this.width / 720, this.height / 420)
    this.applyScale()

    this.applyPosition()

    this.wake.container.boundsArea = new Rectangle(
      -this.width,
      -this.height * 0.5,
      this.width * 3,
      this.height * 2,
    )
  }

  /** How far away the boat is drawn. */
  setDistance(distance: number): void {
    this.distance = clamp(distance, 0.2, 2)
    this.applyScale()
  }

  private applyScale(): void {
    const scale = this.scale * this.distance
    this.hullLayer.scale.set(scale)
    this.rigLayer.scale.set(scale)
    this.holdLayer.scale.set(scale)
    this.netLayer.scale.set(scale)
  }

  /** Put the boat on the stage, in pixels. */
  setPosition(x: number, y: number): void {
    this.vx = (x - this.prevX) * 60 // approximate per-second velocity (assuming 60fps)
    this.vy = (y - this.prevY) * 60
    this.prevX = this.x
    this.prevY = this.y
    this.x = x
    this.y = y
    this.applyPosition()
  }

  /** Current boat velocity in pixels per second. */
  get velocityX(): number {
    return this.vx
  }

  get velocityY(): number {
    return this.vy
  }

  /** How big the sea is running, 0 to 3. */
  setSwell(swell: number): void {
    this.swell = clamp(swell, 0, 3)
    // Update encounter frequency from swell (peak period Tp ≈ 4-10s for Adriatic)
    // Tp decreases as swell increases: calm=10s, rough=4s
    const Tp = 10 - this.swell * 2 // 10s -> 4s
    this.encounterFreq = 1 / Tp
    // Recreate oscillators with new frequency
    this.oscHeave = OscillatorPresets.heave(this.encounterFreq)
    this.oscRoll = OscillatorPresets.roll(this.encounterFreq)
    this.oscPitch = OscillatorPresets.pitch(this.encounterFreq)
  }

  /** How the sail is trimmed. */
  setTrim(trim: SailTrim): void {
    this.trim = trim
  }

  /** Which way the wind is coming from. */
  setWind(direction: WindDirection): void {
    this.windDirection = direction
  }

  /** How hard the rigging is pulling, 0 to 1. */
  setStrain(strain: number): void {
    this.strain = clamp(strain, 0, 1)
  }

  /** How many crates the hold is carrying. */
  setHoldCount(count: number): void {
    this.holdTarget = Math.max(0, Math.floor(count))
  }

  /** Send the net out, 0 to 1. */
  setNetOut(t: number): void {
    this.netOut = clamp(t, 0, 1)
    this.drawNet()
  }

  /** The current net position, 0 to 1. */
  get netPosition(): number {
    return this.netOut
  }

  /**
   * Get the key pose state at a given progress (0-1).
   * Used for reduced motion to snap to final state without animating.
   */
  getKeyPose(_progress: number): {
    hullRotation: number
    rigRotation: number
    sailBelly: number
    netPosition: number
    cratePositions: { x: number; y: number; rotation: number }[]
  } {
    const windPush = this.windPush()
    const hullRotation = 0 // roll + heel at rest
    const rigRotation = windPush * 0.02 // slight static heel
    const sailBelly = this.trim === 'full' ? 20 : this.trim === 'balanced' ? 14 : 0

    const cratePositions = this.crates.map((c) => ({
      x: c.sprite.x,
      y: c.sprite.y,
      rotation: c.sprite.rotation,
    }))

    return {
      hullRotation,
      rigRotation,
      sailBelly,
      netPosition: this.netOut,
      cratePositions,
    }
  }

  /**
   * Destroy all resources to prevent memory leaks.
   */
  destroy(): void {
    // Destroy wake particle field
    this.wake.container.destroy({ children: true })

    // Destroy crates
    for (const crate of this.crates) {
      crate.sprite.destroy()
    }
    this.crates.length = 0

    // Destroy hull graphics
    this.hull.destroy()
    this.hullShade.destroy()

    // Destroy rig graphics
    this.mast.destroy()
    this.sail.destroy()
    this.yard.destroy()

    // Destroy net
    this.net.destroy()

    // Destroy layers
    this.hullLayer.destroy({ children: true })
    this.rigLayer.destroy({ children: true })
    this.holdLayer.destroy({ children: true })
    this.netLayer.destroy({ children: true })

    // Destroy container
    this.container.destroy({ children: true })
  }

  /** A crate arcs into the hold. Returns false when the hold is full. */
  addCrate(): boolean {
    if (this.holdCount >= this.holdTarget) return false

    const sprite = new Sprite(this.crateTexture)
    sprite.anchor.set(0.5)
    sprite.scale.set(0.62)
    sprite.x = 150
    sprite.y = -34
    sprite.alpha = 0

    this.holdLayer.addChild(sprite)
    this.crates.push({
      sprite,
      landed: false,
      vx: -70 - this.random() * 50,
      vy: -120 - this.random() * 60,
      spin: 2.4 + this.random() * 2.4,
      bounced: false,
      settleTimer: 0,
      settleDuration: 0.3,
      compressTimer: 0,
      compressOffset: 0,
    })
    this.holdCount += 1
    this.layoutCrates()
    return true
  }

  /** Clear the hold. */
  clearHold(): void {
    for (const crate of this.crates) crate.sprite.destroy()
    this.crates.length = 0
    this.holdCount = 0
    this.holdTarget = 0
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    const swell = this.swell
    const reduced = respectsReducedMotion()

    // Calculate wave encounter frequency driving force
    // Heave: driven by swell encounter frequency
    const heaveDrive = reduced
      ? 0
      : Math.sin(this.time * 2 * Math.PI * this.encounterFreq) * (0.8 + swell * 1.2)
    const heave = this.oscHeave.update(dt, heaveDrive)

    // Roll: driven by swell + wind heel + hull damping
    const rollDrive = reduced
      ? 0
      : Math.sin(this.time * 2 * Math.PI * this.encounterFreq * 0.9 + 0.9) * (0.004 + swell * 0.01)
    const roll = this.oscRoll.update(dt, rollDrive)

    // Pitch: driven by wave encounter (wavelength vs boat length)
    const pitchDrive = reduced
      ? 0
      : Math.cos(this.time * 2 * Math.PI * this.encounterFreq * 1.1) * (0.003 + swell * 0.007)
    const pitch = this.oscPitch.update(dt, pitchDrive)

    // Yaw: slight weathervaning from wind
    const windPush = this.windPush()
    const yawDrive = reduced ? 0 : windPush * 0.0015 * (1 + swell * 0.3)
    const yaw = this.oscYaw.update(dt, yawDrive)

    // Heel: quasi-static from wind force × sail area × arm, with roll coupling
    const heelTarget = windPush * (0.016 + swell * 0.006) + roll * 0.3
    const heel = this.oscHeel.update(dt, heelTarget)

    // Rigging secondary motion
    // Mast bend: proportional to heel * strain * swell
    const mastBendTarget = heel * this.strain * (0.5 + swell * 0.5) * 0.02
    const mastBend = this.oscMastBend.update(dt, mastBendTarget)

    // Yard swing: independent pendulum (period ~2.5s) driven by roll + wind gusts
    const yardSwingDrive = roll * 1.5 + windPush * 0.008 * (1 + this.strain)
    const yardSwing = this.oscYardSwing.update(dt, yardSwingDrive)

    // Sail luffing: when trimmed === 'reefed' and strain > 0.7, add high-frequency shake
    if (this.trim === 'reefed' && this.strain > 0.7 && !reduced) {
      this.oscSailLuff.update(dt, Math.sin(this.time * 2 * Math.PI * 4) * 0.003 * this.strain)
    } else {
      this.oscSailLuff.update(dt, 0)
    }

    // Update layer positions
    this.hullLayer.y = this.y + heave
    this.rigLayer.y = this.hullLayer.y
    this.holdLayer.y = this.hullLayer.y
    this.netLayer.y = this.hullLayer.y

    // Hull: roll + heel
    this.hullLayer.rotation = roll + heel

    // Rig: rolls more (mass at top) + pitch contribution + heel amplified + yaw + yard swing
    this.rigLayer.rotation = roll + pitch * 0.6 + heel * 1.4 + yaw + yardSwing

    // Mast bend as skew on rig layer
    this.rigLayer.skew.x = mastBend

    // Hold and net follow hull
    this.holdLayer.rotation = roll + heel
    this.netLayer.rotation = roll + heel

    this.drawSail()
    if (this.netOut > 0.01) this.drawNet()

    this.updateWake(dtMs)
    this.updateCrates(dt)
  }

  private updateWake(dtMs: number): void {
    const dt = dtMs / 1000
    const reduced = respectsReducedMotion()

    // Bow spray: spawn rate ∝ boatSpeed² * swell, direction = boatHeading ± 30°
    // Boat speed approximation from chart position change
    const boatSpeed = Math.abs(this.velocityX || 0)
    const bowSprayRate = reduced ? 0 : boatSpeed * boatSpeed * 0.0002 + this.swell * 8

    if (this.random() < bowSprayRate * dt) {
      const heading = this.velocityX >= 0 ? 0 : Math.PI // 0 = right, PI = left
      const angle = heading + ((this.random() - 0.5) * Math.PI) / 3 // ±30°
      const speed = boatSpeed * 0.8 + 20 + this.random() * 30

      this.wake.spawn(this.x + Math.cos(angle) * 50, this.y + 8, {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.5 + 5,
        life: 800 + this.random() * 600,
        size: (0.4 + this.random() * 0.5) * this.distance,
        alpha: 0.3 + this.random() * 0.3,
        tint: 0xf2f5ef,
        gravity: 200,
        drag: 1.5,
        type: 'spray',
      })
    }

    // Wake foam: organic dispersion via curl noise (handled by windField in ParticleField)
    const wakeRate = 6 + this.swell * 12
    if (this.random() < wakeRate * dt) {
      const side = this.random() < 0.5 ? -1 : 1
      this.wake.spawn(this.x + side * (46 + this.random() * 26), this.y + 6 + this.random() * 8, {
        vx: -18 - this.random() * 26 - this.swell * 8,
        vy: 2 + this.random() * 6,
        life: 1100 + this.random() * 900,
        size: (0.5 + this.random() * 0.7) * this.distance,
        alpha: 0.24 + this.random() * 0.3,
        tint: 0xf2f5ef,
        type: 'foam',
      })
    }

    this.wake.update(dtMs)
  }

  private updateCrates(dt: number): void {
    let settled = false
    const reduced = respectsReducedMotion()

    // First pass: update airborne crates and check collisions
    const airborne = this.crates.filter((c) => !c.landed)
    for (let i = 0; i < airborne.length; i++) {
      const a = airborne[i]!
      for (let j = i + 1; j < airborne.length; j++) {
        const b = airborne[j]!
        this.resolveCrateCollision(a, b, dt)
      }
    }

    for (const crate of this.crates) {
      const sprite = crate.sprite

      if (!crate.landed) {
        sprite.alpha = Math.min(1, sprite.alpha + dt * 4)
        sprite.x += crate.vx * dt
        sprite.y += crate.vy * dt
        sprite.rotation += crate.spin * dt
        crate.vy += CRATE_GRAVITY * dt

        // Rotation damping after first bounce
        if (crate.bounced) {
          crate.spin *= Math.exp(-dt * 8)
        }

        if (sprite.y >= CRATE_REST_Y && crate.vy > 0) {
          if (!crate.bounced && crate.vy > 180) {
            // The crate hits the boards once and settles.
            crate.bounced = true
            crate.vy = -crate.vy * 0.28
            crate.vx *= 0.5
            sprite.y = CRATE_REST_Y
          } else {
            sprite.y = CRATE_REST_Y
            sprite.rotation = 0
            crate.landed = true
            // Start settle wobble
            crate.settleTimer = crate.settleDuration
            // Trigger stack compression on crates below
            this.triggerStackCompression()
            settled = true
          }
        }
      } else if (crate.settleTimer > 0) {
        // Settle wobble: backOut ease on rotation and scale
        const progress = 1 - crate.settleTimer / crate.settleDuration
        const ease = Easings.backOut(progress)
        sprite.rotation = reduced ? 0 : (1 - ease) * 0.12 // small overshoot rotation
        sprite.scale.set(0.62 * (1 + (1 - ease) * 0.02)) // scale 1.02 -> 1.0
        crate.settleTimer -= dt
        if (crate.settleTimer <= 0) {
          sprite.rotation = 0
          sprite.scale.set(0.62)
        }
      }

      // Stack compression animation
      if (crate.compressTimer > 0) {
        const progress = 1 - crate.compressTimer / 0.15 // 150ms
        const ease = Easings.cubicOut(progress)
        sprite.y += crate.compressOffset * (1 - ease)
        crate.compressTimer -= dt
        if (crate.compressTimer <= 0) {
          sprite.y -= crate.compressOffset
          crate.compressOffset = 0
        }
      }
    }

    if (settled) this.layoutCrates()
  }

  /** Simple AABB collision between two airborne crates. */
  private resolveCrateCollision(a: Crate, b: Crate, dt: number): void {
    const spriteA = a.sprite
    const spriteB = b.sprite
    const size = 18 * 0.62 // crate texture size * scale

    const dx = spriteB.x - spriteA.x
    const dy = spriteB.y - spriteA.y
    const dist = Math.hypot(dx, dy)
    const minDist = size * 0.8

    if (dist < minDist && dist > 0.001) {
      // Separate velocities along collision normal
      const nx = dx / dist
      const ny = dy / dist
      const dvx = b.vx - a.vx
      const dvy = b.vy - a.vy
      const dvn = dvx * nx + dvy * ny

      if (dvn < 0) {
        // They're approaching, bounce apart
        const impulse = -dvn * 0.5 * dt
        a.vx -= impulse * nx * 0.5
        a.vy -= impulse * ny * 0.5
        b.vx += impulse * nx * 0.5
        b.vy += impulse * ny * 0.5
      }
    }
  }

  /** When a crate lands, nudge crates below down 1px with cubicOut 150ms. */
  private triggerStackCompression(): void {
    for (const crate of this.crates) {
      if (crate.landed && crate.compressTimer <= 0) {
        crate.compressTimer = 0.15
        crate.compressOffset = 1 // 1 pixel down
      }
    }
  }

  private layoutCrates(): void {
    for (let i = 0; i < this.crates.length; i++) {
      const crate = this.crates[i]!
      if (!crate.landed) continue
      const column = i % 4
      const row = Math.floor(i / 4)
      crate.sprite.x = -14 + column * 17
      crate.sprite.y = -9 - row * 11
    }
  }

  /** Put every layer of the boat where it belongs. */
  private applyPosition(): void {
    this.hullLayer.x = this.x
    this.rigLayer.x = this.x
    this.holdLayer.x = this.x
    this.netLayer.x = this.x
  }

  private drawHull(): void {
    const g = this.hull
    g.clear()

    // The hull: a long shallow curve with a raised, raked bow.
    g.moveTo(-118, -14)
      .bezierCurveTo(-96, 6, -44, 16, 10, 14)
      .bezierCurveTo(58, 12, 92, 4, 118, -18)
      .lineTo(126, -26)
      .bezierCurveTo(104, -6, 64, 0, 18, 1)
      .bezierCurveTo(-36, 2, -88, -4, -118, -14)
      .closePath()
      .fill({ color: HULL })

    g.moveTo(-118, -14)
      .bezierCurveTo(-96, 6, -44, 16, 10, 14)
      .bezierCurveTo(58, 12, 92, 4, 118, -18)
      .lineTo(126, -26)
      .stroke({ width: 2.2, color: INK, alpha: 0.9 })

    // The sheer strake, a lighter plank along the top.
    g.moveTo(-112, -11)
      .bezierCurveTo(-88, 3, -42, 11, 10, 10)
      .bezierCurveTo(54, 8, 88, 2, 114, -17)
      .stroke({ width: 3.4, color: HULL_LIGHT, alpha: 0.85 })

    // The shadow under the hull, so it sits in the water rather than on it.
    this.hullShade.clear()
    this.hullShade
      .moveTo(-104, 12)
      .bezierCurveTo(-60, 22, 30, 20, 96, 6)
      .stroke({ width: 7, color: 0x14202a, alpha: 0.22 })

    // The cabin aft, and the low rail.
    g.moveTo(-96, -14)
      .lineTo(-96, -30)
      .lineTo(-58, -30)
      .lineTo(-58, -14)
      .closePath()
      .fill({ color: HULL_DARK, alpha: 0.85 })
    g.moveTo(-96, -30).lineTo(-58, -30).stroke({ width: 1.8, color: INK, alpha: 0.8 })

    // The rudder and the tiller.
    g.moveTo(-116, -8).lineTo(-126, 2).stroke({ width: 2, color: INK, alpha: 0.7 })
    g.moveTo(-100, -26).lineTo(-78, -33).stroke({ width: 2, color: INK, alpha: 0.7 })

    this.hullLayer.addChild(this.hullShade, this.hull)
  }

  private drawRig(): void {
    // The mast, raked forward, and the rigging that holds the yard.
    this.mast.clear()
    this.mast
      .moveTo(6, 2)
      .lineTo(-6, -108)
      .stroke({ width: 3.4, color: INK, alpha: 0.92 })
      .moveTo(2, 2)
      .lineTo(-10, -104)
      .stroke({ width: 1.2, color: HULL_LIGHT, alpha: 0.5 })

    // Build sail paths at max size (full trim) once in constructor.
    // Full trim dimensions:
    const topY = -106
    const bottomY = -10 // topY + 96 (full drop)
    const headFore = -16
    const headAft = 12
    const tackX = -3
    const clewX = 42
    const maxBelly = 20 // full trim max belly

    // Sail outline path at max size (full, no wind push, no flutter)
    this.sailOutlinePath
      .moveTo(headFore, topY)
      .lineTo(headAft, topY - 6)
      .quadraticCurveTo(headAft + maxBelly * 0.8, topY + 96 * 0.4, clewX + maxBelly, bottomY - 7)
      .lineTo(tackX, bottomY)
      .quadraticCurveTo(tackX - maxBelly * 0.5, topY + 96 * 0.5, headFore, topY)
      .closePath()

    // Seam paths (3 seams)
    this.sailSeamPaths.length = 0
    for (let i = 1; i <= 3; i++) {
      const t = i / 4
      const y = topY + 96 * t
      const x = lerp(headFore, tackX, t) + maxBelly * Math.sin(t * Math.PI) * 0.7
      const seamPath = new GraphicsPath()
      seamPath.moveTo(x, y).lineTo(x - 16, y + 6)
      this.sailSeamPaths.push(seamPath)
    }

    // Yard path
    this.yardPath.moveTo(headFore - 4, topY - 4).lineTo(headAft + 5, topY - 9)

    // Boom path
    this.boomPath.moveTo(tackX, bottomY + 1).lineTo(clewX + 4, bottomY - 4)

    this.rigLayer.addChild(this.mast, this.yard, this.sail)
  }

  /** How hard the wind pushes the canvas, -1 (scirocco) to 1 (bora). */
  private windPush(): number {
    switch (this.windDirection) {
      case 'bora':
        return 1
      case 'scirocco':
        return -1
      case 'maestrale':
        return 0.75
      case 'garbino':
        return -0.7
      default:
        return 0.3
    }
  }

  private drawSail(): void {
    const g = this.sail
    g.clear()

    const trimmed = this.trim === 'reefed'
    const full = this.trim === 'full'
    const drop = trimmed ? 44 : full ? 96 : 76
    const push = this.windPush()
    const reduced = respectsReducedMotion()

    // Sail luffing shake from oscillator
    const luffShake = reduced ? 0 : this.oscSailLuff.position

    // The sail outline path was built at full size (drop=96, maxBelly=20).
    // We need to scale it to the current trim and apply wind push + flutter + luffing.
    const scaleY = drop / 96
    const maxBelly = 20
    const currentBelly = (full ? 20 : 14) * push + luffShake * 100
    const scaleX = currentBelly / maxBelly

    // Sheet tension: yard rotation offset by strain * windPush
    const sheetTension = this.strain * push * 0.02

    // Save the current transform state
    g.save()

    // Apply vertical scale for trim (reefed/balanced/full)
    g.scaleTransform(1, scaleY)

    // Apply horizontal scale for wind push (belly)
    g.scaleTransform(scaleX, 1)

    // Apply luffing as a small shear transform
    if (!reduced && luffShake !== 0) {
      const shear = luffShake * 0.5
      g.transform(1, 0, shear, 1, 0, 0)
    }

    // Draw the sail outline (fill + stroke)
    g.path(this.sailOutlinePath).fill({ color: SAIL, alpha: 0.96 })
    g.path(this.sailOutlinePath).stroke({ width: 1.8, color: INK, alpha: 0.65 })

    // Draw seams
    for (const seamPath of this.sailSeamPaths) {
      g.path(seamPath).stroke({ width: 0.9, color: SAIL_SHADE, alpha: 0.8 })
    }

    // Restore transform
    g.restore()

    // Draw yard and boom with sheet tension rotation
    this.yard.clear()
    this.yard.save()
    this.yard.rotation = sheetTension
    this.yard.path(this.yardPath).stroke({ width: 2.8, color: INK, alpha: 0.92 })
    this.yard.path(this.boomPath).stroke({ width: 2.4, color: INK, alpha: 0.85 })
    this.yard.restore()
  }

  private drawNet(): void {
    const g = this.net
    g.clear()
    if (this.netOut <= 0.01) return

    const reach = this.netOut
    const dropY = 26 + reach * 74
    const spread = 26 + reach * 44
    // The bag drags through the water: it swings slowly astern and back.
    const sway = Math.sin(this.time * 1.8 + 1.2) * reach * 7

    // The warp, drawn as a splayed bag of lines.
    for (let i = -3; i <= 3; i++) {
      g.moveTo(66, -8)
        .quadraticCurveTo(
          66 + i * spread * 0.55 + sway * 0.4,
          dropY * 0.5,
          66 + i * spread * 0.34 + sway,
          dropY,
        )
        .stroke({ width: 1.5, color: NET, alpha: 0.85 })
    }
    for (let i = 0; i < 4; i++) {
      const t = i / 3
      const y = lerp(-8, dropY, t)
      const half = spread * (0.5 + t * 0.6)
      g.moveTo(66 - half + sway * t, y)
        .lineTo(66 + half + sway * t, y)
        .stroke({
          width: 1,
          color: NET,
          alpha: 0.6,
        })
    }
  }
}
