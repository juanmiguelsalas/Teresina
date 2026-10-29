/**
 * The title: the lagoon at first light.
 *
 * The sea with the boat already on it, the campanile of Bellaria small on
 * the horizon, the gulls working the wind and the dust in the light. The
 * camera drifts and never quite settles, the way a boat does.
 */

import { Container, Rectangle } from 'pixi.js'
import { Bragozzo } from '../actors/Bragozzo.js'
import { OpenSea } from '../art/places/openSea.js'
import type { Place } from '../art/place.js'
import { ParticleField } from '../fx/ParticleFX.js'
import type { TitleView } from '../bridge/views.js'
import { clamp } from '../runtime/Easing.js'
import type { SceneContext } from '../runtime/Scene.js'
import { PlaceScene } from './PlaceScene.js'

export class TitleScene extends PlaceScene<TitleView> {
  /** The camera drifts on the title, so the drawing is a little wider than the frame. */
  protected override readonly overscan = 40

  readonly id = 'title' as const

  private boat: Bragozzo | null = null
  private dust: ParticleField | null = null
  private dustTimer = 0
  private time = 0
  private drift = 0

  constructor(ctx: SceneContext, view: TitleView) {
    super(ctx, view)
    this.daylight = 0.18
  }

  protected override async createPlace(): Promise<Place> {
    const [wave, displaceWater, foam, crate, dustTexture] = await Promise.all([
      this.ctx.assets.load('fx.wave'),
      this.ctx.assets.load('fx.displace.water'),
      this.ctx.assets.load('fx.foam'),
      this.ctx.assets.load('fx.crate'),
      this.ctx.assets.load('fx.dust'),
    ])

    const sea = new OpenSea({ wave, displacement: displaceWater, random: this.ctx.random })
    this.sky.setClouds(this.ctx.random, 8)

    this.boat = new Bragozzo({ foam, crate, random: this.ctx.random })
    this.stack.actors.addChild(this.boat.container)

    this.dust = new ParticleField(
      {
        texture: dustTexture,
        capacity: 90,
        bounds: new Rectangle(-200, -200, 1600, 900),
        animateColor: true,
      },
      this.ctx.random,
    )
    this.stack.actors.addChild(this.dust.container)

    return sea
  }

  override async onEnter(): Promise<void> {
    await super.onEnter()
    this.setDaylight(this.daylight)
  }

  override onResize(width: number, height: number): void {
    super.onResize(width, height)
    if (this.dust) {
      this.dust.container.boundsArea = new Rectangle(0, 0, width, height)
    }
    if (this.boat) {
      this.boat.resize(width, height)
      this.boat.setPosition(width * 0.46, height * 0.78)
    }
  }

  override update(dtMs: number): void {
    super.update(dtMs)
    const dt = dtMs / 1000
    this.time += dt

    // The boat works across the swell and the camera never stops moving.
    if (this.boat) {
      this.boat.setSwell(1.1)
      this.boat.setTrim('full')
      this.boat.setWind('maestrale')
      this.boat.setPosition(
        this.ctx.width * 0.46 + Math.sin(this.time * 0.12) * this.ctx.width * 0.02,
        this.ctx.height * 0.78 + Math.sin(this.time * 0.4) * this.ctx.height * 0.008,
      )
    }

    this.drift += dt * 6
    this.camera.set(Math.sin(this.drift * 0.02) * 10, Math.sin(this.drift * 0.013 + 1.1) * 6)

    if (this.dust) {
      this.dustTimer += dtMs
      if (this.dustTimer > 260) {
        this.dustTimer = 0
        this.seedDust()
      }
      this.dust.update(dtMs)
    }
  }

  private seedDust(): void {
    if (!this.dust) return
    this.dust.spawn(this.ctx.random() * this.ctx.width, this.ctx.height + 20, {
      vx: -8 - this.ctx.random() * 16,
      vy: -6 - this.ctx.random() * 10,
      life: 9000 + this.ctx.random() * 6000,
      size: 0.3 + this.ctx.random() * 0.7,
      alpha: 0.1 + this.ctx.random() * 0.18,
      tint: 0xf6e8c8,
    })
  }

  override setDaylight(t: number): void {
    super.setDaylight(clamp(t, 0, 1))
  }
}

export { Container }
