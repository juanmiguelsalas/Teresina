/**
 * Computed — derives a value from one or more signals, lazily recomputed on read
 * when any dependency has changed.
 */
import type { Signal } from './signal';

export class Computed<T> {
  private project: () => T;
  private deps: Signal<unknown>[];
  private cache: T | null = null;
  private dirty = true;
  private subscribers: Set<(v: T) => void> = new Set();

  constructor(project: () => T, deps: Signal<unknown>[]) {
    this.project = project;
    this.deps = deps;
    this.deps.forEach((d) =>
      d.subscribe(() => {
        this.dirty = true;
        this.notify();
      })
    );
  }

  get(): T {
    if (this.dirty) {
      this.cache = this.project();
      this.dirty = false;
    }
    return this.cache!;
  }

  subscribe(fn: (v: T) => void): () => void {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }

  private notify(): void {
    if (!this.dirty) return;
    const next = this.get();
    this.subscribers.forEach((fn) => fn(next));
  }
}
