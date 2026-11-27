/**
 * UIComponent — base class for all UI components in the isometric system.
 */
import type { Signal } from '../core/signal';
import type { IsometricRenderer } from '../rendering/IsometricRenderer';

export interface ComponentProps {
  id?: string;
  x?: number;
  y?: number;
  z?: number;
  visible?: boolean;
  alpha?: number;
}

export interface ComponentState {
  id: string;
  x: number;
  y: number;
  z: number;
  visible: boolean;
  alpha: number;
  dirty: boolean;
}

export abstract class UIComponent<P extends ComponentProps = ComponentProps> {
  protected readonly props: P;
  protected state: ComponentState;
  protected children: UIComponent[] = [];
  protected parent: UIComponent | null = null;
  protected renderer: IsometricRenderer | null = null;
  protected mounted = false;
  protected destroyFns: (() => void)[] = [];

  constructor(props: P) {
    this.props = {
      id: props.id ?? `comp-${Math.random().toString(36).slice(2)}`,
      x: props.x ?? 0,
      y: props.y ?? 0,
      z: props.z ?? 0,
      visible: props.visible ?? true,
      alpha: props.alpha ?? 1,
      ...props,
    };
    this.state = {
      id: this.props.id!,
      x: this.props.x!,
      y: this.props.y!,
      z: this.props.z!,
      visible: this.props.visible!,
      alpha: this.props.alpha!,
      dirty: true,
    };
  }

  getProps(): P {
    return this.props;
  }

  onMount?(): void;
  onUpdate?(deltaTime: number): void;
  onUnmount?(): void;

  abstract render(renderer: IsometricRenderer, deltaTime: number): void;

  hitTest(_sx: number, _sy: number): boolean {
    return false;
  }

  setRenderer(renderer: IsometricRenderer): void {
    this.renderer = renderer;
    this.children.forEach((c) => c.setRenderer(renderer));
  }

  addChild(child: UIComponent): void {
    child.parent = this;
    child.setRenderer(this.renderer!);
    this.children.push(child);
    if (this.mounted && child.onMount) {
      child.onMount();
      child.mounted = true;
    }
    this.state.dirty = true;
  }

  removeChild(child: UIComponent): void {
    const idx = this.children.indexOf(child);
    if (idx >= 0) {
      this.children.splice(idx, 1);
      child.parent = null;
      if (child.onUnmount) child.onUnmount();
      child.mounted = false;
      this.state.dirty = true;
    }
  }

  mount(): void {
    this.mounted = true;
    if (this.onMount) this.onMount();
    this.children.forEach((c) => {
      if (c.onMount) c.onMount();
      c.mounted = true;
    });
  }

  unmount(): void {
    this.mounted = false;
    if (this.onUnmount) this.onUnmount();
    this.children.forEach((c) => c.unmount());
    this.destroyFns.forEach((fn) => fn());
    this.destroyFns = [];
  }

  update(deltaTime: number): void {
    if (this.onUpdate) this.onUpdate(deltaTime);
    this.children.forEach((c) => c.update(deltaTime));
  }

  renderTree(renderer: IsometricRenderer, deltaTime: number): void {
    if (!this.state.visible) return;
    this.render(renderer, deltaTime);
    const sorted = [...this.children].sort((a, b) => a.state.z - b.state.z);
    sorted.forEach((c) => c.renderTree(renderer, deltaTime));
  }

  invalidate(): void {
    this.state.dirty = true;
    let p: UIComponent | null = this.parent;
    while (p) {
      p.state.dirty = true;
      p = p.parent;
    }
  }

  bind<T>(signal: Signal<T>, handler: (v: T) => void): void {
    const unsub = signal.subscribe(handler);
    this.destroyFns.push(unsub);
  }

  getId(): string {
    return this.state.id;
  }

  getState(): ComponentState {
    return this.state;
  }

  getChildren(): UIComponent[] {
    return this.children;
  }

  getPosition(): { x: number; y: number; z: number } {
    return { x: this.state.x, y: this.state.y, z: this.state.z };
  }

  setPosition(x: number, y: number, z?: number): void {
    this.state.x = x;
    this.state.y = y;
    if (z !== undefined) this.state.z = z;
    this.invalidate();
  }

  setVisible(visible: boolean): void {
    this.state.visible = visible;
    this.invalidate();
  }

  setAlpha(alpha: number): void {
    this.state.alpha = alpha;
    this.invalidate();
  }
}
