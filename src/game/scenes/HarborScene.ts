/**
 * The harbour.
 *
 * The middle of the day at Bellaria: the quays busy, the catch on the
 * stones, the fleet in from the sea. The recognition of the town is the
 * number of people who know the boat.
 */

import type { HarborView } from '../bridge/views.js'
import type { SceneContext } from '../runtime/Scene.js'
import { CanalScene } from './CanalScene.js'

export class HarborScene extends CanalScene<HarborView> {
  readonly id = 'harbor' as const

  constructor(ctx: SceneContext, view: HarborView) {
    super(ctx, view, { daylight: 0.55 })
  }

  protected override hour(): number {
    return this.view.isNight ? 0.94 : 0.55
  }

  protected override onView(): void {
    this.setDaylight(this.hour())
  }
}
