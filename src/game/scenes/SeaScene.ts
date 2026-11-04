/**
 * The sea.
 *
 * This is the scene the whole game is played in: a bragozzo leaving the port
 * of Bellaria at four in the morning, working its way out to the fishing
 * ground, hauling, being caught by a bora, and coming home.
 *
 * Everything in it is drawn — the shore on the horizon, the sails of the
 * other boats, the gulls, the water itself, and the boat. There is no
 * photograph behind the animation. The rules core decides what happens and
 * the `EmittedEvent` it produces is the script: a haul, a storm, a leg of
 * travel — each one is a beat, and the beats are played while the simulation
 * carries on regardless.
 *
 * The scene implements `SeaStage`, which is the whole interface a beat script
 * is given. That is deliberate: the scripts in `seaBeats.ts` can be read — and
 * tested — without knowing anything about Pixi.
 */

import { Container, Rectangle, Texture } from 'pixi.js'
import type { EmittedEvent } from '../../core/types.js'
import type { SailTrim, Wind } from '../../core/types.js'
import { Bragozzo } from '../actors/Bragozzo.js'
import { OpenSea } from '../art/places/openSea.js'
import type { Place } from '../art/place.js'
import { ParticleField } from '../fx/ParticleFX.js'
import { createPostFXStack } from '../fx/PostFXStack.js'
import { createLensGlare, type LensGlare } from '../fx/LensGlare.js'
import { HoldCounter } from '../ui/HoldCounter.js'
import { RouteChart } from '../ui/RouteChart.js'
import { TensionGauge } from '../ui/TensionGauge.js'
import { WindCompass } from '../ui/WindCompass.js'
import { clamp, lerp } from '../runtime/Easing.js'
import type { SceneContext } from '../runtime/Scene.js'
import type { SeaView } from '../bridge/views.js'
import { PLACE_OVERSCAN, PlaceScene } from './PlaceScene.js'
import type { SeaStage } from './seaBeats.js'
import {
  arriveBeat,
  haulBeat,
  sieveBeat,
  sinkBeat,
  stormBeat,
  tensionBeat,
  travelBackBeat,
  travelOutBeat,
  trimBeat,
} from './seaBeats.js'

/**
 * Where the horizon sits, as a fraction of the stage height.
 *
 * The open sea places its own horizon; the boat and the instruments are laid
 * out against the same line.
 */
const HORIZON = 0.56

/** Beat groups that should enable depth of field. */
const DOF_BEAT_GROUPS = new Set(['haul', 'travel'])

export class SeaScene extends PlaceScene<SeaView, SeaStage> implements SeaStage {
  /** The camera follows the boat down the coast, so the drawing is wider than the frame. */
  protected override readonly overscan = PLACE_OVERSCAN

  readonly id = 'sea' as const

  private readonly gauge = new TensionGauge()
  private readonly compass = new WindCompass()
  private readonly chart = new RouteChart()
  private readonly instruments = new Container()

  private sea: OpenSea | null = null
  private stormMap!: Texture
  private boat!: Bragozzo
  private spray!: ParticleField
  private foam!: ParticleField // foam from breaking waves
  private hold!: HoldCounter

  /** Where the boat is along the route, animated. */
  private chartPosition = 0
  /** Where the boat should be, from the view model. */
  private chartTarget = 0

  private time = 0
  private sinkAmount = 0
  private cratesInHold = 0
  /** True once the textures have loaded and the scene can be laid out. */
  private ready = false

  /** Lens glare from bright sources. */
  private lensGlare!: LensGlare
  /** Whether DoF is currently enabled for a beat. */
  private dofEnabled = false
  /** Current beat group for DoF tracking. */
  private currentBeatGroup: string | null = null
  /** Sun strength for lens glare. */
  private sunStrength = 0
  /** Whether a storm is active. */
  private stormActive = false

  constructor(ctx: SceneContext, view: SeaView) {
    super(ctx, view)
  }

