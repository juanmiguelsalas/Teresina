/**
 * The scene director: who is on stage, and how one scene gives way to the next.
 *
 * The swap is asynchronous — a scene loads its plates before it is drawn — and
 * that is exactly where the old implementation broke. A scene that was
 * superseded while it was still loading would go on to write into display
 * objects that no longer existed.
 *
 * The fix is a generation counter. Every request bumps it; a scene that
 * finishes loading checks the counter before it takes the stage. If it has
 * moved on, the scene tears itself down and is discarded.
 *
 * The handover is a transition. The outgoing scene stays on stage
 * beneath the new one, the transition runs, and the outgoing scene is torn
 * down only once the transition completes. A player who asked for less
 * motion gets an instant cut with ARIA announcement.
 */

import { Container } from 'pixi.js'
import type { ManagedScene, SceneId } from './Scene.js'
import {
  createTransition,
  getDefaultTransition,
  type TransitionConfig,
  type TransitionInstance,
} from './Transition.js'

export type { TransitionConfig }

export type SceneFactory = (view: unknown) => ManagedScene

/** How much larger the frame sits before the incoming scene settles to 1. */
const SETTLE_ZOOM = 1.015

interface TransitionState {
  /** The transition instance in progress. */
  instance: TransitionInstance
  /** The outgoing scene, if there is one. */
  outgoing: ManagedScene | null
  /** Whether the incoming scene has been added to the stage. */
  incomingAdded: boolean
}

export class SceneDirector {
  private readonly root = new Container()
  private readonly factories = new Map<SceneId, SceneFactory>()
  private current: ManagedScene | null = null
  private currentId: SceneId | null = null
  private generation = 0
  private transition: TransitionState | null = null

  /** When true, scene changes cut instead of fade. */
  reducedMotion = false

  constructor() {
    this.root.sortableChildren = false
  }

  /** The container the director draws into. */
  get container(): Container {
    return this.root
  }

  /** The id of the scene on stage, if any. */
  get activeSceneId(): SceneId | null {
    return this.currentId
  }

  /** The scene on stage, if any. */
  get activeScene(): ManagedScene | null {
    return this.current
  }

  register(id: SceneId, factory: SceneFactory): void {
    this.factories.set(id, factory)
  }

  /**
   * Show a scene. If it is already on stage, the view model is updated
   * instead and the scene is left alone.
   *
   * @param id - The scene ID to show, or null to clear the stage
   * @param view - The view model for the scene
   * @param transition - Optional transition config. If not provided, a default
   *   transition is chosen based on the scene change type.
   */
  async show(id: SceneId | null, view: unknown, transition?: TransitionConfig): Promise<void> {
    if (id && this.current && this.currentId === id) {
      this.current.setView(view)
      return
    }

    const generation = ++this.generation

    this.beginTransition()

    if (!id) {
      this.currentId = null
      return
    }

    const factory = this.factories.get(id)
    if (!factory) {
      this.currentId = null
      return
    }

    const scene = factory(view)
    this.current = scene
    this.currentId = id
    this.root.addChild(scene.stack.root)

    await scene.onEnter()

    if (generation !== this.generation) {
      // Superseded while loading. Undo everything this scene did and leave.
      if (this.current === scene) {
        this.current = null
        this.currentId = null
      }
      // The scene may have been taken as a transition's outgoing; if so the
      // transition must not keep ticking a destroyed scene.
      if (this.transition?.outgoing === scene) this.transition = null
      this.discard(scene)
      return
    }

    scene.setView(view)
    this.arrive(scene, transition)
  }

  /** Advance the scene on stage, and any transition in progress. */
  update(dtMs: number): void {
    const trans = this.transition
    if (trans) {
      const done = trans.instance.update(dtMs)

      // The outgoing scene still lives until the transition is done.
      if (trans.outgoing && !done) trans.outgoing.update(dtMs)

      if (done) {
        const outgoing = trans.outgoing
        this.transition = null
        if (trans.incomingAdded) {
          // Ensure incoming scene is fully visible and positioned
          this.current!.stack.root.alpha = 1
        }
        if (outgoing) this.discard(outgoing)
      }
    }

    this.current?.update(dtMs)
  }

  /** Tell the scene on stage that the stage changed size. */
  resize(width: number, height: number): void {
    this.current?.onResize(width, height)
  }

