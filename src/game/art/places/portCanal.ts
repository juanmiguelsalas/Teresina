/**
 * The port canal of Bellaria.
 *
 * The street of the town is water. It runs from the slipway of the squero at
 * the head of it to the open lagoon at the foot, with the houses of the
 * village on the east side and the moored boats on the west, and the
 * campanile standing over the far end of it.
 *
 * The drawing is in one-point perspective: everything converges on the
 * vanishing point, and everything on the quays is scaled by how far away it
 * is. The canal is the stage for three scenes — the departure at first
 * light, the harbour at the end of the day, and the canal at night — so it
 * takes the hour and the weather as arguments and redraws its washes for
 * them.
 */

import { Container, FillGradient, Graphics } from 'pixi.js'
import { clamp, lerp } from '../../runtime/Easing.js'
import { LINE, hatch, ink, tapered, wobble } from '../ink.js'
import { glow, vGradient } from '../paint.js'
import { hazed, lightFor, lit, shaded, type Light } from '../light.js'
import {
  CANVAS,
  CANVAS_SHADE,
  CLOTH_BLUE,
  CLOTH_GREY,
  CLOTH_RED,
  FOAM,
  INK,
  INK_MID,
  INK_SOFT,
  LAMP,
  MOSS,
  OCHRE,
  PAPER,
  PAPER_SHADE,
  SEA_INK,
  SEA_LIGHT,
  SEA_MIRROR,
  SEA_TURQUOISE,
  STONE,
  STONE_DEEP,
  STONE_SHADE,
  TERRA,
  TERRA_DEEP,
  TIMBER,
  TIMBER_DEEP,
  TIMBER_LIGHT,
  VERDIGRIS,
  VERDIGRIS_DEEP,
} from '../palette.js'
import type { Place } from '../place.js'
import {
  bellTower,
  crate,
  figure,
  fish,
  hullShape,
  lampPost,
  mooringPost,
  net,
  ropeCoil,
  window_,
} from '../props.js'

/** The vanishing point of the canal, as a fraction of the stage height. */
const VP_Y = 0.43

interface DepthPoint {
  x: number
  y: number
  scale: number
}

interface MooredBoat {
  container: Container
  depth: number
  phase: number
  side: -1 | 1
}

interface Walker {
  container: Container
  from: number
  to: number
  speed: number
  offset: number
}

export interface PortCanalOptions {
  random: () => number
}

export class PortCanal implements Place {
  readonly container = new Container()

  private readonly skyLayer = new Container()
  private readonly farLayer = new Container()
  private readonly waterLayer = new Container()
  private readonly quayLayer = new Container()
  private readonly propLayer = new Container()
  private readonly actorLayer = new Container()
  private readonly foregroundLayer = new Container()

  private readonly canal = new Graphics()
  private readonly ground = new Graphics()
  private readonly quays = new Graphics()
  private readonly ripples = new Graphics()
  private readonly far = new Graphics()
  private readonly tower = new Graphics()
  private readonly lampGlow = new Graphics()

  private readonly boats: MooredBoat[] = []
  private readonly walkers: Walker[] = []

  private readonly random: () => number
  private width = 1
  private height = 1
  private time = 0
  private daylight = 0.25
  private weather = 0
  private lightModel: Light = lightFor(0.25)

  constructor(options: PortCanalOptions) {
    this.random = options.random

    this.farLayer.addChild(this.ground, this.far, this.tower)
    this.waterLayer.addChild(this.canal)
    this.quayLayer.addChild(this.quays)
    this.actorLayer.addChild(this.ripples, this.lampGlow)

    this.container.addChild(
      this.farLayer,
      this.waterLayer,
      this.quayLayer,
      this.propLayer,
      this.actorLayer,
      this.foregroundLayer,
    )

    this.buildBoats()
    this.buildWalkers()
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.drawGround()
    this.drawCanal()
    this.drawQuays()
    this.drawFar()
    this.layoutBoats()
    this.layoutWalkers()
  }

