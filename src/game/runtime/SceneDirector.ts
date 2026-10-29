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
 */

import { Container } from 'pixi.js'
import type { ManagedScene, SceneId } from './Scene.js'

export type SceneFactory = (view: unknown) => ManagedScene

export class SceneDirector {
  private readonly root = new Container()
  private readonly factories = new Map<SceneId, SceneFactory>()
  private current: ManagedScene | null = null
  private currentId: SceneId | null = null
  private generation = 0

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

    this.teardownCurrent()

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
      this.root.removeChild(scene.stack.root)
      scene.clearBeats()
      scene.onExit()
      scene.destroy()
      return
    }

    scene.setView(view)
  }

  /** Advance the scene on stage. */
  update(dtMs: number): void {
    this.current?.update(dtMs)
  }

  /** Tell the scene on stage that the stage changed size. */
  resize(width: number, height: number): void {
    this.current?.onResize(width, height)
  }

  /** Tear the director down: the scene on stage and every pending request. */
  destroy(): void {
    this.generation++
    this.teardownCurrent()
    this.factories.clear()
    this.root.destroy({ children: true })
  }

  private teardownCurrent(): void {
    const scene = this.current
    this.current = null
    this.currentId = null
    if (!scene) return
    this.root.removeChild(scene.stack.root)
    scene.clearBeats()
    scene.onExit()
    scene.destroy()
  }
}
