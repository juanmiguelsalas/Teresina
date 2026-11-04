/**
 * Base transition class.
 *
 * Separated to avoid circular dependencies between Transition.ts and
 * the individual transition implementations.
 */

import type { Container } from 'pixi.js'
import { respectsReducedMotion } from './motion.js'
import { ease, type EaseName } from './Easing.js'

/** Configuration for a transition. */
export interface TransitionConfig {
  kind: string
  /** Duration in milliseconds. */
  duration: number
  /** Optional ease override. */
  ease?: EaseName
  /** Direction for directional transitions (radians). */
  direction?: number
  /** Whether the transition is for an outgoing scene (true) or incoming (false). */
  outgoing?: boolean
  /** Extra data for specific transitions (e.g., center point for iris). */
  data?: Record<string, unknown>
}

/** A transition in progress. */
export interface TransitionInstance {
  /** The kind of transition. */
  kind: string
  /** How far through the transition we are, 0 to 1. */
  progress: number
  /** The outgoing scene's container. */
  outgoing: Container
  /** The incoming scene's container. */
  incoming: Container
  /** Optional direction in radians. */
  direction?: number
  /** Optional extra data for specific transitions. */
  data?: Record<string, unknown>
  /** Called each frame with dtMs. Returns true when complete. */
  update(dtMs: number): boolean
  /** Clean up any resources. */
  destroy(): void
}

/** Base class for transitions. */
export abstract class BaseTransition implements TransitionInstance {
  kind: string
  progress = 0
  outgoing: Container
  incoming: Container
  direction?: number
  data?: Record<string, unknown>

  protected readonly duration: number
  protected readonly easeName: EaseName
  protected elapsed = 0
  protected reducedMotion = false

  constructor(config: TransitionConfig, outgoing: Container, incoming: Container) {
    this.kind = config.kind
    this.duration = config.duration
    this.easeName = config.ease ?? 'cubicInOut'
    this.outgoing = outgoing
    this.incoming = incoming
    this.direction = config.direction
    this.data = config.data
    this.reducedMotion = respectsReducedMotion()
  }

  update(dtMs: number): boolean {
    if (this.reducedMotion) {
      this.progress = 1
      return true
    }

    this.elapsed += dtMs
    const raw = this.duration === 0 ? 1 : Math.min(1, this.elapsed / this.duration)
    this.progress = ease(this.easeName, raw)

    this.apply(this.progress)

    return this.progress >= 1
  }

  /** Apply the transition at the given progress (0 to 1). */
  protected abstract apply(progress: number): void

  destroy(): void {
    // Override in subclasses
  }
}
