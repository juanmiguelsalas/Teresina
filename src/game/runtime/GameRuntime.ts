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

import { Application, Container, RenderTexture, Sprite, UPDATE_PRIORITY } from 'pixi.js'
import { scopedRng, type Rng } from '../../core/rng.js'
import { AssetRegistry } from '../assets/registry.js'
import { connectStoreBridge } from '../bridge/storeBridge.js'
import { createPostFXStack, type PostFXStack } from '../fx/PostFXStack.js'
import { SceneDirector, type TransitionConfig } from './SceneDirector.js'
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
  private readonly postFX: PostFXStack

  /** Render texture for the scene (for post-processing). */
  private sceneRenderTarget: RenderTexture | null = null

  private readonly sceneContext: SceneContext

  private constructor(app: Application, seed: string) {
    this.app = app
    this.assets = new AssetRegistry(app.renderer)
    this.visualRng = scopedRng(seed, 'visual')
    this.postFX = createPostFXStack({
      renderer: app.renderer,
      width: 1920,
      height: 1080,
    })

    this.sceneContext = {
      app,
      assets: this.assets,
      random: () => this.visualRng.next(),
      reducedMotion: respectsReducedMotion(),
      width: 1,
      height: 1,
    }

    this.app.stage.addChild(this.director.container)

    registerScenes(this.director, this.sceneContext)
    this.director.reducedMotion = respectsReducedMotion()
    this.unsubscribeStore = connectStoreBridge(this)

    this.unsubscribeMotion = subscribeToReducedMotion(() => {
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
  async showScene(id: SceneId | null, view: unknown, transition?: TransitionConfig): Promise<void> {
    await this.director.show(id, view, transition)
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
    this.postFX.destroy()
    this.sceneRenderTarget?.destroy()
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
    this.postFX.resize(width, height)
    this.director.resize(width, height)

    // Recreate scene render target
    this.sceneRenderTarget?.destroy()
    this.sceneRenderTarget = RenderTexture.create({ width, height, resolution: 1 })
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

    // Render scene to texture for post-processing
    if (this.sceneRenderTarget) {
      this.app.renderer.render({
        container: this.director.container,
        target: this.sceneRenderTarget,
        clear: true,
      })

      // Apply post-FX stack (renders to screen)
      const outputTarget = RenderTexture.create({
        width: this.app.renderer.width,
        height: this.app.renderer.height,
        resolution: 1,
      })
      this.postFX.apply(this.sceneRenderTarget, outputTarget, false)

      // Render the final result to screen
      const tempContainer = new Container()
      const sprite = new Sprite(outputTarget)
      tempContainer.addChild(sprite)
      this.app.renderer.render({ container: tempContainer, clear: true })
      tempContainer.destroy({ children: true })
      outputTarget.destroy()
    }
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