  setDaylight(t: number): void {
    this.daylight = clamp(t, 0, 1)
    this.lightModel = lightFor(this.daylight, this.weather)
    this.drawGround()
    this.drawCanal()
    this.drawQuays()
    this.drawFar()
  }

  setWeather(atmosphere: number): void {
    this.weather = clamp(atmosphere, 0, 1)
    this.lightModel = lightFor(this.daylight, this.weather)
    this.drawGround()
    this.drawCanal()
    this.drawQuays()
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    this.drawRipples()

    for (const boat of this.boats) {
      const depth = this.pointOn(boat.side, boat.depth)
      const bob = Math.sin(this.time * 1.2 + boat.phase) * (1 + this.weather * 2.4)
      boat.container.y = depth.y + bob
      boat.container.rotation = Math.sin(this.time * 0.9 + boat.phase) * 0.012
    }

    for (const walker of this.walkers) {
      walker.offset += walker.speed * dt
      if (walker.offset > 1) walker.offset -= 1
      const depth = lerp(walker.from, walker.to, walker.offset)
      const point = this.pointOn(-1, depth)
      walker.container.x = point.x - this.width * 0.022 * point.scale
      walker.container.y = point.y
      walker.container.scale.set(point.scale)
    }

    this.drawLampGlow()
  }

  // --- The geometry --------------------------------------------------------

  /**
   * A point on the quay at a given depth.
   *
   * `depth` runs from 0 at the foot of the picture to 1 at the vanishing
   * point. The scale falls away with it, which is what makes the canal read
   * as deep rather than as a flat drawing.
   */
  private pointOn(side: -1 | 1, depth: number): DepthPoint {
    const d = clamp(depth, 0, 1)
    const nearX = side < 0 ? 0.267 : 0.657
    const farX = side < 0 ? 0.49 : 0.57
    const nearY = 1.04
    const farY = VP_Y + 0.012

    const x = lerp(nearX, farX, d) * this.width
    const y = lerp(nearY, farY, d) * this.height
    const scale = lerp(1, 0.1, Math.pow(d, 0.72))

    return { x, y, scale }
  }