  protected override async createPlace(): Promise<Place> {
    const [wave, displaceWater, displaceStorm, foam, crate, sprayTexture, _splashTexture] =
      await Promise.all([
        this.ctx.assets.load('fx.wave'),
        this.ctx.assets.load('fx.displace.water'),
        this.ctx.assets.load('fx.displace.storm'),
        this.ctx.assets.load('fx.foam'),
        this.ctx.assets.load('fx.crate'),
        this.ctx.assets.load('fx.spray'),
        this.ctx.assets.load('fx.splash'),
      ])

    this.stormMap = displaceStorm

    const sea = new OpenSea({ wave, displacement: displaceWater, random: this.ctx.random })
    this.sea = sea

    this.sky.setClouds(this.ctx.random, 8)

    this.spray = new ParticleField(
      {
        texture: sprayTexture,
        capacity: 220,
        bounds: new Rectangle(-200, -200, 1600, 1200),
        animateSize: true,
        animateColor: true,
      },
      this.ctx.random,
    )
    this.stack.actors.addChild(this.spray.container)

    // Foam particles from breaking waves
    this.foam = new ParticleField(
      {
        texture: foam,
        capacity: 300,
        bounds: new Rectangle(-200, -200, 1600, 1200),
        animateSize: true,
        animateColor: true,
        windField: true,
      },
      this.ctx.random,
    )
    this.stack.actors.addChild(this.foam.container)

    this.boat = new Bragozzo({ foam, crate, random: this.ctx.random })
    this.stack.actors.addChild(this.boat.container)

    this.hold = new HoldCounter(crate)
    this.instruments.addChild(
      this.chart.container,
      this.gauge.container,
      this.compass.container,
      this.hold.container,
    )
    this.stack.interface.addChild(this.instruments)

    // Initialize post-FX stack
    this.postFX = createPostFXStack({
      renderer: this.ctx.app.renderer,
      width: this.ctx.width,
      height: this.ctx.height,
      initialEra: this.view.stamp.era,
    })
    this.setPostFX(this.postFX)

    // Initialize lens glare (uses sun disc texture from sky)
    const sunTexture = this.sky.getDiscTexture?.() ?? Texture.WHITE
    this.lensGlare = createLensGlare({
      renderer: this.ctx.app.renderer,
      width: this.ctx.width,
      height: this.ctx.height,
      sourceTexture: sunTexture,
    })
    this.stack.world.addChild(this.lensGlare.container)

    return sea
  }

  override async build(): Promise<void> {
    this.ready = true
    this.applyView(this.view)
    this.onResize(this.ctx.width, this.ctx.height)
  }

  override onResize(width: number, height: number): void {
    super.onResize(width, height)
    if (!this.ready) return

    const unit = Math.min(width, height)
    const gaugeSize = unit * 0.16
    const compassSize = unit * 0.16

    // The instruments sit low and to the left, over the near water, where
    // their pale faces read against the dark.
    this.gauge.resize(gaugeSize, gaugeSize)
    this.gauge.container.x = width * 0.025
    this.gauge.container.y = height * 0.6

    this.compass.resize(compassSize, compassSize)
    this.compass.container.x = width * 0.025 + gaugeSize * 1.02
    this.compass.container.y = height * 0.6

    this.hold.resize(width * 0.19, height * 0.08)
    this.hold.container.x = width * 0.63
    this.hold.container.y = height * 0.76

    // The lead line down the right-hand edge of the picture.
    this.chart.resize(width * 0.11, height * 0.46)
    this.chart.container.x = width * 0.79
    this.chart.container.y = height * 0.12

    this.spray.container.boundsArea = new Rectangle(
      -width * 0.2,
      -height * 0.2,
      width * 1.4,
      height * 1.4,
    )

    this.boat.resize(width, height)

    if (this.lensGlare) {
      this.lensGlare.resize(width, height)
    }
    if (this.postFX) {
      this.postFX.resize(width, height)
    }
  }

