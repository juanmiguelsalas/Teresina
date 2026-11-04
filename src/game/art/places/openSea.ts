/**
 * The open sea.
 *
 * What the player sees from the boat once the quay is behind them: the
 * lagoon running out to the low shore of the Adriatic, the campanile of
 * Bellaria a finger's width tall on the horizon, the sails of the other boats
 * out on the water, and gulls working the wind.
 *
 * All of it is drawn. The far shore is a wash with a line of trees and a
 * tower; the sails are small boats with their canvas set; the gulls are two
 * strokes each. The moving water underneath is the ocean layer, which is
 * vector art baked into a tiling texture so it can scroll.
 */

import { Container, Graphics, type Texture } from 'pixi.js'
import { Ocean, SEA_PALETTES, type OceanPalette } from '../../fx/Ocean.js'
import { clamp } from '../../runtime/Easing.js'
import { LINE, hatch, ink, tapered, wobble } from '../ink.js'
import { hazed, lightFor, lit, shaded } from '../light.js'
import {
  CANVAS,
  FOAM,
  INK,
  MOSS,
  PAPER,
  PAPER_DEEP,
  SEA_DEEP,
  SEA_LIGHT,
  SKY_COLD,
  STONE,
  TIMBER_DEEP,
} from '../palette.js'
import type { Place } from '../place.js'
import { hullShape } from '../props.js'

interface Gull {
  sprite: Graphics
  x: number
  y: number
  speed: number
  bob: number
  phase: number
}

interface DistantSail {
  container: Container
  x: number
  drift: number
  phase: number
}

export interface OpenSeaOptions {
  wave: Texture
  displacement: Texture
  random: () => number
}

export class OpenSea implements Place {
  readonly container = new Container()

  private readonly farLayer = new Container()
  private readonly seaLayer = new Container()
  private readonly actors = new Container()

  private readonly ocean: Ocean
  private readonly shore = new Graphics()
  private readonly gulls: Gull[] = []
  private readonly sails: DistantSail[] = []

  private readonly random: () => number
  private readonly waveTexture: Texture
  private width = 1
  private height = 1
  private time = 0
  private daylight = 0.35
  private weather = 0
  private seaPalette: OceanPalette = SEA_PALETTES.day!

  constructor(options: OpenSeaOptions) {
    this.random = options.random
    this.waveTexture = options.wave

    this.ocean = new Ocean(options.wave, options.displacement, this.random)
    this.seaLayer.addChild(this.ocean.container)

    this.farLayer.addChild(this.shore)
    this.actors.addChild(this.seaLayer, this.farLayer)

    this.container.addChild(this.actors)

    this.buildSails()
    this.buildGulls()
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)

    this.ocean.resize(this.width, this.height, this.waveTexture)
    this.ocean.setHorizon(0.56)

