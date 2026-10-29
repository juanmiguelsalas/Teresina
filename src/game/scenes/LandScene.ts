/**
 * The village square.
 *
 * The shore: the boat is on the stones, the catch is being carried up, and
 * the village has its own business to attend to. Three actions a day, and
 * the day is what is left of it.
 */

import { Graphics } from 'pixi.js'
import { Village } from '../art/places/village.js'
import type { Place } from '../art/place.js'
import type { LandView } from '../bridge/views.js'
import type { SceneContext } from '../runtime/Scene.js'
import { PlaceScene } from './PlaceScene.js'

export class LandScene extends PlaceScene<LandView> {
  readonly id = 'land' as const

  private village: Village | null = null
  private readonly detail = new Graphics()

  constructor(ctx: SceneContext, view: LandView) {
    super(ctx, view)
    this.daylight = 0.78
  }

  protected override async createPlace(): Promise<Place> {
    const village = new Village({ random: this.ctx.random })
    this.village = village
    return village
  }

  override async onEnter(): Promise<void> {
    await super.onEnter()
    this.stack.actors.addChild(this.detail)
    this.setDaylight(this.daylight)
  }

  override onResize(width: number, height: number): void {
    super.onResize(width, height)
    this.detail.x = -this.overscan
    this.drawDetail()
  }

  private drawDetail(): void {
    const g = this.detail
    g.clear()
    if (!this.village) return
    this.village.buildSquareFurniture(g)
  }
}
