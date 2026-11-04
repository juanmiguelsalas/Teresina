/**
 * The beat sequencer — the cinematic layer that turns a turn-based simulation
 * into something that plays.
 *
 * The rules core is discrete: a haul is a state change, a storm is an event.
 * This engine gives those transitions a body — a net swings out, water drains,
 * crates arc into the hold — without ever letting the simulation wait on the
 * animation. The core advances; the beat catches up and plays the delta.
 *
 * Two rules hold everywhere:
 *   1. The simulation never blocks on a beat.
 *   2. A beat never mutates game state. It only reads a view model and moves
 *      display objects.
 *
 * Pure by design: no Pixi import, so beat scripts are unit-testable in Node.
 */

import { ease, easeWithParams, type EaseName } from './Easing.js'

export type BeatStep<T> =
  /** Drive a value from 0 to 1 across `duration` ms, eased. */
  | {
      kind: 'animate'
      duration: number
      ease?: EaseName
      easeParam?: number
      easeType?: 'backOut' | 'elasticOut'
      apply: (t: number, ctx: T) => void
    }
  /** Wait `duration` ms doing nothing. */
  | { kind: 'hold'; duration: number }
  /** Wait until `until` is true. `timeout` (ms) releases the gate regardless. */
  | { kind: 'gate'; until: (ctx: T) => boolean; timeout?: number }
  /** Run once, immediately. */
  | { kind: 'call'; apply: (ctx: T) => void }

export interface Beat<T> {
  id: string
  steps: BeatStep<T>[]
  /** Named so a scene can cancel one family of beats without touching others. */
  group?: string
  onComplete?: (ctx: T) => void
}

interface QueuedBeat<T> {
  beat: Beat<T>
  ctx: T
  resolve: () => void
}

const MAX_STEPS_PER_FRAME = 128

export class Sequencer<T> {
  private queue: QueuedBeat<T>[] = []
  private current: QueuedBeat<T> | null = null
  private stepIndex = 0
  private elapsed = 0
  private gateElapsed = 0

  /** Multiplier on the clock. 0.4 is a storm's slow-motion. */
  timeScale = 1

  /** Set while a beat is playing. */
  get busy(): boolean {
    return this.current !== null
  }

  /** The id of the beat currently playing, if any. */
  get currentBeatId(): string | null {
    return this.current?.beat.id ?? null
  }

  /** The group of the beat currently playing, if any. */
  get currentBeatGroup(): string | null {
    return this.current?.beat.group ?? null
  }

  /** Number of beats waiting behind the current one. */
  get pending(): number {
    return this.queue.length
  }

  /**
   * Queue a beat. The returned promise resolves when the beat has finished
   * (or been skipped).
   */
  play(beat: Beat<T>, ctx: T): Promise<void> {
    return new Promise<void>((resolve) => {
      this.queue.push({ beat, ctx, resolve })
    })
  }

  /** Queue a beat and drop everything already waiting. */
  playExclusive(beat: Beat<T>, ctx: T): Promise<void> {
    this.clear()
    return this.play(beat, ctx)
  }

  /**
   * Finish the current beat immediately: every remaining animated step lands on
   * its final value, every pending call runs, and the queue continues.
   */
  skip(): void {
    const entry = this.current
    if (!entry) return

    for (let i = this.stepIndex; i < entry.beat.steps.length; i++) {
      const step = entry.beat.steps[i]
      if (!step) continue
      if (step.kind === 'animate') step.apply(1, entry.ctx)
      else if (step.kind === 'call') step.apply(entry.ctx)
    }

    this.stepIndex = entry.beat.steps.length
    this.finishCurrent()
  }

  /** Drop the current beat and every queued one. Promises resolve, never reject. */
  clear(): void {
    const current = this.current
    this.current = null
    this.stepIndex = 0
    this.elapsed = 0
    this.gateElapsed = 0
    if (current) {
      current.resolve()
      current.beat.onComplete?.(current.ctx)
    }
    const queued = this.queue
    this.queue = []
    for (const entry of queued) {
      entry.resolve()
      entry.beat.onComplete?.(entry.ctx)
    }
  }

  /** Cancel every queued beat in `group`, leaving the running one alone. */
  cancelGroup(group: string): void {
    const kept: QueuedBeat<T>[] = []
    for (const entry of this.queue) {
      if (entry.beat.group === group) {
        entry.resolve()
        entry.beat.onComplete?.(entry.ctx)
      } else {
        kept.push(entry)
      }
    }
    this.queue = kept
  }

  /** Advance the clock. Called once per frame from the ticker. */
  update(dtMs: number): void {
    if (!this.current) {
      this.startNext()
      if (!this.current) return
    }

    let budget = dtMs * this.timeScale
    let guard = 0

    while (this.current && guard++ < MAX_STEPS_PER_FRAME) {
      const entry = this.current
      const step = entry.beat.steps[this.stepIndex]

      if (!step) {
        this.finishCurrent()
        continue
      }

      if (step.kind === 'call') {
        step.apply(entry.ctx)
        this.stepIndex += 1
        this.elapsed = 0
        this.gateElapsed = 0
        continue
      }

      if (step.kind === 'gate') {
        if (step.until(entry.ctx)) {
          this.stepIndex += 1
          this.gateElapsed = 0
          continue
        }
        this.gateElapsed += budget
        if (step.timeout !== undefined && this.gateElapsed >= step.timeout) {
          this.stepIndex += 1
          this.gateElapsed = 0
        }
        budget = 0
        continue
      }

      const duration = Math.max(0, step.duration)
      const remaining = duration - this.elapsed

      if (budget >= remaining) {
        this.elapsed = duration
        budget -= remaining
        if (step.kind === 'animate') {
          const eased =
            step.easeType && step.easeParam !== undefined
              ? easeWithParams(step.easeType, step.easeParam, 1)
              : ease(step.ease, 1)
          step.apply(eased, entry.ctx)
        }
        this.stepIndex += 1
        this.elapsed = 0
        this.gateElapsed = 0
        continue
      }

      this.elapsed += budget
      budget = 0
      if (step.kind === 'animate') {
        const raw = duration === 0 ? 1 : this.elapsed / duration
        const eased =
          step.easeType && step.easeParam !== undefined
            ? easeWithParams(step.easeType, step.easeParam, raw)
            : ease(step.ease, raw)
        step.apply(eased, entry.ctx)
      }
    }
  }

  private startNext(): void {
    const next = this.queue.shift()
    if (!next) return
    this.current = next
    this.stepIndex = 0
    this.elapsed = 0
    this.gateElapsed = 0
  }

  private finishCurrent(): void {
    const entry = this.current
    this.current = null
    this.stepIndex = 0
    this.elapsed = 0
    this.gateElapsed = 0
    if (!entry) return
    entry.beat.onComplete?.(entry.ctx)
    entry.resolve()
  }
}
