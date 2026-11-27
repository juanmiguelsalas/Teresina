/**
 * Signal — reactive primitive. Holds a value and notifies subscribers on change.
 */
export class Signal<T> {
  private value: T;
  private subscribers: Set<(v: T) => void> = new Set();

  constructor(initial: T) {
    this.value = initial;
  }

  get(): T {
    return this.value;
  }

  set(next: T): void {
    if (next === this.value) return;
    this.value = next;
    this.subscribers.forEach((fn) => fn(next));
  }

  subscribe(fn: (v: T) => void): () => void {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }
}
