/**
 * First light.
 *
 * The day begins: the boat is loaded, the forecast is read, and the port is
 * still asleep except for the lamps. The light is the cold blue of four in
 * the morning with one warm streak on the horizon.
 */

import type { DawnView } from '../bridge/views.js'
import type { SceneContext } from '../runtime/Scene.js'
import { CanalScene } from './CanalScene.js'

export class DawnScene extends CanalScene<DawnView> {
  readonly id = 'dawn' as const

  constructor(ctx: SceneContext, view: DawnView) {
    super(ctx, view, { daylight: 0.12 })
  }

  protected override hour(): number {
    return 0.12
  }
}
