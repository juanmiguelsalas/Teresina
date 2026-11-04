/**
 * Crossfade with parallax drift — outgoing drifts -20px, incoming +20px.
 * Used for Scene changes. 500ms.
 */

import type { Container } from 'pixi.js'
import { BaseTransition, type TransitionInstance, type TransitionConfig } from './TransitionBase.js'
import { ease } from './Easing.js'

export class ParallaxCrossfadeTransition extends BaseTransition {
  private readonly driftPixels = 20
  private readonly outgoingStartX: number
  private readonly outgoingStartY: number
  private readonly incomingStartX: number
  private readonly incomingStartY: number

  constructor(config: TransitionConfig, outgoing: Container, incoming: Container) {
    super(
      { ...config, kind: 'parallaxCrossfade', duration: 500, ease: 'cubicOut' },
      outgoing,
      incoming,
    )

    this.outgoingStartX = outgoing.x
    this.outgoingStartY = outgoing.y
    this.incomingStartX = incoming.x
    this.incomingStartY = incoming.y

    // Start incoming offset in the opposite direction
    incoming.x = this.incomingStartX + this.driftPixels
    incoming.y = this.incomingStartY + this.driftPixels
  }

  protected override apply(progress: number): void {
    const eased = ease('cubicOut', progress)

    // Outgoing drifts back
    this.outgoing.x = this.outgoingStartX - this.driftPixels * eased
    this.outgoing.y = this.outgoingStartY - this.driftPixels * eased

    // Incoming drifts forward to position
    this.incoming.x = this.incomingStartX + this.driftPixels * (1 - eased)
    this.incoming.y = this.incomingStartY + this.driftPixels * (1 - eased)

    this.outgoing.alpha = 1 - progress
    this.incoming.alpha = progress
  }

  override destroy(): void {
    this.outgoing.x = this.outgoingStartX
    this.outgoing.y = this.outgoingStartY
    this.incoming.x = this.incomingStartX
    this.incoming.y = this.incomingStartY
  }
}

/** Factory function for creating a ParallaxCrossfadeTransition. */
export function createParallaxCrossfadeTransition(
  config: TransitionConfig,
  outgoing: Container,
  incoming: Container,
): TransitionInstance {
  return new ParallaxCrossfadeTransition(config, outgoing, incoming)
}
