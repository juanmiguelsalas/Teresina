/**
 * The settlement.
 *
 * The net loft at the end of the day: the debts settled at the table, the
 * nets hanging, the lamps burning low. The one scene in the game that is
 * about people rather than water.
 */

import { Graphics } from 'pixi.js'
import { NetLoft } from '../art/places/netLoft.js'
import type { Place } from '../art/place.js'
import type { SettlementView } from '../bridge/views.js'
import type { SceneContext } from '../runtime/Scene.js'
import { PlaceScene } from './PlaceScene.js'

export class SettlementScene extends PlaceScene<SettlementView> {
  readonly id = 'settlement' as const

  private loft: NetLoft | null = null
  private readonly detail = new Graphics()

  constructor(ctx: SceneContext, view: SettlementView) {
    super(ctx, view)
    this.daylight = 0.98
  }

  protected override async createPlace(): Promise<Place> {
    const loft = new NetLoft({ random: this.ctx.random })
    this.loft = loft
    return loft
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
    if (!this.loft) return
    this.loft.buildContents()
  }
}
