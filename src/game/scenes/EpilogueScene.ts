/**
 * The epilogue.
 *
 * The draughtsman's sheet of the Teresina: the sheer line, the sections, the
 * rig, the dimensions. The boat was drawn before she was ever built, and the
 * game ends on the drawing rather than on the boat.
 */

import { BoatProfile } from '../art/places/boatProfile.js'
import type { Place } from '../art/place.js'
import type { EpilogueView } from '../bridge/views.js'
import type { SceneContext } from '../runtime/Scene.js'
import { PlaceScene } from './PlaceScene.js'

export class EpilogueScene extends PlaceScene<EpilogueView> {
  readonly id = 'epilogue' as const

  constructor(ctx: SceneContext, view: EpilogueView) {
    super(ctx, view)
    this.daylight = 0.9
  }

  protected override async createPlace(): Promise<Place> {
    return new BoatProfile({ random: this.ctx.random })
  }
}