    this.drawShore()
    this.layoutSails()
  }

  setDaylight(t: number): void {
    this.daylight = clamp(t, 0, 1)
    this.applySeaPalette()
    this.drawShore()
  }

  setWeather(atmosphere: number): void {
    this.weather = clamp(atmosphere, 0, 1)
    this.ocean.setSwell(this.weather > 0.5 ? 2.4 : 0.7)
    this.applySeaPalette()
    this.drawShore()
  }

  /**
   * The colour of the water follows the hour and the weather.
   *
   * The boat sails from first light to the end of the day, and the water it
   * sails on has to be the water of that hour: blue at noon, amber at dusk,
   * black at night, and green-grey when the bora is up.
   */
  private applySeaPalette(): void {
    const palette: OceanPalette =
      this.weather > 0.5
        ? SEA_PALETTES.storm!
        : this.daylight > 0.86
          ? SEA_PALETTES.night!
          : this.daylight < 0.16
            ? SEA_PALETTES.dawn!
            : this.daylight > 0.62
              ? SEA_PALETTES.dusk!
              : SEA_PALETTES.day!

    if (palette === this.seaPalette) return
    this.seaPalette = palette
    this.ocean.setPalette(palette)
  }

  /** How big the sea is running, 0 (calm) to 3 (a bora). */
  setSwell(swell: number): void {
    this.ocean.setSwell(swell)
  }

  /** Use a rougher displacement map, for a storm. */
  setDisplacement(texture: Texture): void {
    this.ocean.setDisplacement(texture)
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    this.ocean.update(dtMs)

    // The sun's path on the water follows the hour, and is flattened by a
    // sea that is running big.
    const light = lightFor(this.daylight, this.weather)
    this.ocean.setGlint(light.sunX, light.strength * (1 - this.weather * 0.5))

    for (const gull of this.gulls) {
      gull.x += gull.speed * dt
      if (gull.x > this.width + 80) {
        gull.x = -80
        gull.y = this.height * (0.1 + this.random() * 0.24)
      }
      const flap = Math.sin(this.time * 6.5 + gull.phase)
      gull.sprite.clear()
      gull.sprite
        .moveTo(-9, 0)
        .quadraticCurveTo(-3, -6 * (flap > 0 ? 1 : 0.4), 0, 0)
        .quadraticCurveTo(3, -6 * (flap > 0 ? 1 : 0.4), 9, 0)
        .stroke({ width: LINE.medium, color: INK, alpha: 0.7 })
      gull.sprite.x = gull.x
      gull.sprite.y = gull.y + Math.sin(this.time * 1.1 + gull.phase) * gull.bob
    }

    for (const sail of this.sails) {
      sail.x += sail.drift * dt
      if (sail.x > this.width * 1.1) sail.x = -this.width * 0.1
      sail.container.x = sail.x
      sail.container.y =
        this.height * 0.545 + Math.sin(this.time * 0.8 + sail.phase) * (1.5 + this.weather * 4)
    }
  }

  /** The water line, for the boat to sit on. */
  get waterline(): number {
    return this.height * 0.56
  }

  /** Get breaking crest positions from the ocean for foam particle spawning. */
  getBreakingPositions(): { x: number; y: number }[] {
    return this.ocean.getBreakingPositions()
  }

  private drawShore(): void {
    const g = this.shore
    g.cacheAsTexture(false)
    g.clear()
    const light = lightFor(this.daylight, this.weather)

    const horizon = this.height * 0.56
    const shoreColour = hazed(light, shaded(light, 0x3b4a58, 0.7), 0.9)
    const treeColour = hazed(light, shaded(light, 0x2f4a44, 0.85), 0.85)

    // The low Adriatic shore, a flat line with a little of the lagoon in
    // front of it.
    const shoreY = horizon - this.height * 0.012

    g.moveTo(0, shoreY)
    for (let x = 0; x <= this.width; x += this.width / 22) {
      const bump = Math.sin(x * 0.008 + 1.2) * this.height * 0.004
      g.lineTo(x, shoreY + bump)
    }
    g.lineTo(this.width, horizon + 2)
    g.lineTo(0, horizon + 2)
    g.closePath().fill({ color: shoreColour, alpha: 0.85 })

    // A line of trees along it, softened into the haze.
    for (let i = 0; i < 34; i++) {
      const x = (i / 33) * this.width + this.random() * 12
      const h = this.height * (0.008 + this.random() * 0.009)
      g.ellipse(x, shoreY - h * 0.5, h * 0.8, h * 0.55).fill({
        color: treeColour,
        alpha: 0.8,
      })
    }

    // The campanile of Bellaria, far enough away to be a mark on the horizon.
    const towerX = this.width * 0.16
    const towerW = this.width * 0.018
    const towerH = this.height * 0.046
    g.rect(towerX, shoreY - towerH, towerW, towerH).fill({
      color: hazed(light, shaded(light, STONE, 0.8), 0.75),
      alpha: 0.82,
    })
    g.moveTo(towerX - towerW * 0.3, shoreY - towerH)
      .lineTo(towerX + towerW * 1.3, shoreY - towerH)
      .lineTo(towerX + towerW * 0.5, shoreY - towerH - this.height * 0.016)
      .closePath()
      .fill({ color: shoreColour, alpha: 0.92 })

    // The church beside it, with its own low roof.
    const churchX = towerX + towerW * 1.8
    const churchW = this.width * 0.042
    const churchH = this.height * 0.024
    g.rect(churchX, shoreY - churchH, churchW, churchH).fill({
      color: hazed(light, shaded(light, PAPER_DEEP, 0.75), 0.85),
      alpha: 0.62,
    })
    g.moveTo(churchX - 1, shoreY - churchH)
      .lineTo(churchX + churchW * 0.5, shoreY - churchH - this.height * 0.008)
      .lineTo(churchX + churchW + 1, shoreY - churchH)
      .closePath()
      .fill({ color: shoreColour, alpha: 0.85 })

    // A second tower further along the shore.
    const tower2 = this.width * 0.64
    g.rect(tower2, shoreY - this.height * 0.026, this.width * 0.011, this.height * 0.026).fill({
      color: hazed(light, shaded(light, STONE, 0.9), 0.85),
      alpha: 0.68,
    })
    g.moveTo(tower2 - 1, shoreY - this.height * 0.026)
      .lineTo(tower2 + this.width * 0.011 + 1, shoreY - this.height * 0.026)
      .lineTo(tower2 + this.width * 0.0055, shoreY - this.height * 0.038)
      .closePath()
      .fill({ color: shoreColour, alpha: 0.8 })

    // The water in front of the shore, a thin band of it catching the light.
    g.rect(0, horizon - 1, this.width, 3).fill({ color: hazed(light, SEA_LIGHT, 0.5), alpha: 0.26 })

    g.cacheAsTexture(true)
  }

  private buildSails(): void {
    const light = lightFor(this.daylight, this.weather)
    for (let i = 0; i < 5; i++) {
      const container = new Container()
      const size = 10 + this.random() * 16
      const hull = new Graphics()
      hullShape(hull, 0, 0, size, { random: this.random, colour: TIMBER_DEEP, light })

      const sail = new Graphics()
      sail
        .moveTo(-size * 0.06, -size * 0.06)
        .lineTo(-size * 0.02, -size * 0.92)
        .lineTo(size * 0.3, -size * 0.16)
        .closePath()
        .fill({ color: shaded(light, CANVAS, 0.6), alpha: 0.92 })
        .stroke({ width: LINE.hair, color: shaded(light, INK, 1), alpha: 0.4 })
      // The sunward face of the canvas.
      sail
        .moveTo(-size * 0.02, -size * 0.92)
        .lineTo(size * 0.3, -size * 0.16)
        .lineTo(size * 0.1, -size * 0.14)
        .closePath()
        .fill({ color: lit(light, CANVAS, 0.55), alpha: 0.6 })

      const mast = new Graphics()
      tapered(
        mast,
        { x: -size * 0.03, y: -size * 0.05 },
        { x: -size * 0.02, y: -size * 0.95 },
        1.2,
        shaded(light, INK, 0.9),
        0.6,
      )

      container.addChild(hull, mast, sail)
      container.alpha = 0.55 + this.random() * 0.3
      this.actors.addChild(container)

      this.sails.push({
        container,
        x: this.random() * this.width,
        drift: 3 + this.random() * 7,
        phase: this.random() * Math.PI * 2,
      })
    }
  }

  private layoutSails(): void {
    for (const sail of this.sails) {
      sail.container.x = sail.x
      sail.container.y = this.height * 0.545
    }
  }

  private buildGulls(): void {
    for (let i = 0; i < 7; i++) {
      const sprite = new Graphics()
      this.actors.addChild(sprite)
      this.gulls.push({
        sprite,
        x: this.random() * this.width,
        y: this.height * (0.08 + this.random() * 0.3),
        speed: 14 + this.random() * 26,
        bob: 5 + this.random() * 12,
        phase: this.random() * Math.PI * 2,
      })
    }
  }
}

export { FOAM, MOSS, PAPER, SKY_COLD, SEA_DEEP }
export { hatch, ink, wobble }
