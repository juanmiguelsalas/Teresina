/**
 * Effect — runs a side effect whenever any signal it reads changes.
 */
import type { Signal } from './signal';

let activeEffect: Effect | null = null;

export class Effect {
  private fn: () => void;
  private deps: Set<Signal<unknown>> = new Set();
  private running = false;

  constructor(fn: () => void) {
    this.fn = fn;
    this.run();
  }

  private run(): void {
    if (this.running) return;
    this.running = true;
    const _prev = activeEffect;
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    activeEffect = this;
    this.deps.clear();
    try {
      this.fn();
    } finally {
      activeEffect = _prev;
      this.running = false;
    }
  }

  track(dep: Signal<unknown>): void {
    if (activeEffect && activeEffect !== this) {
      activeEffect.deps.add(dep);
      (dep as Signal<unknown>).subscribe(() => activeEffect!.run());
    }
  }

  dispose(): void {
    this.deps.clear();
  }
}

export function trackSignal<T>(signal: Signal<T>): T {
  const val = signal.get();
  if (activeEffect) {
    activeEffect.track(signal as Signal<unknown>);
  }
  return val;
}