  override update(dtMs: number): void {
    super.update(dtMs)
    if (!this.ready) return
    const dt = dtMs / 1000
    this.time += dt

    this.spray.update(dtMs)
    this.foam.update(dtMs)
    this.boat.update(dtMs)
    this.gauge.update(dtMs)
    this.compass.update(dtMs)
    this.chart.update(dtMs)

    // Spawn foam at breaking wave crests
    if (this.sea && this.sea.getBreakingPositions) {
      const breakingPositions = this.sea.getBreakingPositions()
      for (const pos of breakingPositions) {
        if (this.ctx.random() < 0.15) {
          // Spawn rate
          this.foam.spawn(pos.x + (this.ctx.random() - 0.5) * 8, pos.y, {
            vx: (this.ctx.random() - 0.5) * 30,
            vy: -10 - this.ctx.random() * 20,
            life: 800 + this.ctx.random() * 800,
            size: 0.4 + this.ctx.random() * 0.6,
            alpha: 0.3 + this.ctx.random() * 0.4,
            tint: 0xf2f5ef,
            gravity: 50,
            drag: 3,
            type: 'foam',
          })
        }
      }
    }

    // Pass waterline to weather layer for rain splash
    if (this.weatherLayer && this.sea) {
      this.weatherLayer.setWaterline(this.sea.waterline)
    }

    // Update sun strength for lens glare (based on daylight and weather)
    this.sunStrength = this.daylight * (1 - this.atmosphere * 0.7)
    this.lensGlare?.setSunStrength(this.sunStrength)
    this.lensGlare?.setStorm(this.stormActive)
    // Camera doesn't have rotation, use 0 for lens glare
    this.lensGlare?.update(dt, 0)

    // Update depth of field based on current beat group
    const beatGroup = this.sequencer.currentBeatGroup
    if (beatGroup !== this.currentBeatGroup) {
      this.currentBeatGroup = beatGroup
      const shouldEnable = DOF_BEAT_GROUPS.has(beatGroup ?? '')
      this.dofEnabled = shouldEnable
      if (this.postFX && this.postFX.dofFilter) {
        this.postFX.dofFilter.setEnabled(shouldEnable)
        if (shouldEnable) {
          this.postFX.dofFilter.setFocusDistance(0.6)
          this.postFX.dofFilter.setAperture(0.02)
        }
      }
    }

    // Update depth of field focus (track boat Y position)
    if (this.dofEnabled && this.postFX && this.postFX.dofFilter) {
      const boatY = this.boat.container.y
      const horizonY = this.ctx.height * HORIZON
      this.postFX.dofFilter.updateFocus(boatY, horizonY, this.ctx.height)
    }

    this.layoutBoat()
  }

  override onView(view: SeaView): void {
    super.onView(view)
    this.applyView(view)
  }

  /**
   * The simulation said what happened; play it.
   *
   * Every event the sea produces has a beat. Events the scene does not know
   * about are ignored — the rules core may say more than the presentation
   * cares to show, and that must never be an error.
   */
  override onEvents(events: EmittedEvent[]): void {
    for (const event of events) {
      switch (event.type) {
        case 'TRAVEL': {
          const beat =
            event.direction === 'out'
              ? travelOutBeat(event.blocks, event.wind)
              : travelBackBeat(event.blocks, event.wind)
          void this.sequencer.play(beat, this)
          break
        }

        case 'HAUL_DRAWN': {
          const crates = event.sacks ?? Math.max(1, event.cards.length)
          void this.sequencer.play(haulBeat(crates), this)
          break
        }

        case 'SIEVE_CHOSEN': {
          void this.sequencer.play(sieveBeat(event.sacks), this)
          break
        }

        case 'STORM': {
          this.stormActive = true
          void this.sequencer.play(stormBeat(event.damage, event.wind), this)
          break
        }

        case 'BOAT_SUNK': {
          void this.sequencer.play(sinkBeat(), this)
          break
        }

        case 'TENSION_CHANGED': {
          void this.sequencer.play(tensionBeat(event.tension), this)
          break
        }

        case 'SAIL_TRIMMED': {
          void this.sequencer.play(trimBeat(event.trim), this)
          break
        }

        case 'ARRIVED': {
          void this.sequencer.play(arriveBeat(), this)
          break
        }

        case 'NIGHT_AT_SEA': {
          this.setDaylight(1)
          break
        }

        default:
          break
      }
    }
  }

  // --- The stage interface the beats are given -----------------------------

  getChartPosition(): number {
    return this.chartPosition
  }

  getChartTarget(): number {
    return this.chartTarget
  }

  setChartPosition(ratio: number): void {
    this.chartPosition = clamp(ratio, 0, 1)
    this.chart.setPosition(this.chartPosition * this.zoneSpan, this.zoneSpan)
  }

  setNetOut(t: number): void {
    this.boat.setNetOut(t)
  }

