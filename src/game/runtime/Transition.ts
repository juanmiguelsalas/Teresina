/**
 * Scene transitions.
 *
 * A transition is a self-contained animation that runs between two scenes.
 * The outgoing scene renders underneath, the incoming scene renders on top,
 * and the transition controls both alphas plus any extra effects.
 *
 * All transitions respect `respectsReducedMotion()` — when true they become
 * an instant cut with an ARIA live region announcement.
 */

import type { Container } from 'pixi.js'
import { BaseTransition, type TransitionConfig, type TransitionInstance } from './TransitionBase.js'
import { IrisTransition } from './IrisTransition.js'
import { WipeTransition } from './WipeTransition.js'
import { ZoomTransition } from './ZoomTransition.js'
import { ParallaxCrossfadeTransition } from './ParallaxCrossfade.js'

/** The kinds of transition the director can play. */
export type TransitionKind = 'iris' | 'wipe' | 'zoom' | 'parallaxCrossfade' | 'instant'

/**
 * Instant cut transition — for reduced motion.
 * Announces via ARIA live region.
 */
export class InstantTransition extends BaseTransition {
  private announced = false

  constructor(config: TransitionConfig, outgoing: Container, incoming: Container) {
    super({ ...config, kind: 'instant', duration: 0 }, outgoing, incoming)
  }

  protected override apply(_progress: number): void {
    if (!this.announced) {
      this.announce()
      this.announced = true
    }

    this.outgoing.alpha = 0
    this.outgoing.visible = false
    this.incoming.alpha = 1
    this.incoming.visible = true
  }

  private announce(): void {
    if (typeof document === 'undefined') return

    const liveRegion = document.getElementById('scene-announcer') as HTMLElement | null
    if (liveRegion) {
      liveRegion.textContent = 'Scene changed'
    }
  }

  override destroy(): void {
    // Nothing to clean up
  }
}

/** Create a transition instance from a config. */
export function createTransition(
  config: TransitionConfig,
  outgoing: Container,
  incoming: Container,
): TransitionInstance {
  switch (config.kind) {
    case 'iris':
      return new IrisTransition(config, outgoing, incoming)
    case 'wipe':
      return new WipeTransition(config, outgoing, incoming)
    case 'zoom':
      return new ZoomTransition(config, outgoing, incoming)
    case 'parallaxCrossfade':
      return new ParallaxCrossfadeTransition(config, outgoing, incoming)
    case 'instant':
    default:
      return new InstantTransition(config, outgoing, incoming)
  }
}

/** Get the default transition config for a scene change type. */
export function getDefaultTransition(
  kind: 'dawn' | 'dusk' | 'travel' | 'storm' | 'scene',
): TransitionConfig {
  switch (kind) {
    case 'dawn':
    case 'dusk':
      return { kind: 'iris', duration: 800, ease: 'cubicOut' }
    case 'travel':
      return { kind: 'wipe', duration: 600, ease: 'cubicInOut' }
    case 'storm':
      return { kind: 'zoom', duration: 500, ease: 'cubicInOut' }
    case 'scene':
    default:
      return { kind: 'parallaxCrossfade', duration: 500, ease: 'cubicOut' }
  }
}

// Re-export base types and classes
export { BaseTransition, type TransitionConfig, type TransitionInstance } from './TransitionBase.js'

// Re-export individual transition classes and factories
export { IrisTransition, createIrisTransition } from './IrisTransition.js'
export { WipeTransition, createWipeTransition } from './WipeTransition.js'
export { ZoomTransition, createZoomTransition } from './ZoomTransition.js'
export {
  ParallaxCrossfadeTransition,
  createParallaxCrossfadeTransition,
} from './ParallaxCrossfade.js'
