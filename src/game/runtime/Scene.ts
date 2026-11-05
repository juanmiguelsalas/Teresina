/**
 * The scene contract.
 *
 * A scene is a self-contained animated composition of the game's place: it
 * draws into four layers, reads a view model, and reacts to intents. It never
 * touches game state directly and never talks to React.
 *
 * Scenes are created fresh every time they are shown and destroyed when they
 * are left. Nothing is reused across an entry, which is what makes the old
 * "resumed an async mount on a destroyed container" crash impossible.
 */

import type { Application } from 'pixi.js'
import type { EmittedEvent } from '../../core/types.js'
import type { AssetRegistry } from '../assets/registry.js'
import type { PostFXStack } from '../fx/PostFXStack.js'
import { Camera } from './Camera.js'
import { RenderStack } from './RenderStack.js'
import { Sequencer } from './Sequencer.js'

export type SceneId =
  | 'title'
  | 'dawn'
  | 'prep'
  | 'sea'
  | 'market'
  | 'land'
  | 'night'
  | 'harbor'
  | 'squero'
  | 'settlement'
  | 'epilogue'

export interface SceneContext {
  app: Application
  assets: AssetRegistry
  /** Deterministic visual randomness. Never `Math.random`. */
  random: () => number
  /** True when the player has asked for less motion. */
  reducedMotion: boolean
  /** Stage size in CSS pixels. */
  width: number
  height: number
  /** The post-processing stack the runtime applies to the frame. */
  postFX: PostFXStack
}

/**
 * What the director needs from a scene.
 *
 * The director is deliberately not generic: a scene's beat sequencer is typed
 * to its own view model, and holding a `GameScene<SeaView>` in a container
 * that also holds `GameScene<TitleView>` would force the two to share a type
 * parameter they do not have in common.
 */
export interface ManagedScene {
  readonly id: SceneId
  readonly stack: RenderStack
  readonly camera: Camera
  onEnter(): Promise<void>
  onExit(): void
  update(dtMs: number): void
  onResize(width: number, height: number): void
  setView(view: unknown): void
  onEvents(events: EmittedEvent[]): void
  /** Advance the scene's beat clock. */
  tickBeats(dtMs: number): void
  clearBeats(): void
  destroy(): void
}

export abstract class GameScene<TView = unknown, TStage = TView> implements ManagedScene {
  abstract readonly id: SceneId

  readonly stack = new RenderStack()
  readonly camera = new Camera()
  /**
   * The beat clock.
   *
   * `TStage` is what the beat scripts are allowed to touch. It is usually the
   * scene itself, but it is a separate type from the view model so that a beat
   * script can be handed a fake stage in a test and never reach into Pixi.
   */
  readonly sequencer: Sequencer<TStage>

  protected view: TView
  protected readonly ctx: SceneContext

  private entered = false

  constructor(ctx: SceneContext, initialView: TView) {
    this.ctx = ctx
    this.view = initialView
    this.sequencer = new Sequencer<TStage>()
  }

  get isEntered(): boolean {
    return this.entered
  }

  /** Build the scene. Called once, right after the scene is created. */
  async onEnter(): Promise<void> {
    this.entered = true
  }

  /** Tear the scene down. Must be synchronous and must not await. */
  onExit(): void {
    this.entered = false
  }

  /** Called every frame while the scene is the current one. */
  update(_dtMs: number): void {}

  /** The stage changed size. */
  onResize(_width: number, _height: number): void {}

  /** The view model changed while this scene was already on stage. */
  setView(view: unknown): void {
    this.view = view as TView
    this.onView(this.view)
  }

  /** Hook for scenes that care about view changes. */
  protected onView(_view: TView): void {}

  /**
   * Presentation events the simulation emitted since the last frame.
   *
   * This is how a haul becomes an animation: the rules core emits HAUL_DRAWN
   * with the cards it drew, and the scene plays the net sequence for it. The
   * scene never asks the core what happened — it is told.
   */
  onEvents(_events: EmittedEvent[]): void {}

  /** Advance the beat clock. */
  tickBeats(dtMs: number): void {
    this.sequencer.update(dtMs)
  }

  /** Drop every beat that is waiting or running. */
  clearBeats(): void {
    this.sequencer.clear()
  }

  /**
   * A duration that collapses to zero when the player asked for less motion.
   * Scenes write `this.duration(700)` and get an instant state change under
   * reduced motion, with no branching of their own.
   */
  protected duration(ms: number): number {
    return this.ctx.reducedMotion ? 0 : ms
  }

  /** Destroy the scene's display objects. */
  destroy(): void {
    this.sequencer.clear()
    this.stack.root.destroy({ children: true })
  }
}