  addCrate(): void {
    if (this.boat.addCrate()) {
      this.cratesInHold += 1
      this.hold.setCount(this.cratesInHold, this.view.holdCapacity)
    }
  }

  spawnSpray(count: number): void {
    const x = this.ctx.width * (0.22 + 0.56 * this.chartPosition)
    const y = this.ctx.height * HORIZON + 18
    for (let i = 0; i < count; i++) {
      this.spray.spawn(x + (this.ctx.random() - 0.5) * 40, y - this.ctx.random() * 24, {
        vx: (this.ctx.random() - 0.3) * 120,
        vy: -60 - this.ctx.random() * 120,
        life: 700 + this.ctx.random() * 700,
        size: 0.4 + this.ctx.random() * 0.8,
        alpha: 0.4 + this.ctx.random() * 0.4,
        tint: 0xf4f8f4,
      })
    }
  }

  setSwell(swell: number): void {
    this.sea?.setSwell(swell)
    this.boat.setSwell(swell)
  }

  setWind(wind: Wind): void {
    this.boat.setWind(wind.direction)
    this.compass.setWind(wind)
  }

  setTension(tension: number): void {
    this.gauge.setTension(tension, this.view.tensionMax)
    this.boat.setStrain(tension / Math.max(1, this.view.tensionMax))
  }

  setSailTrim(trim: SailTrim): void {
    this.boat.setTrim(trim)
  }

  setSeaState(atmosphere: number): void {
    this.setAtmosphere(atmosphere)
    if (atmosphere > 0.5) this.sea?.setDisplacement(this.stormMap)
  }

  strikeLightning(): void {
    this.weatherLayer?.strike()
    this.camera.addTrauma(0.4)
  }

  shake(amount: number): void {
    this.camera.addTrauma(Math.min(1, amount / 16))
  }

  setTimeScale(scale: number): void {
    this.sequencer.timeScale = clamp(scale, 0.1, 2)
  }

  sink(): void {
    this.sinkAmount = 1
  }

  // --- The view ------------------------------------------------------------

  /** The distance of the zone being fished, in the chart's own units. */
  private zoneSpan = 1

  private applyView(view: SeaView): void {
    if (!this.ready) return
    this.zoneSpan = Math.max(1, view.zoneDistance)
    this.chartTarget = clamp(view.distanceFromPort / this.zoneSpan, 0, 1)

    this.gauge.setTension(view.tension, view.tensionMax)
    this.compass.setWind(view.wind)
    this.boat.setWind(view.wind.direction)
    this.boat.setSwell(view.wind.strength)
    this.sea?.setSwell(view.wind.strength)

    if (view.trim) this.boat.setTrim(view.trim)

    this.setDaylight(view.dayProgress)

    // Update era in post-FX
    if (this.postFX && view.stamp.era) {
      this.postFX.setEra(view.stamp.era)
    }

    const held = view.hold.length
    if (held !== this.cratesInHold) {
      this.cratesInHold = held
      this.boat.clearHold()
      for (let i = 0; i < held; i++) this.boat.addCrate()
      this.hold.setCount(held, view.holdCapacity)
    }

    if (view.stormy) {
      this.setAtmosphere(Math.max(this.atmosphere, 0.7))
    }
  }

  // --- The look ------------------------------------------------------------

  /** Put the boat on the near water and point the camera at it. */
  private layoutBoat(): void {
    if (!this.ready) return
    const width = this.ctx.width
    const height = this.ctx.height

    // The boat rides the near water, below the horizon, so it is never
    // confused with the far shore.
    const x = width * (0.24 + 0.52 * this.chartPosition)
    const y = height * 0.74

    this.boat.setPosition(x, y)

    // A boat further out is a smaller boat — but it stays on the same water.
    const distance = lerp(0.9, 0.7, this.chartPosition)
    this.boat.setDistance(distance)
    this.boat.container.y = this.sinkAmount * height * 0.22
    this.boat.container.alpha = 1 - this.sinkAmount * 0.85

    this.chart.setPosition(this.chartPosition * this.zoneSpan, this.zoneSpan)

    // Camera look-ahead: anticipate boat position by half a second of velocity
    this.camera.lookAt(x + this.boat.velocityX * 0.5, 0)
  }
}
