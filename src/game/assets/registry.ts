/**
 * The texture registry.
 *
 * One cache for the whole session, keyed by name. Every texture is procedural:
 * drawn once with Graphics and baked. Nothing is destroyed until the runtime
 * itself is torn down, which is why scenes never have to think about texture
 * ownership — the total set is small (eighteen little effects) and a stale
 * destroyed texture is the exact bug that used to crash the sea scene.
 */

import type { Renderer, Texture } from 'pixi.js'
import { Rng } from '../../core/rng.js'
import { PROCEDURAL_GENERATORS } from './procedural.js'

/** Keys whose texture is sampled beyond its edges and must wrap. */
const REPEAT_KEYS = new Set([
  'fx.wave',
  'fx.rain',
  'fx.snow',
  'fx.fog',
  'fx.displace.water',
  'fx.displace.storm',
])

export class AssetRegistry {
  private readonly renderer: Renderer
  private readonly cache = new Map<string, Texture>()
  private readonly pending = new Map<string, Promise<Texture>>()

  constructor(renderer: Renderer) {
    this.renderer = renderer
  }

  /** The cached texture, if it has been loaded already. */
  get(key: string): Texture | undefined {
    return this.cache.get(key)
  }

  has(key: string): boolean {
    return this.cache.has(key)
  }

  /**
   * Load a texture by key. Concurrent calls for the same key share one
   * promise, so a scene that asks for the same effect twice does not bake it
   * twice.
   */
  async load(key: string): Promise<Texture> {
    const cached = this.cache.get(key)
    if (cached) return cached

    const inFlight = this.pending.get(key)
    if (inFlight) return inFlight

    const promise = this.loadUncached(key)
      .then((texture) => {
        this.cache.set(key, texture)
        this.pending.delete(key)
        return texture
      })
      .catch((error: unknown) => {
        this.pending.delete(key)
        throw error
      })

    this.pending.set(key, promise)
    return promise
  }

  /** Load several textures at once. Failures are reported, not swallowed. */
  async preload(keys: string[]): Promise<void> {
    await Promise.all(keys.map((key) => this.load(key)))
  }

  /** Free every texture. Called when the runtime is destroyed. */
  destroy(): void {
    for (const texture of this.cache.values()) {
      texture.destroy(true)
    }
    this.cache.clear()
    this.pending.clear()
  }

  private async loadUncached(key: string): Promise<Texture> {
    const generator = PROCEDURAL_GENERATORS[key]
    if (generator) {
      const rng = Rng.fromSeed('teresina-assets', key)
      const texture = generator(this.renderer, rng)
      if (REPEAT_KEYS.has(key)) {
        texture.source.addressMode = 'repeat'
      }
      return texture
    }

    throw new Error(`Unknown texture key: ${key}`)
  }
}
