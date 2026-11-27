/**
 * PixiComponent — base class for all PixiJS-based UI components.
 *
 * Each component owns a PixiJS `Container` and manages its own display
 * objects (Graphics, Sprites, Text). The component tree mirrors the
 * PixiJS display list; children are added to the parent's Container.
 *
 * Lifecycle:
 *   onMount(renderer)   — called once when added to a renderer
 *   onUpdate(renderer, dt) — called each frame
 *   onUnmount()         — called when removed
 *
 * The render() method is responsible for creating/updating PixiJS display
 * objects inside `this.container` each frame.
 */
import { Container } from 'pixi.js';
import type { Signal } from '../core/signal';
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import type { Graphics as PixiGraphics, Text as PixiText } from 'pixi.js';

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

export abstract class PixiComponent<P extends ComponentProps = ComponentProps> {
  protected readonly props: P;
  protected state: ComponentState;
  protected readonly container: Container;
  protected children: PixiComponent[] = [];
  protected parent: PixiComponent | null = null;
  protected renderer: PixiIsometricRenderer | null = null;
  protected mounted = false;
  protected destroyFns: (() => void)[] = [];
  protected displayObjects: (PixiGraphics | PixiText)[] = [];
  protected hudObjects: (PixiGraphics | PixiText)[] = []; // display objects owned by this component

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
    this.container = new Container();
    this.container.name = this.state.id;
    this.updateTransform();
  }

  getProps(): P {
    return this.props;
  }

  getState(): ComponentState {
    return this.state;
  }

  getContainer(): Container {
    return this.container;
  }

  getChildren(): PixiComponent[] {
    return this.children;
  }

  /** Lifecycle: called once when added to a renderer. */
  onMount?(renderer: PixiIsometricRenderer): void;

  /** Lifecycle: called each frame before render. */
  onUpdate?(renderer: PixiIsometricRenderer, deltaTime: number): void;

  /** Lifecycle: called when removed from the renderer. */
  onUnmount?(): void;

  /** Render this component into the renderer. Creates/updates PixiJS display objects. */
  abstract render(renderer: PixiIsometricRenderer, deltaTime: number): void;

  /** Hit test in screen-space coordinates. */
  hitTest(_sx: number, _sy: number): boolean {
    return false;
  }

  /** Set the renderer reference and propagate to children. */
  setRenderer(renderer: PixiIsometricRenderer): void {
    this.renderer = renderer;
    this.children.forEach((c) => c.setRenderer(renderer));
  }

  /** Add a child component. Its Container is added to this.container. */
  addChild(child: PixiComponent): void {
    child.parent = this;
    child.setRenderer(this.renderer!);
    this.container.addChild(child.container);
    this.children.push(child);
    if (this.mounted && child.onMount && this.renderer) {
      child.onMount(this.renderer);
      child.mounted = true;
    }
    this.state.dirty = true;
  }

  /** Remove a child component. */
  removeChild(child: PixiComponent): void {
    const idx = this.children.indexOf(child);
    if (idx >= 0) {
      this.children.splice(idx, 1);
      child.parent = null;
      this.container.removeChild(child.container);
      if (child.onUnmount) child.onUnmount();
      child.mounted = false;
      this.state.dirty = true;
    }
  }

  /** Mount this component (called by the root). */
  mount(renderer: PixiIsometricRenderer): void {
    this.mounted = true;
    this.renderer = renderer;
    if (this.onMount) this.onMount(renderer);
    this.children.forEach((c) => {
      if (c.onMount) c.onMount(renderer);
      c.mounted = true;
    });
  }

  /** Unmount this component and destroy its Graphics. */
  unmount(): void {
    this.mounted = false;
    if (this.onUnmount) this.onUnmount();
    this.children.forEach((c) => c.unmount());
    this.displayObjects.forEach((d) => {
      if (d.parent) d.parent.removeChild(d);
      d.destroy();
    });
    this.displayObjects = [];
    this.hudObjects.forEach((d) => {
      if (d.parent) d.parent.removeChild(d);
      d.destroy();
    });
    this.hudObjects = [];
    this.destroyFns.forEach((fn) => fn());
    this.destroyFns = [];
  }

  /** Update each frame. */
  update(renderer: PixiIsometricRenderer, deltaTime: number): void {
    if (this.onUpdate) this.onUpdate(renderer, deltaTime);
    this.children.forEach((c) => c.update(renderer, deltaTime));
  }

  /** Render this component and all children into the renderer. Skips render when not dirty. */
  renderTree(renderer: PixiIsometricRenderer, deltaTime: number): void {
    if (!this.state.visible) return;
    if (this.state.dirty) {
      this.render(renderer, deltaTime);
      this.state.dirty = false;
    }
    const sorted = [...this.children].sort((a, b) => a.state.z - b.state.z);
    sorted.forEach((c) => c.renderTree(renderer, deltaTime));
  }

  /** Clear this component's owned display objects from the display list. */
  clearGraphics(): void {
    this.displayObjects.forEach((d) => {
      if (d.parent) d.parent.removeChild(d);
      d.destroy();
    });
    this.displayObjects = [];
    this.hudObjects.forEach((d) => {
      if (d.parent) d.parent.removeChild(d);
      d.destroy();
    });
    this.hudObjects = [];
  }

  /** Track a display object owned by this component so it gets cleaned up. */
  track<T extends PixiGraphics | PixiText>(displayObject: T): T {
    this.displayObjects.push(displayObject);
    return displayObject;
  }

  /** Track a HUD-layer display object so it gets cleaned up when the component unmounts or re-renders. */
  trackHUD<T extends PixiGraphics | PixiText>(displayObject: T): T {
    this.hudObjects.push(displayObject);
    return displayObject;
  }

  invalidate(): void {
    this.state.dirty = true;
    let p: PixiComponent | null = this.parent;
    while (p) {
      p.state.dirty = true;
      p = p.parent;
    }
  }

  /** Subscribe to a signal and auto-cleanup on unmount. */
  bind<T>(signal: Signal<T>, handler: (v: T) => void): void {
    const unsub = signal.subscribe(handler);
    this.destroyFns.push(unsub);
  }

  getId(): string {
    return this.state.id;
  }

  getPosition(): { x: number; y: number; z: number } {
    return { x: this.state.x, y: this.state.y, z: this.state.z };
  }

  setPosition(x: number, y: number, z?: number): void {
    this.state.x = x;
    this.state.y = y;
    if (z !== undefined) this.state.z = z;
    this.updateTransform();
  }

  setVisible(visible: boolean): void {
    this.state.visible = visible;
    this.container.visible = visible;
  }

  setAlpha(alpha: number): void {
    this.state.alpha = alpha;
    this.container.alpha = alpha;
  }

  private updateTransform(): void {
    this.container.position.set(this.state.x, this.state.y);
    this.container.zIndex = this.state.z;
    this.container.sortableChildren = true;
  }
}
