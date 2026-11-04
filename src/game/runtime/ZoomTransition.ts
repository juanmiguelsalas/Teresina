/**
 * Zoom pull transition — scale 1.0 → 1.15 → 1.0 with chromatic aberration.
 * Used for Storm start. 500ms.
 */

import type { Filter } from 'pixi.js'
import type { Container } from 'pixi.js'
import { BaseTransition, type TransitionInstance, type TransitionConfig } from './TransitionBase.js'

let chromaticAberrationFilterFactory: (() => Filter) | null = null

async function getChromaticAberrationFilterFactory(): Promise<() => Filter> {
  if (chromaticAberrationFilterFactory) return chromaticAberrationFilterFactory
  const module = await import('../fx/ChromaticAberrationFilter.js')
  chromaticAberrationFilterFactory = module.createChromaticAberrationFilter
  return chromaticAberrationFilterFactory
}

export class ZoomTransition extends BaseTransition {
  private aberrationFilter: Filter | null = null
  private readonly outgoingStartScale: number
  private readonly incomingStartScale: number
  private filterReady = false

  constructor(config: TransitionConfig, outgoing: Container, incoming: Container) {
    super({ ...config, kind: 'zoom', duration: 500, ease: 'cubicInOut' }, outgoing, incoming)

    this.outgoingStartScale = outgoing.scale.x
    this.incomingStartScale = incoming.scale.x

    // Initialize filter asynchronously
    this.initFilter()
  }

  private async initFilter(): Promise<void> {
    try {
      const factory = await getChromaticAberrationFilterFactory()
      const filter = factory()
      this.aberrationFilter = filter
      this.incoming.filters = filter ? [filter] : []
      this.outgoing.filters = filter ? [filter] : []
      this.filterReady = true
    } catch {
      // Filter creation failed, continue without
      this.filterReady = true
    }
  }

  protected override apply(progress: number): void {
    // Scale: 1.0 → 1.15 → 1.0 (peaks at 0.5)
    const scaleProgress = progress < 0.5 ? progress * 2 : (1 - progress) * 2
    const scale = 1 + 0.15 * Math.sin(scaleProgress * Math.PI)

    this.outgoing.scale.set(this.outgoingStartScale * scale)
    this.incoming.scale.set(this.incomingStartScale * scale)

    // Chromatic aberration: peaks at middle
    if (this.filterReady && this.aberrationFilter) {
      const aberration = Math.sin(progress * Math.PI) * 0.003
      if ('setAberration' in this.aberrationFilter) {
        ;(this.aberrationFilter as { setAberration: (v: number) => void }).setAberration(aberration)
      }
    }

    this.outgoing.alpha = 1 - progress
    this.incoming.alpha = progress
  }

  override destroy(): void {
    if (this.aberrationFilter) {
      this.incoming.filters = []
      this.outgoing.filters = []
      this.aberrationFilter.destroy()
    }
    this.outgoing.scale.set(this.outgoingStartScale)
    this.incoming.scale.set(this.incomingStartScale)
  }
}

/** Factory function for creating a ZoomTransition. */
export function createZoomTransition(
  config: TransitionConfig,
  outgoing: Container,
  incoming: Container,
): TransitionInstance {
  return new ZoomTransition(config, outgoing, incoming)
}
