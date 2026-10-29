/**
 * The boatyard.
 *
 * The squero, where the Teresina is repaired between trips: the hull on the
 * stocks, the caulking bench, the plank stacked along the wall. From the
 * second era there is an engine to fit as well.
 */

import { Graphics } from 'pixi.js'
import { Squero } from '../art/places/squero.js'
import type { Place } from '../art/place.js'
import type { SqueroView } from '../bridge/views.js'
import type { SceneContext } from '../runtime/Scene.js'
import { PlaceScene } from './PlaceScene.js'

export class SqueroScene extends PlaceScene<SqueroView> {
  readonly id = 'squero' as const

  private squero: Squero | null = null
  private readonly detail = new Graphics()

  constructor(ctx: SceneContext, view: SqueroView) {
    super(ctx, view)
    this.daylight = 0.42
  }

  protected override async createPlace(): Promise<Place> {
    const squero = new Squero({
      random: this.ctx.random,
      hasEngine: this.view.hasEngine,
    })
    this.squero = squero
    return squero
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
    if (!this.squero) return
    this.squero.buildWorkshop(g)
    this.squero.buildStores(g)
    this.squero.buildEngine(g)
  }
}
