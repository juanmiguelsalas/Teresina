/**
 * Iris transition — radial reveal with feathered edge.
 * Used for Dawn/Dusk scenes. 800ms.
 */

import { Graphics } from 'pixi.js'
import type { Container } from 'pixi.js'
import { BaseTransition, type TransitionInstance, type TransitionConfig } from './TransitionBase.js'

export class IrisTransition extends BaseTransition {
  private readonly maskGraphics: Graphics
  private readonly featherPixels = 40
  private readonly centerX: number
  private readonly centerY: number
  private readonly maxRadius: number

  constructor(config: TransitionConfig, outgoing: Container, incoming: Container) {
    super({ ...config, kind: 'iris', duration: 800, ease: 'cubicOut' }, outgoing, incoming)

    this.centerX = (config.data?.centerX as number) ?? incoming.width * 0.5
    this.centerY = (config.data?.centerY as number) ?? incoming.height * 0.5
    const dx = Math.max(this.centerX, incoming.width - this.centerX)
    const dy = Math.max(this.centerY, incoming.height - this.centerY)
    this.maxRadius = Math.hypot(dx, dy) + this.featherPixels

    this.maskGraphics = new Graphics()
    this.incoming.mask = this.maskGraphics
  }

  protected override apply(progress: number): void {
    const radius = this.maxRadius * progress

    this.maskGraphics.clear()
    this.maskGraphics.circle(this.centerX, this.centerY, radius).fill(0xffffff)

    // Feather: draw a slightly larger circle with lower alpha
    if (progress < 1) {
      const featherRadius = radius + this.featherPixels * (1 - progress)
      this.maskGraphics
        .circle(this.centerX, this.centerY, featherRadius)
        .fill({ color: 0xffffff, alpha: 0.5 * (1 - progress) })
    }

    this.outgoing.alpha = 1 - progress
    this.incoming.alpha = progress
  }

  override destroy(): void {
    this.incoming.mask = null
    this.maskGraphics.destroy()
  }
}

/** Factory function for creating an IrisTransition. */
export function createIrisTransition(
  config: TransitionConfig,
  outgoing: Container,
  incoming: Container,
): TransitionInstance {
  return new IrisTransition(config, outgoing, incoming)
}
