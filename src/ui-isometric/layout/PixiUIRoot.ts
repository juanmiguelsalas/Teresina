/**
 * PixiUIRoot — the root of the PixiJS isometric UI tree.
 *
 * Creates a PixiJS Application, manages the world/hud layers, runs the
 * ticker loop, and routes pointer clicks to the hit-tested component.
 */
import { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import type { PixiComponent } from '../components/PixiComponent';
import { AnchorLayout, type AnchorSpec } from '../layout/layout';

export interface PixiUIRootOptions {
  canvas: HTMLCanvasElement;
  width?: number;
  height?: number;
}

export class PixiUIRoot {
  private renderer: PixiIsometricRenderer;
  private anchorLayout: AnchorLayout;
  private screen: PixiComponent | null = null;
  private running = false;
  private onClick?: (x: number, y: number, component: PixiComponent | null) => void;
  private initialized = false;

  private canvas: HTMLCanvasElement;
  private width: number;
  private height: number;
  private _tickerCallback: ((ticker: { deltaMS: number }) => void) | null = null;
  private _clickHandler: ((e: MouseEvent) => void) | null = null;

  constructor(options: PixiUIRootOptions) {
    this.renderer = new PixiIsometricRenderer();
    this.anchorLayout = new AnchorLayout();
    this.canvas = options.canvas;
    this.width = options.width ?? 800;
    this.height = options.height ?? 600;
  }

  /** Async init — must be called before start(). */
  async init(): Promise<void> {
    if (this.initialized) return;
    await this.renderer.init({
      canvas: this.canvas,
      width: this.width,
      height: this.height,
    });
    this.initialized = true;
  }

  getRenderer(): PixiIsometricRenderer {
    return this.renderer;
  }

  getScreen(): PixiComponent | null {
    return this.screen;
  }

  getAnchorLayout(): AnchorLayout {
    return this.anchorLayout;
  }

  registerAnchor(id: string, spec: AnchorSpec, w: number, h: number): void {
    this.anchorLayout.register(id, spec, w, h);
  }

  setScreen(screen: PixiComponent): void {
    if (this.screen) {
      this.screen.unmount();
      const sc = this.screen.getContainer();
      if (sc.parent) sc.parent.removeChild(sc);
    }
    this.screen = screen;
    this.renderer.world.addChild(screen.getContainer());
    screen.mount(this.renderer);
  }

  start(): void {
    if (this.running) return;
    this.running = true;

    this._clickHandler = (e: MouseEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      this.handleClick(sx, sy);
    };
    this.canvas.addEventListener('mousedown', this._clickHandler);

    this._tickerCallback = (ticker: { deltaMS: number }) => {
      if (!this.running) return;
      const dt = ticker.deltaMS / 1000;
      this.update(dt);
      this.render(dt);
    };
    this.renderer.app!.ticker.add(this._tickerCallback);
  }

  stop(): void {
    this.running = false;
    if (this._tickerCallback && this.renderer.app) {
      this.renderer.app.ticker.remove(this._tickerCallback);
      this._tickerCallback = null;
    }
    if (this._clickHandler) {
      this.canvas.removeEventListener('mousedown', this._clickHandler);
      this._clickHandler = null;
    }
  }

  private handleClick(sx: number, sy: number): void {
    const worldX = sx - this.renderer.world.position.x;
    const worldY = sy - this.renderer.world.position.y;

    let hit: PixiComponent | null = null;
    if (this.screen) {
      hit = this.findHit(this.screen, worldX, worldY);
    }
    this.onClick?.(sx, sy, hit);
  }

  private findHit(comp: PixiComponent, sx: number, sy: number): PixiComponent | null {
    const children = [...comp.getChildren()].reverse();
    for (const child of children) {
      if (child.getState().visible && child.hitTest(sx, sy)) {
        const deeper = this.findHit(child, sx, sy);
        return deeper ?? child;
      }
    }
    if (comp.getState().visible && comp.hitTest(sx, sy)) {
      return comp;
    }
    return null;
  }

  private update(deltaTime: number): void {
    this.screen?.update(this.renderer, deltaTime);
  }

  private render(deltaTime: number): void {
    this.screen?.renderTree(this.renderer, deltaTime);
  }

  resize(): void {
    this.renderer.app?.resize();
    this.renderer.setCamera(
      this.renderer.size.width / 2,
      this.renderer.size.height / 2
    );
  }

  setOnClick(handler: (x: number, y: number, component: PixiComponent | null) => void): void {
    this.onClick = handler;
  }

  destroy(): void {
    this.stop();
    if (this.screen) {
      this.screen.unmount();
      this.screen = null;
    }
    this.renderer.destroy();
  }
}