  /**
   * The quays themselves.
   *
   * The stones on either side of the water, from the edge of the canal out to
   * the edge of the picture. They are what everything else stands on: the
   * houses of the village on the east, the moored boats and the lamps on the
   * west. Without them the bottom of the frame would be empty.
   */
  private drawGround(): void {
    const g = this.ground
    g.cacheAsTexture(false)
    g.clear()
    const light = this.lightModel

    const shoreY = VP_Y * this.height
    const leftFar = this.pointOn(-1, 1)
    const rightFar = this.pointOn(1, 1)
    const leftNear = this.pointOn(-1, 0)
    const rightNear = this.pointOn(1, 0)

    // The stone falls from the lit top edge of the quay into the shade at the
    // water, and hazes out toward the vanishing point.
    const stoneTop = lit(light, STONE, 0.6)
    const stoneBottom = shaded(light, STONE_SHADE, 0.85)
    const stoneFar = hazed(light, STONE, 0.8)

    // The west quay: the stones between the water and the street.
    g.moveTo(-this.width * 0.1, shoreY)
      .lineTo(leftFar.x, shoreY)
      .lineTo(leftFar.x, leftFar.y)
      .lineTo(leftNear.x, leftNear.y)
      .lineTo(-this.width * 0.1, this.height * 1.06)
      .closePath()
      .fill({ color: stoneBottom, alpha: 0.99 })

    // The east quay.
    g.moveTo(this.width * 1.1, shoreY)
      .lineTo(rightFar.x, shoreY)
      .lineTo(rightFar.x, rightFar.y)
      .lineTo(rightNear.x, rightNear.y)
      .lineTo(this.width * 1.1, this.height * 1.06)
      .closePath()
      .fill({ color: stoneBottom, alpha: 0.99 })

    // The lit top surface of each quay, running back to the vanishing point.
    for (const side of [-1, 1] as const) {
      const far = this.pointOn(side, 1)
      const near = this.pointOn(side, 0)
      g.moveTo(this.width * (0.5 - side * 0.6), shoreY)
        .lineTo(far.x, shoreY)
        .lineTo(far.x, far.y)
        .lineTo(near.x, near.y)
        .lineTo(this.width * (0.5 - side * 0.6), near.y)
        .closePath()
        .fill({ color: stoneTop, alpha: 0.32 })
    }

    // The far stone dissolves into the haze.
    g.rect(0, shoreY - this.height * 0.012, this.width, this.height * 0.03).fill({
      color: stoneFar,
      alpha: 0.4,
    })

    // The courses of stone, running back to the vanishing point.
    for (const side of [-1, 1] as const) {
      for (let i = 1; i <= 5; i++) {
        const spread = this.width * 0.46 * (i / 6)
        const near = this.pointOn(side, 0)
        const far = this.pointOn(side, 1)
        const x0 = near.x + (side < 0 ? -spread : spread)
        const x1 = far.x + (side < 0 ? -spread * 0.1 : spread * 0.1)
        g.moveTo(x0, near.y)
          .lineTo(x1, far.y)
          .stroke({
            width: LINE.hair,
            color: shaded(light, INK_SOFT, 0.9),
            alpha: 0.24,
          })
      }
    }

    // The shadow the wall of the canal throws back onto the stones, soft at
    // its inner edge.
    for (const side of [-1, 1] as const) {
      const near = this.pointOn(side, 0)
      const far = this.pointOn(side, 1)
      const width = this.width * 0.05
      for (let i = 0; i < 4; i++) {
        const t = i / 4
        const insetNear = width * t
        const insetFar = width * 0.08 * t
        g.moveTo(near.x + (side < 0 ? -insetNear : insetNear), near.y)
          .lineTo(far.x + (side < 0 ? -insetFar : insetFar), far.y)
          .lineTo(far.x + (side < 0 ? -width * 0.08 : width * 0.08), far.y)
          .lineTo(near.x + (side < 0 ? -width : width), near.y)
          .closePath()
          .fill({ color: shaded(light, STONE_DEEP, 1), alpha: 0.09 })
      }
    }

    g.cacheAsTexture(true)
  }

  private drawCanal(): void {
    const g = this.canal
    g.cacheAsTexture(false)
    g.clear()
    const light = this.lightModel

    const left = this.pointOn(-1, 0)
    const right = this.pointOn(1, 0)
    const farLeft = this.pointOn(-1, 1)
    const farRight = this.pointOn(1, 1)

    // The body of the canal: the sky lies on the far water, and the near
    // water falls into the ink of the channel.
    const waterFill = new FillGradient({
      type: 'linear',
      start: { x: 0, y: farLeft.y },
      end: { x: 0, y: left.y },
      textureSpace: 'global',
    })
    waterFill.addColorStop(0, hazed(light, SEA_MIRROR, 0.4))
    waterFill.addColorStop(0.3, lit(light, SEA_TURQUOISE, 0.3))
    waterFill.addColorStop(1, shaded(light, SEA_INK, 0.95))

    g.moveTo(left.x, left.y)
      .lineTo(farLeft.x, farLeft.y)
      .lineTo(farRight.x, farRight.y)
      .lineTo(right.x, right.y)
      .closePath()
      .fill(waterFill)

    // The walls of the canal, seen through the water.
    hatch(
      g,
      Math.min(left.x, farLeft.x),
      farLeft.y,
      Math.abs(right.x - left.x),
      left.y - farLeft.y,
      7,
      78,
      INK,
      0.1,
      LINE.hair,
    )

    // The dark under the quay walls, where the water meets the stone.
    g.moveTo(left.x, left.y)
      .lineTo(farLeft.x, farLeft.y)
      .stroke({ width: this.height * 0.012, color: shaded(light, INK, 1), alpha: 0.32 })
    g.moveTo(right.x, right.y)
      .lineTo(farRight.x, farRight.y)
      .stroke({ width: this.height * 0.012, color: shaded(light, INK, 1), alpha: 0.32 })

    g.cacheAsTexture(true)
  }

