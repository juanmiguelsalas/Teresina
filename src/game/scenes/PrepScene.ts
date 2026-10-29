/**
 * The preparation.
 *
 * The chart on the table, the grounds marked, the pins dropped, the route
 * pencilled in. Everything about a sortie is decided in this room before the
 * boat leaves the quay.
 */

import { Graphics } from 'pixi.js'
import { ChartTable } from '../art/places/chartTable.js'
import type { Place } from '../art/place.js'
import type { PrepView } from '../bridge/views.js'
import type { SceneContext } from '../runtime/Scene.js'
import { PlaceScene } from './PlaceScene.js'

export class PrepScene extends PlaceScene<PrepView> {
  readonly id = 'prep' as const

  private chart: ChartTable | null = null
  private readonly detail = new Graphics()

  constructor(ctx: SceneContext, view: PrepView) {
    super(ctx, view)
    this.daylight = 0.35
  }

  protected override async createPlace(): Promise<Place> {
    const chart = new ChartTable({ random: this.ctx.random })
    this.chart = chart
    return chart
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

  protected override onView(view: PrepView): void {
    if (!this.chart) return
    const index = view.zones.findIndex((zone) => zone.id === view.selectedZone)
    this.chart.chooseGround(index >= 0 ? index : 0)
  }

  private drawDetail(): void {
    const g = this.detail
    g.clear()
    if (!this.chart) return
    this.chart.buildPins()
  }
}
