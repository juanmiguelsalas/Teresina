/**
 * Evening.
 *
 * The boat is in, the catch is counted, and the lamps come on along the
 * canal. This is the hour the day ends in, whatever else happened in it.
 */

import type { NightView } from '../bridge/views.js'
import type { SceneContext } from '../runtime/Scene.js'
import { CanalScene } from './CanalScene.js'

export class NightScene extends CanalScene<NightView> {
  readonly id = 'night' as const

  constructor(ctx: SceneContext, view: NightView) {
    super(ctx, view, { daylight: 0.95 })
  }

  protected override hour(): number {
    return 0.95
  }

  protected override onView(): void {
    this.setDaylight(this.hour())
  }
}
