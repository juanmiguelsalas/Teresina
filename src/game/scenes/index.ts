/**
 * The scene registry.
 *
 * The director asks this table for a scene when the game needs one on stage.
 * The view model is passed to the factory so a scene can build itself around
 * the state it is about to draw.
 */

import type { SceneDirector } from '../runtime/SceneDirector.js'
import type { SceneContext } from '../runtime/Scene.js'
import { DawnScene } from './DawnScene.js'
import { EpilogueScene } from './EpilogueScene.js'
import { HarborScene } from './HarborScene.js'
import { LandScene } from './LandScene.js'
import { MarketScene } from './MarketScene.js'
import { NightScene } from './NightScene.js'
import { PrepScene } from './PrepScene.js'
import { SeaScene } from './SeaScene.js'
import { SettlementScene } from './SettlementScene.js'
import { SqueroScene } from './SqueroScene.js'
import { TitleScene } from './TitleScene.js'
import type {
  DawnView,
  EpilogueView,
  HarborView,
  LandView,
  MarketView,
  NightView,
  PrepView,
  SeaView,
  SettlementView,
  SqueroView,
  TitleView,
} from '../bridge/views.js'

export function registerScenes(director: SceneDirector, ctx: SceneContext): void {
  director.register('title', (view) => new TitleScene(ctx, view as TitleView))

  director.register('dawn', (view) => new DawnScene(ctx, view as DawnView))
  director.register('prep', (view) => new PrepScene(ctx, view as PrepView))
  director.register('sea', (view) => new SeaScene(ctx, view as SeaView))
  director.register('market', (view) => new MarketScene(ctx, view as MarketView))
  director.register('land', (view) => new LandScene(ctx, view as LandView))
  director.register('night', (view) => new NightScene(ctx, view as NightView))
  director.register('harbor', (view) => new HarborScene(ctx, view as HarborView))
  director.register('squero', (view) => new SqueroScene(ctx, view as SqueroView))
  director.register('settlement', (view) => new SettlementScene(ctx, view as SettlementView))
  director.register('epilogue', (view) => new EpilogueScene(ctx, view as EpilogueView))
}
