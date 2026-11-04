/**
 * PostFX - Legacy wrapper for PostFXStack.
 *
 * The full filter chain is now in PostFXStack. This class remains
 * for backward compatibility with existing code.
 */

import { NoiseFilter, type Renderer } from 'pixi.js'
import { createPostFXStack, type PostFXStack } from './PostFXStack.js'
import type { EraId } from '../../core/types.js'

export class PostFX {
  private readonly _stack: PostFXStack

  /** The grain filter. Hang it on the scene root, above every scene. */
  readonly grain: NoiseFilter
  /** The vignette overlay. Hang it on the stage, above the scenes. */
  readonly overlay: { visible: boolean }

  constructor(renderer: Renderer) {
    this._stack = createPostFXStack({ renderer, width: 1920, height: 1080 })

    // Legacy compatibility
    this.grain = new NoiseFilter({ noise: 0.045, seed: 7 })
    this.overlay = { visible: true }
  }

  resize(width: number, height: number): void {
    this._stack.resize(width, height)
  }

  /** Get the underlying PostFXStack for advanced control. */
  get stack(): PostFXStack {
    return this._stack
  }

  update(dt: number): void {
    this._stack.update(dt)
  }

  setEra(era: string): void {
    this._stack.setEra(era as EraId)
  }

  destroy(): void {
    this._stack.destroy()
    this.grain.destroy()
  }
}
