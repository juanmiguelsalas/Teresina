/**
 * The port of Bellaria.
 *
 * The canal, the quays, the houses, the moored boats — the same drawing at
 * three hours of the day. Dawn is the cold blue before the sun; the harbour
 * is the working middle of the day; the night is the lamps and the lamp-lit
 * windows and the black water.
 *
 * The three scenes differ only in their light and in what is happening on
 * the quay, so they share this base and give it an hour.
 */

import { Container, Graphics } from 'pixi.js'
import { PortCanal } from '../art/places/portCanal.js'
import type { Place } from '../art/place.js'
import { clamp } from '../runtime/Easing.js'
import type { SceneContext } from '../runtime/Scene.js'
import { PlaceScene } from './PlaceScene.js'

export interface CanalSceneOptions {
  /** The hour of the day, 0 at first light and 1 at the end. */
  daylight: number
}

export abstract class CanalScene<TView = unknown> extends PlaceScene<TView> {
  protected canal: PortCanal | null = null
  private readonly detail = new Graphics()

  constructor(ctx: SceneContext, initialView: TView, options: CanalSceneOptions) {
    super(ctx, initialView)
    this.daylight = options.daylight
  }

  protected override async createPlace(): Promise<Place> {
    const canal = new PortCanal({ random: this.ctx.random })
    this.canal = canal
    return canal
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

  /** The hour this scene is set at, when the view does not say otherwise. */
  protected hour(): number {
    return this.daylight
  }

  /** Draw the things that happen on the quay. */
  protected drawDetail(): void {
    const g = this.detail
    g.clear()
    if (!this.canal) return

    this.canal.buildVillageSide(g)
    this.canal.buildQuaySide(g)
  }

  /** What the player has landed, laid out on the quay. */
  protected drawLandedCatch(): void {
    if (!this.canal) return
    this.canal.buildLandedCatch(this.detail)
  }

  override setDaylight(t: number): void {
    this.daylight = clamp(t, 0, 1)
    super.setDaylight(this.daylight)
  }
}

export { Container }
