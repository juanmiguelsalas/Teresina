/**
 * The market.
 *
 * The pescheria, with the boats coming in and the catch on the boards. The
 * price of a crate is decided here, in the open, by the people who eat it.
 */

import { Graphics } from 'pixi.js'
import { Pescheria } from '../art/places/pescheria.js'
import type { Place } from '../art/place.js'
import type { MarketView } from '../bridge/views.js'
import type { SceneContext } from '../runtime/Scene.js'
import { PlaceScene } from './PlaceScene.js'

export class MarketScene extends PlaceScene<MarketView> {
  readonly id = 'market' as const

  private market: Pescheria | null = null
  private readonly detail = new Graphics()

  constructor(ctx: SceneContext, view: MarketView) {
    super(ctx, view)
    this.daylight = 0.62
  }

  protected override async createPlace(): Promise<Place> {
    const market = new Pescheria({ random: this.ctx.random })
    this.market = market
    return market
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
    if (!this.market) return
    this.market.buildPriceBoard(g)
    this.market.buildBackhouse(g)
  }
}