  /** Tear the director down: the scene on stage and every pending request. */
  destroy(): void {
    this.generation++
    this.transition = null
    this.teardownCurrent()
    this.factories.clear()
    this.root.destroy({ children: true })
  }

  /**
   * Send the scene on stage into the transition instead of tearing it down.
   * The new scene will be added on top of it and the transition runs.
   */
  private beginTransition(): void {
    const outgoing = this.current
    this.current = null
    this.currentId = null

    // A transition still in flight cannot be left orphaned: its outgoing scene
    // would never be torn down. Close it out before starting the next one.
    if (this.transition) {
      const stale = this.transition
      this.transition = null
      if (stale.outgoing) this.discard(stale.outgoing)
    }

    if (!outgoing) return

    if (this.reducedMotion) {
      this.discard(outgoing)
      return
    }

    outgoing.clearBeats()
    outgoing.onExit()
    // A scene that was mid-fade-in arrives at full strength before it leaves.
    outgoing.stack.root.alpha = 1

    // Determine transition kind based on scene IDs
    const transitionKind = this.getTransitionKind(outgoing.id, this.currentId)
    const config = getDefaultTransition(transitionKind)

    this.transition = {
      instance: createTransition(config, outgoing.stack.root, new Container()),
      outgoing,
      incomingAdded: false,
    }
  }

  /** Determine the transition kind based on the scene change. */
  private getTransitionKind(
    from: SceneId | null,
    to: SceneId | null,
  ): 'dawn' | 'dusk' | 'travel' | 'storm' | 'scene' {
    // Dawn/Dusk transitions
    if (to === 'dawn' || from === 'dawn') return 'dawn'
    if (to === 'night' || from === 'night') return 'dusk'

    // Travel transitions (sea scene changes)
    if (
      (from === 'sea' &&
        (to === 'harbor' ||
          to === 'settlement' ||
          to === 'squero' ||
          to === 'market' ||
          to === 'land')) ||
      (to === 'sea' &&
        (from === 'harbor' ||
          from === 'settlement' ||
          from === 'squero' ||
          from === 'market' ||
          from === 'land'))
    ) {
      return 'travel'
    }

    // Storm transition
    if (to === 'sea' && from === 'sea') return 'storm' // Storm within sea scene

    // Default scene change
    return 'scene'
  }

  /** The incoming scene arrives: run the transition. */
  private arrive(scene: ManagedScene, config?: TransitionConfig): void {
    if (this.reducedMotion) {
      scene.stack.root.alpha = 1
      this.transition = null
      return
    }

    scene.stack.root.alpha = 0

    // A short zoom settle: the frame starts a hair wide and eases home, so a
    // scene arrives rather than appears. Scenes that zoom themselves are
    // left alone.
    if (scene.camera.targetZoom === 1) {
      scene.camera.zoom = SETTLE_ZOOM
      scene.camera.targetZoom = 1
    }

    // If we have a pending transition, attach the incoming scene to it
    if (this.transition) {
      const trans = this.transition
      // Replace the placeholder incoming container with the actual scene
      const placeholder = trans.instance.incoming
      const parent = placeholder.parent
      if (parent) {
        const index = parent.getChildIndex(placeholder)
        parent.removeChild(placeholder)
        parent.addChildAt(scene.stack.root, index)
      }
      trans.instance.incoming = scene.stack.root
      trans.incomingAdded = true

      // If a custom transition config was provided, recreate the transition
      if (config) {
        const outgoingContainer = trans.instance.outgoing
        trans.instance.destroy()
        trans.instance = createTransition(config, outgoingContainer, scene.stack.root)
      }
    } else {
      // No outgoing scene, just fade in
      const defaultConfig = getDefaultTransition('scene')
      const finalConfig = config ?? defaultConfig
      this.transition = {
        instance: createTransition(finalConfig, new Container(), scene.stack.root),
        outgoing: null,
        incomingAdded: true,
      }
      this.root.addChild(scene.stack.root)
    }
  }

  /** Tear the current scene down at once, crossfade or not. */
  private teardownCurrent(): void {
    const scene = this.current
    this.current = null
    this.currentId = null
    if (scene) this.discard(scene)
  }

  /** Remove a scene from the stage and destroy it. */
  private discard(scene: ManagedScene): void {
    this.root.removeChild(scene.stack.root)
    scene.clearBeats()
    scene.onExit()
    scene.destroy()
  }
}