  private drawRipples(): void {
    const g = this.ripples
    g.clear()

    // Lines of light on the water, drifting with the swell.
    for (let i = 0; i < 26; i++) {
      const seed = i / 26
      const depth = (seed + this.time * 0.02) % 1
      const left = this.pointOn(-1, depth)
      const right = this.pointOn(1, depth)
      const spread = lerp(0.9, 0.18, depth)
      const centre = lerp(left.x, right.x, 0.5)
      const halfWidth = Math.abs(right.x - left.x) * 0.5 * spread

      const wobble = Math.sin(this.time * 1.4 + i) * (1 + this.weather * 3)
      const y = left.y + wobble

      g.moveTo(centre - halfWidth, y)
        .lineTo(centre + halfWidth, y)
        .stroke({
          width: lerp(1.6, 0.5, depth),
          color: this.night ? SEA_LIGHT : FOAM,
          alpha: lerp(0.22, 0.06, depth),
        })
    }
  }

  private drawQuays(): void {
    const g = this.quays
    g.cacheAsTexture(false)
    g.clear()
    const light = this.lightModel

    const leftNear = this.pointOn(-1, 0)
    const rightNear = this.pointOn(1, 0)
    const leftFar = this.pointOn(-1, 1)
    const rightFar = this.pointOn(1, 1)

    // The quay walls: stone catching the sky at the top, falling into shade
    // at the waterline.
    const wallTop = lit(light, STONE, 0.65)
    const wallBottom = shaded(light, STONE_DEEP, 0.9)

    // The west quay.
    const westWall = new FillGradient({
      type: 'linear',
      start: { x: 0, y: leftFar.y },
      end: { x: 0, y: leftNear.y },
      textureSpace: 'global',
    })
    westWall.addColorStop(0, hazed(light, wallTop, 0.55))
    westWall.addColorStop(1, wallBottom)
    g.moveTo(-this.width * 0.1, this.height * 1.06)
      .lineTo(leftNear.x, leftNear.y)
      .lineTo(leftFar.x, leftFar.y)
      .lineTo(leftFar.x - this.width * 0.012, leftFar.y + this.height * 0.004)
      .lineTo(leftNear.x - this.width * 0.03, leftNear.y)
      .lineTo(-this.width * 0.1, this.height * 1.06)
      .closePath()
      .fill(westWall)
      .stroke({ width: LINE.medium, color: shaded(light, INK, 0.85), alpha: 0.4 })

    // The east quay.
    const eastWall = new FillGradient({
      type: 'linear',
      start: { x: 0, y: rightFar.y },
      end: { x: 0, y: rightNear.y },
      textureSpace: 'global',
    })
    eastWall.addColorStop(0, hazed(light, wallTop, 0.55))
    eastWall.addColorStop(1, wallBottom)
    g.moveTo(this.width * 1.1, this.height * 1.06)
      .lineTo(rightNear.x, rightNear.y)
      .lineTo(rightFar.x, rightFar.y)
      .lineTo(rightFar.x + this.width * 0.012, rightFar.y + this.height * 0.004)
      .lineTo(rightNear.x + this.width * 0.03, rightNear.y)
      .lineTo(this.width * 1.1, this.height * 1.06)
      .closePath()
      .fill(eastWall)
      .stroke({ width: LINE.medium, color: shaded(light, INK, 0.85), alpha: 0.4 })

    // The courses of stone on the top of the quay.
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < 14; i++) {
        const t = i / 14
        const near = this.pointOn(side, t)
        const far = this.pointOn(side, t + 0.055)
        const offset = side < 0 ? -this.width * 0.02 : this.width * 0.02
        g.moveTo(near.x + offset, near.y)
          .lineTo(far.x + offset, far.y)
          .stroke({ width: LINE.hair, color: shaded(light, INK, 1), alpha: 0.22 })
      }
    }

    // The shadow the quay throws on the water, soft and deeper at the wall.
    for (const side of [-1, 1] as const) {
      const near = this.pointOn(side, 0)
      const far = this.pointOn(side, 1)
      const reach = side < 0 ? this.width * 0.04 : -this.width * 0.04
      for (let i = 0; i < 4; i++) {
        const t = i / 4
        g.moveTo(near.x + reach * t, near.y)
          .lineTo(far.x + reach * t * 0.55, far.y)
          .lineTo(far.x + reach * 0.55, far.y)
          .lineTo(near.x + reach, near.y)
          .closePath()
          .fill({ color: shaded(light, INK, 1), alpha: 0.05 })
      }
    }

    // The coping stones along the edge of the quay, lit on top.
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < 18; i++) {
        const t = i / 18
        const p = this.pointOn(side, t)
        const w = lerp(this.width * 0.016, this.width * 0.002, t)
        g.rect(p.x - w * 0.5, p.y - this.height * 0.008, w, this.height * 0.009).fill({
          color: hazed(light, lit(light, side < 0 ? STONE_SHADE : STONE_DEEP, 0.4), t * 0.5),
          alpha: 0.6,
        })
      }
    }

    g.cacheAsTexture(true)
  }

  private drawFar(): void {
    const g = this.far
    g.cacheAsTexture(false)
    g.clear()
    const light = this.lightModel

    const farLeft = this.pointOn(-1, 1)
    const farRight = this.pointOn(1, 1)

    // The head of the canal, where the lagoon opens out: a band of mirror
    // where the sky lies on the far water.
    g.rect(0, VP_Y * this.height - this.height * 0.02, this.width, this.height * 0.06).fill({
      color: hazed(light, SEA_MIRROR, 0.6),
      alpha: 0.85,
    })

    // The low shore beyond it, dissolving into the haze.
    const shoreY = VP_Y * this.height
    g.moveTo(0, shoreY)
      .lineTo(this.width, shoreY)
      .lineTo(this.width, shoreY - this.height * 0.016)
      .lineTo(0, shoreY - this.height * 0.01)
      .closePath()
      .fill({ color: hazed(light, shaded(light, 0x7b8a76, 0.7), 0.85), alpha: 0.6 })

    // The campanile over the far end, hazy but still standing up.
    const towerPoint = this.pointOn(1, 0.93)
    const towerH = this.height * 0.16
    const towerW = this.width * 0.032
    this.tower.clear()
    bellTower(this.tower, towerPoint.x - towerW * 0.4, shoreY - towerH, towerW, towerH, {
      random: this.random,
      light,
    })
    this.tower.alpha = this.night ? 0.4 : 1

    // The church beside its tower: a low nave that gives the tower a place
    // to stand, instead of a spire floating on the haze.
    const naveW = towerW * 2.4
    const naveH = towerH * 0.34
    g.rect(towerPoint.x - towerW * 2.4, shoreY - naveH, naveW, naveH).fill({
      color: hazed(light, shaded(light, STONE, 0.9), 0.5),
      alpha: 0.9,
    })
    g.rect(towerPoint.x - towerW * 2.4, shoreY - naveH, naveW, naveH).stroke({
      width: LINE.hair,
      color: shaded(light, INK, 1),
      alpha: 0.3,
    })
    g.moveTo(towerPoint.x - towerW * 2.5, shoreY - naveH)
      .lineTo(towerPoint.x - towerW * 1.2, shoreY - naveH - towerH * 0.12)
      .lineTo(towerPoint.x + towerW * 0.1, shoreY - naveH)
      .closePath()
      .fill({ color: hazed(light, shaded(light, TERRA_DEEP, 1), 0.5), alpha: 0.9 })
    // The ground the pair stand on: a dark line where the shore meets the
    // far water.
    g.rect(towerPoint.x - towerW * 3, shoreY - 1, towerW * 4.4, 2).fill({
      color: shaded(light, INK, 1),
      alpha: 0.35,
    })

    // The slipway of the squero on the west side.
    const slip = this.pointOn(-1, 0.88)
    g.moveTo(slip.x, slip.y)
      .lineTo(slip.x + this.width * 0.05, slip.y - this.height * 0.03)
      .lineTo(slip.x + this.width * 0.055, slip.y - this.height * 0.02)
      .lineTo(slip.x + this.width * 0.006, slip.y + this.height * 0.006)
      .closePath()
      .fill({ color: hazed(light, shaded(light, TIMBER, 0.7), 0.5), alpha: 0.85 })
      .stroke({ width: LINE.hair, color: shaded(light, INK, 0.9), alpha: 0.4 })

    // The far end of the water, a line of light where it meets the lagoon.
    g.moveTo(farLeft.x, farLeft.y)
      .lineTo(farRight.x, farRight.y)
      .stroke({
        width: LINE.medium,
        color: this.night ? shaded(light, SEA_LIGHT, 0.6) : hazed(light, FOAM, 0.3),
        alpha: 0.4,
      })

    g.cacheAsTexture(true)
  }

  private drawLampGlow(): void {
    const g = this.lampGlow
    g.clear()
    if (!this.night) return

    const breathe = 0.72 + Math.sin(this.time * 1.7) * 0.12 + Math.sin(this.time * 5.3) * 0.04
    for (const t of [0.1, 0.3, 0.52]) {
      const p = this.pointOn(-1, t)
      const postHeight = this.height * 0.2 * p.scale
      const radius = this.height * 0.052 * p.scale
      glow(
        g,
        p.x - this.width * 0.055 * p.scale,
        p.y - postHeight * 0.94,
        radius,
        LAMP,
        0.4 * breathe,
      )
    }
  }

  private get night(): boolean {
    return this.daylight < 0.16 || this.daylight > 0.86
  }

  // --- What stands in the canal --------------------------------------------

  private buildBoats(): void {
    const berths: { depth: number; side: -1 | 1; size: number }[] = [
      { depth: 0.14, side: -1, size: 1 },
      { depth: 0.32, side: -1, size: 0.72 },
      { depth: 0.47, side: -1, size: 0.54 },
      { depth: 0.62, side: 1, size: 0.42 },
    ]

    for (const berth of berths) {
      const container = new Container()
      const g = new Graphics()
      const options = { random: this.random, light: this.lightModel }

      // The hull.
      hullShape(g, 0, 0, 120, { ...options, colour: berth.side < 0 ? TIMBER_DEEP : TIMBER })
      g.moveTo(-58, -2)
        .lineTo(58, -2)
        .stroke({ width: 2, color: shaded(this.lightModel, INK, 0.9), alpha: 0.45 })

      // The mast and the sail, furled or set.
      tapered(g, { x: -8, y: -4 }, { x: -18, y: -86 }, 2.6, shaded(this.lightModel, INK, 0.9), 0.75)
      g.moveTo(-18, -82)
        .lineTo(-6, -18)
        .lineTo(10, -14)
        .lineTo(-14, -76)
        .closePath()
        .fill({ color: shaded(this.lightModel, CANVAS, 0.55), alpha: 0.95 })
        .stroke({ width: 1.2, color: shaded(this.lightModel, INK, 0.9), alpha: 0.4 })
      // The sunward face of the furled canvas.
      g.moveTo(-18, -82)
        .lineTo(-14, -76)
        .lineTo(10, -14)
        .lineTo(-6, -18)
        .closePath()
        .fill({ color: lit(this.lightModel, CANVAS, 0.5), alpha: 0.5 })

      // The cargo on the deck.
      crate(g, 14, -20, 18, 12, options)
      crate(g, 32, -18, 14, 10, { ...options, colour: TIMBER_LIGHT })

      // The mooring rope to the post.
      g.moveTo(-46, -2)
        .quadraticCurveTo(-74, -12, -92, -30)
        .stroke({ width: 1.6, color: shaded(this.lightModel, TIMBER_LIGHT, 0.6), alpha: 0.85 })

      container.addChild(g)
      container.scale.set(berth.size)
      this.propLayer.addChild(container)

      this.boats.push({
        container,
        depth: berth.depth,
        phase: this.random() * Math.PI * 2,
        side: berth.side,
      })
    }
  }

  private layoutBoats(): void {
    for (const boat of this.boats) {
      const depth = this.pointOn(boat.side, boat.depth)
      const offset = boat.side < 0 ? this.width * 0.055 : this.width * 0.05
      boat.container.x = depth.x + offset * depth.scale
      boat.container.y = depth.y
      boat.container.scale.set(depth.scale)
    }
  }

  private buildWalkers(): void {
    const specs = [
      { from: 0.1, to: 0.75, speed: 0.018, cloth: CLOTH_RED, hat: false },
      { from: 0.8, to: 0.12, speed: 0.013, cloth: CLOTH_BLUE, hat: true },
      { from: 0.2, to: 0.9, speed: 0.009, cloth: CLOTH_GREY, hat: true },
    ]

    for (const spec of specs) {
      const container = new Container()
      const g = new Graphics()
      figure(g, 0, 0, 54, {
        random: this.random,
        light: this.lightModel,
        cloth: spec.cloth,
        hat: spec.hat,
        carrying: 'basket',
      })
      container.addChild(g)
      this.actorLayer.addChild(container)

      this.walkers.push({
        container,
        from: spec.from,
        to: spec.to,
        speed: spec.speed,
        offset: this.random(),
      })
    }
  }

  private layoutWalkers(): void {
    for (const walker of this.walkers) {
      const depth = this.pointOn(-1, walker.from)
      walker.container.x = depth.x - this.width * 0.022 * depth.scale
      walker.container.y = depth.y
      walker.container.scale.set(depth.scale)
    }
  }

  /** The east side of the canal: the village. Drawn by the scene that needs it. */
  buildVillageSide(g: Graphics): void {
    const light = this.lightModel
    const depths = [0.12, 0.22, 0.34, 0.48, 0.63, 0.8]
    for (const depth of depths) {
      const p = this.pointOn(1, depth)
      const wallWidth = this.width * 0.145 * p.scale
      const wallHeight = this.height * 0.26 * p.scale
      const baseX = p.x + this.width * 0.032 * p.scale
      const baseY = p.y - this.height * 0.004 * p.scale

      // The wall of the house, falling from sky-lit to ground shade.
      vGradient(g, baseX, baseY - wallHeight, wallWidth, wallHeight, [
        { at: 0, color: lit(light, this.night ? 0x4a463c : PAPER, 0.65) },
        { at: 0.72, color: this.night ? 0x4a463c : PAPER },
        { at: 1, color: shaded(light, PAPER_SHADE, 0.8) },
      ])
      g.rect(baseX, baseY - wallHeight, wallWidth, wallHeight).stroke({
        width: Math.max(0.6, LINE.medium * p.scale),
        color: shaded(light, INK, 0.85),
        alpha: 0.5,
      })

      // The roof, lit on the near slope and shaded on the far one.
      const roofHeight = wallHeight * 0.42
      g.moveTo(baseX - wallWidth * 0.06, baseY - wallHeight)
        .lineTo(baseX + wallWidth * 0.5, baseY - wallHeight - roofHeight)
        .lineTo(baseX + wallWidth * 1.06, baseY - wallHeight)
        .closePath()
        .fill({ color: shaded(light, this.night ? 0x402f26 : TERRA_DEEP, 0.85), alpha: 0.96 })
      g.moveTo(baseX - wallWidth * 0.06, baseY - wallHeight)
        .lineTo(baseX + wallWidth * 0.5, baseY - wallHeight - roofHeight)
        .lineTo(baseX + wallWidth * 0.5, baseY - wallHeight)
        .closePath()
        .fill({ color: lit(light, TERRA, 0.75), alpha: 0.8 })
      g.moveTo(baseX - wallWidth * 0.06, baseY - wallHeight)
        .lineTo(baseX + wallWidth * 0.5, baseY - wallHeight - roofHeight)
        .lineTo(baseX + wallWidth * 1.06, baseY - wallHeight)
        .closePath()
        .stroke({
          width: Math.max(0.6, LINE.medium * p.scale),
          color: shaded(light, INK, 0.85),
          alpha: 0.45,
        })

      for (let row = 1; row <= 3; row++) {
        const t = row / 4
        const yTop = baseY - wallHeight + roofHeight * (1 - t)
        const half = (wallWidth / 2) * t
        g.moveTo(baseX + wallWidth * 0.5 - half, yTop)
          .lineTo(baseX + wallWidth * 0.5 + half, yTop)
          .stroke({
            width: Math.max(0.4, LINE.hair * p.scale),
            color: shaded(light, INK, 1),
            alpha: 0.28,
          })
      }

      // The windows, lit or dark according to the hour.
      const rows = 2
      const cols = 2
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const ww = wallWidth * 0.2
          const wh = wallHeight * 0.2
          const wx = baseX + wallWidth * (0.16 + col * 0.42)
          const wy = baseY - wallHeight * (0.62 - row * 0.3)
          window_(g, wx, wy, ww, wh, {
            random: this.random,
            light,
            lit: this.night && this.random() < 0.6,
          })
        }
      }

      // A chimney.
      const cx = baseX + wallWidth * (0.2 + this.random() * 0.5)
      g.rect(cx, baseY - wallHeight - roofHeight * 0.5, wallWidth * 0.09, roofHeight * 0.6).fill({
        color: shaded(light, this.night ? 0x3a2b23 : TERRA_DEEP, 0.85),
        alpha: 0.95,
      })
    }
  }

  /** The west side: the gear of the boats, the nets, the lamps. */
  buildQuaySide(g: Graphics): void {
    const light = this.lightModel

    for (const t of [0.1, 0.3, 0.52]) {
      const p = this.pointOn(-1, t)
      const h = this.height * 0.2 * p.scale
      const x = p.x - this.width * 0.055 * p.scale
      lampPost(g, x, p.y, h, { random: this.random, light, lit: this.night })
    }

    for (const t of [0.18, 0.36, 0.56]) {
      const p = this.pointOn(-1, t)
      mooringPost(g, p.x - this.width * 0.03 * p.scale, p.y, this.height * 0.06 * p.scale, {
        random: this.random,
        light,
      })
    }

    // The nets, hung on the wall to dry.
    for (const t of [0.24, 0.42]) {
      const p = this.pointOn(1, t)
      const w = this.width * 0.09 * p.scale
      net(
        g,
        p.x + this.width * 0.012 * p.scale,
        p.y - this.height * 0.1 * p.scale,
        w,
        this.height * 0.09 * p.scale,
        {
          random: this.random,
          light,
        },
      )
    }

    // The crates and coils waiting on the quay.
    for (const t of [0.08, 0.26]) {
      const p = this.pointOn(-1, t)
      const w = this.width * 0.05 * p.scale
      crate(g, p.x - this.width * 0.075 * p.scale, p.y - w * 0.5, w, w * 0.62, {
        random: this.random,
        light,
      })
      ropeCoil(g, p.x - this.width * 0.09 * p.scale, p.y - w * 0.1, w * 0.28, {
        random: this.random,
        light,
      })
    }
  }

  /** A fish on the quay, for the morning when the catch is landed. */
  buildLandedCatch(g: Graphics): void {
    const p = this.pointOn(-1, 0.05)
    for (let i = 0; i < 4; i++) {
      fish(g, p.x - this.width * 0.1 + i * this.width * 0.022, p.y - 4, this.width * 0.03, {
        random: this.random,
        light: this.lightModel,
        colour: CLOTH_GREY,
      })
    }
  }
}

export {
  wobble,
  ink,
  CANVAS_SHADE,
  MOSS,
  OCHRE,
  VERDIGRIS,
  VERDIGRIS_DEEP,
  PAPER_SHADE,
  INK_MID,
  INK_SOFT,
  STONE_DEEP,
  CLOTH_RED,
  CANVAS,
}
