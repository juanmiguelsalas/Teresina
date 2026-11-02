/**
 * The game runtime: one Pixi application for the whole session.
 *
 * The application is created outside React, behind a module-level promise, so
 * React's double-invoked effects cannot produce a second renderer. The canvas
 * is created once and re-parented into whichever stage slot is on screen.
 *
 * The runtime owns:
 *   - the renderer and the ticker
 *   - the texture registry
 *   - the scene director and the scene registry
 *   - the bridge that listens to the store
 *   - the deterministic visual random source
 */

import { Application, UPDATE_PRIORITY } from 'pixi.js'
import { scopedRng, type Rng } from '../../core/rng.js'
import { AssetRegistry } from '../assets/registry.js'
import { connectStoreBridge } from '../bridge/storeBridge.js'
import { PostFX } from '../fx/PostFX.js'
import { SceneDirector } from './SceneDirector.js'
import type { SceneContext, SceneId } from './Scene.js'
import { respectsReducedMotion, subscribeToReducedMotion } from './motion.js'
import { registerScenes } from '../scenes/index.js'

export interface GameRuntimeOptions {
  seed?: string
}

export class GameRuntime {
  readonly app: Application
  readonly assets: AssetRegistry
  readonly director = new SceneDirector()

  private host: HTMLElement | null = null
  private observer: ResizeObserver | null = null
  private visualRng: Rng
  private unsubscribeMotion: () => void
  private unsubscribeStore: () => void
  private destroyed = false
  private readonly post: PostFX

  private readonly sceneContext: SceneContext

  private constructor(app: Application, seed: string) {
    this.app = app
    this.assets = new AssetRegistry(app.renderer)
    this.visualRng = scopedRng(seed, 'visual')
    this.post = new PostFX(app.renderer)

    this.sceneContext = {
      app,
      assets: this.assets,
      random: () => this.visualRng.next(),
      reducedMotion: respectsReducedMotion(),
      width: 1,
      height: 1,
    }

    this.app.stage.addChild(this.director.container)
    // The grain sits over every scene; the vignette over the grain.
    this.director.container.filters = [this.post.grain]
    this.app.stage.addChild(this.post.overlay)

    registerScenes(this.director, this.sceneContext)
    this.director.reducedMotion = respectsReducedMotion()
    this.unsubscribeStore = connectStoreBridge(this)

    this.unsubscribeMotion = subscribeToReducedMotion(() => {
      // Scenes read the preference every frame through the context, so a
      // change needs no notification beyond the next tick.
      this.sceneContext.reducedMotion = respectsReducedMotion()
      this.director.reducedMotion = respectsReducedMotion()
    })

    this.app.ticker.add(this.tick, this, UPDATE_PRIORITY.HIGH)
  }

  /** Create the runtime. There is only ever one. */
  static async create(options: GameRuntimeOptions = {}): Promise<GameRuntime> {
    const app = new Application()
    const resolution = Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, 2)

    await app.init({
      width: 1,
      height: 1,
      antialias: true,
      autoDensity: false,
      resolution,
      backgroundAlpha: 0,
      preference: 'webgl',
      powerPreference: 'high-performance',
    })

    return new GameRuntime(app, options.seed ?? 'teresina-1948')
  }

  /** The context handed to every scene. */
  get context(): SceneContext {
    return this.sceneContext
  }

  /** Re-seed the visual random source when the campaign changes. */
  setSeed(seed: string): void {
    this.visualRng = scopedRng(seed, 'visual')
  }

  /**
   * Put the canvas into a host element and start rendering.
   * Returns a function that takes it out again.
   */
  attach(host: HTMLElement): () => void {
    if (this.destroyed) return () => {}

    this.host = host
    host.appendChild(this.app.canvas)
    this.app.canvas.classList.add('game-stage__canvas')
    // The canvas is a drawing, not a control: the stage's caption names it.
    this.app.canvas.setAttribute('aria-hidden', 'true')

    this.observe(host)
    this.resizeTo(host.clientWidth || 1, host.clientHeight || 1)
    this.app.ticker.start()

    return () => {
      if (this.host !== host) return
      this.host = null
      this.observer?.disconnect()
      this.observer = null
      this.app.ticker.stop()
    }
  }

  /** The stage the canvas is currently in, if any. */
  get currentHost(): HTMLElement | null {
    return this.host
  }

  /** Show a scene. */
  async showScene(id: SceneId | null, view: unknown): Promise<void> {
    await this.director.show(id, view)
  }

  /** Update the view model of the scene on stage. */
  updateView(view: unknown): void {
    const scene = this.director.activeScene
    if (scene) scene.setView(view)
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.unsubscribeMotion()
    this.unsubscribeStore()
    this.observer?.disconnect()
    this.observer = null
    this.director.destroy()
    this.assets.destroy()
    this.app.destroy(true, { children: true, texture: true })
  }

  private observe(host: HTMLElement): void {
    this.observer?.disconnect()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', this.handleWindowResize)
      return
    }
    this.observer = new ResizeObserver(() => {
      this.resizeTo(host.clientWidth || 1, host.clientHeight || 1)
    })
    this.observer.observe(host)
  }

  private handleWindowResize = (): void => {
    if (!this.host) return
    this.resizeTo(this.host.clientWidth || 1, this.host.clientHeight || 1)
  }

  private resizeTo(width: number, height: number): void {
    if (width <= 0 || height <= 0) return
    this.sceneContext.width = width
    this.sceneContext.height = height
    this.app.renderer.resize(width, height)
    this.post.resize(width, height)
    this.director.resize(width, height)
  }

  private tick = (): void => {
    const dtMs = this.app.ticker.deltaMS

    // The director advances the crossfades and the scene's own update; the
    // camera follows so a scene can still move it from inside update().
    this.director.update(dtMs)

    const scene = this.director.activeScene
    if (!scene) return
    scene.camera.update(dtMs / 1000)
    scene.tickBeats(dtMs)
    scene.camera.apply(scene.stack)
  }
}

let runtimePromise: Promise<GameRuntime> | null = null

/**
 * The one runtime. Every call returns the same promise, so a component that
 * mounts twice still gets one renderer.
 */
export function getGameRuntime(options: GameRuntimeOptions = {}): Promise<GameRuntime> {
  if (!runtimePromise) {
    runtimePromise = GameRuntime.create(options).catch((error: unknown) => {
      runtimePromise = null
      throw error
    })
  }
  return runtimePromise
}

/** Tear the runtime down. Used by tests and by a full page teardown. */
export function destroyGameRuntime(): void {
  if (!runtimePromise) return
  void runtimePromise.then((runtime) => runtime.destroy())
  runtimePromise = null
}
