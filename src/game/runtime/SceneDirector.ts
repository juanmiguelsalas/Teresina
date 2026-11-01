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
 * The handover itself is a crossfade. The outgoing scene stays on stage
 * beneath the new one, both alphas run against the clock in `update`, and the
 * outgoing scene is torn down only once it is fully dark. A player who asked
 * for less motion gets a straight cut.
 */

import { Container } from 'pixi.js'
import type { ManagedScene, SceneId } from './Scene.js'

export type SceneFactory = (view: unknown) => ManagedScene

/** How long the incoming scene takes to arrive, in ms. */
const FADE_IN_MS = 420
/** How long the outgoing scene takes to leave, in ms. */
const FADE_OUT_MS = 260
/** How much larger the frame sits before the incoming scene settles to 1. */
const SETTLE_ZOOM = 1.015

interface Crossfade {
  /** The scene on its way out, if there is one. */
  outgoing: ManagedScene | null
  /** How far the outgoing scene has left, 0 to 1. */
  out: number
  /** How far the incoming scene has arrived, 0 to 1. */
  in: number
}

export class SceneDirector {
  private readonly root = new Container()
  private readonly factories = new Map<SceneId, SceneFactory>()
  private current: ManagedScene | null = null
  private currentId: SceneId | null = null
  private generation = 0
  private crossfade: Crossfade | null = null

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
   */
  async show(id: SceneId | null, view: unknown): Promise<void> {
    if (id && this.current && this.currentId === id) {
      this.current.setView(view)
      return
    }

    const generation = ++this.generation

    this.beginCrossfade()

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
      // The scene may have been taken as a crossfade's outgoing; if so the
      // fade must not keep ticking a destroyed scene. The scene that
      // superseded this one starts its own arrival when it takes the stage.
      if (this.crossfade?.outgoing === scene) this.crossfade = null
      this.discard(scene)
      return
    }

    scene.setView(view)
    this.arrive(scene)
  }

  /** Advance the scene on stage, and any crossfade in progress. */
  update(dtMs: number): void {
    const fade = this.crossfade
    if (fade) {
      const dt = dtMs / 1000
      fade.out = Math.min(1, fade.out + dt / (FADE_OUT_MS / 1000))
      fade.in = Math.min(1, fade.in + dt / (FADE_IN_MS / 1000))

      if (fade.outgoing) {
        fade.outgoing.stack.root.alpha = 1 - fade.out
        // The scene on its way out still lives until it is dark.
        if (fade.out < 1) fade.outgoing.update(dtMs)
      }
      if (this.current) this.current.stack.root.alpha = fade.in

      // The transition is over only when both fades have run their course.
      if (fade.out >= 1 && fade.in >= 1) {
        const outgoing = fade.outgoing
        this.crossfade = null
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
    this.crossfade = null
    this.teardownCurrent()
    this.factories.clear()
    this.root.destroy({ children: true })
  }

  /**
   * Send the scene on stage into the crossfade instead of tearing it down.
   * The new scene will be added on top of it and the pair fades together.
   */
  private beginCrossfade(): void {
    const outgoing = this.current
    this.current = null
    this.currentId = null

    // A fade still in flight cannot be left orphaned: its outgoing scene
    // would never be torn down. Close it out before starting the next one.
    if (this.crossfade) {
      const stale = this.crossfade
      this.crossfade = null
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
    this.crossfade = { outgoing, out: 0, in: 0 }
  }

  /** The incoming scene arrives: fade it in and settle the camera. */
  private arrive(scene: ManagedScene): void {
    if (this.reducedMotion) {
      scene.stack.root.alpha = 1
      this.crossfade = null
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

    // The arrival clock starts when the scene actually takes the stage, so a
    // slow load does not eat its own fade.
    if (this.crossfade) {
      this.crossfade.in = 0
    } else {
      this.crossfade = { outgoing: null, out: 1, in: 0 }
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
