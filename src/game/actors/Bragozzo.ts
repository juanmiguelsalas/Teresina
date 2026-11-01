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

import { Container, Graphics, Sprite, type Texture } from 'pixi.js'
import type { SailTrim, WindDirection } from '../../core/types.js'
import { clamp, lerp } from '../runtime/Easing.js'
import { ParticleField } from '../fx/ParticleFX.js'
import { Rectangle } from 'pixi.js'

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

  private crateTexture: Texture
  private random: () => number

  private width = 1
  private height = 1

  private time = 0
  private swell = 0
  private trim: SailTrim = 'balanced'
  private windDirection: WindDirection = 'calm'
  private strain = 0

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
        capacity: 90,
        bounds: new Rectangle(-400, -300, 1200, 900),
        animateSize: true,
        animateColor: true,
      },
      options.random,
    )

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
    this.x = x
    this.y = y
    this.applyPosition()
  }

  /** How big the sea is running, 0 to 3. */
  setSwell(swell: number): void {
    this.swell = clamp(swell, 0, 3)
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
    const bob = Math.sin(this.time * (1.1 + swell * 0.35)) * (2.4 + swell * 2.6)
    const roll = Math.sin(this.time * (0.8 + swell * 0.3) + 0.9) * (0.012 + swell * 0.028)
    const pitch = Math.cos(this.time * (0.65 + swell * 0.22)) * (0.008 + swell * 0.018)

    // The wind lays the boat over; a bora heels her harder than a breeze.
    const heel = this.windPush() * (0.016 + swell * 0.006)

    this.hullLayer.y = this.y + bob
    this.rigLayer.y = this.hullLayer.y
    this.holdLayer.y = this.hullLayer.y
    this.netLayer.y = this.hullLayer.y

    this.hullLayer.rotation = roll + heel
    // The rig swings a little more than the hull: a mast has mass at the top.
    this.rigLayer.rotation = roll + pitch * 0.6 + heel * 1.4
    this.holdLayer.rotation = roll + heel
    this.netLayer.rotation = roll + heel

    this.drawSail()
    // The trawl drags and sways while it is in the water, so it is redrawn
    // for as long as it is out.
    if (this.netOut > 0.01) this.drawNet()

    this.updateWake(dtMs)
    this.updateCrates(dt)
  }

  private updateWake(dtMs: number): void {
    const dt = dtMs / 1000
    const rate = 6 + this.swell * 12

    if (this.random() < rate * dt) {
      const side = this.random() < 0.5 ? -1 : 1
      this.wake.spawn(this.x + side * (46 + this.random() * 26), this.y + 6 + this.random() * 8, {
        vx: -18 - this.random() * 26 - this.swell * 8,
        vy: 2 + this.random() * 6,
        life: 1100 + this.random() * 900,
        size: (0.5 + this.random() * 0.7) * this.distance,
        alpha: 0.24 + this.random() * 0.3,
        tint: 0xf2f5ef,
      })
    }

    this.wake.update(dtMs)
  }

  private updateCrates(dt: number): void {
    let settled = false

    for (const crate of this.crates) {
      if (crate.landed) continue
      const sprite = crate.sprite

      sprite.alpha = Math.min(1, sprite.alpha + dt * 4)
      sprite.x += crate.vx * dt
      sprite.y += crate.vy * dt
      sprite.rotation += crate.spin * dt
      crate.vy += CRATE_GRAVITY * dt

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
          settled = true
        }
      }
    }

    if (settled) this.layoutCrates()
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
    // The wind pushes the sail to leeward. A bora from the north-east lays it
    // over harder than a light breeze.
    const push = this.windPush()

    const flutter = Math.sin(this.time * 3.4) * (1.2 + this.strain * 2.8)
    const topY = -106
    const bottomY = topY + drop

    // A lug sail: the head is laced to the yard, the tack is at the mast, the
    // clew is on the boom, and the leech bellies out to leeward.
    const headFore = -16
    const headAft = 12
    const tackX = -3
    const clewX = 42
    const belly = (full ? 20 : 14) * push + flutter

    const outline = () =>
      g
        .moveTo(headFore, topY)
        .lineTo(headAft, topY - 6)
        .quadraticCurveTo(headAft + belly * 0.8, topY + drop * 0.4, clewX + belly, bottomY - 7)
        .lineTo(tackX, bottomY)
        .quadraticCurveTo(tackX - belly * 0.5, topY + drop * 0.5, headFore, topY)
        .closePath()

    outline().fill({ color: SAIL, alpha: 0.96 })

    // The outline, so the sail separates from the engraving behind it.
    outline().stroke({ width: 1.8, color: INK, alpha: 0.65 })

    // The seams of the canvas.
    for (let i = 1; i <= 3; i++) {
      const t = i / 4
      const y = topY + drop * t
      const x = lerp(headFore, tackX, t) + belly * Math.sin(t * Math.PI) * 0.7
      g.moveTo(x, y)
        .lineTo(x - 16, y + 6)
        .stroke({ width: 0.9, color: SAIL_SHADE, alpha: 0.8 })
    }

    // The yard at the head of the sail and the boom along its foot.
    this.yard.clear()
    this.yard
      .moveTo(headFore - 4, topY - 4)
      .lineTo(headAft + 5, topY - 9)
      .stroke({ width: 2.8, color: INK, alpha: 0.92 })
    this.yard
      .moveTo(tackX, bottomY + 1)
      .lineTo(clewX + 4, bottomY - 4)
      .stroke({ width: 2.4, color: INK, alpha: 0.85 })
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
