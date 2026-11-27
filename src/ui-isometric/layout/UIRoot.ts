/**
 * UIRoot — the root of the isometric UI tree. Holds the canvas, renderer,
 * anchor layout, and active screen. Manages the render loop.
 */
import { IsometricRenderer } from '../rendering/IsometricRenderer';
import type { UIComponent } from '../components/UIComponent';
import { AnchorLayout } from '../layout/layout';
import type { AnchorSpec } from '../layout/layout';

export interface UIRootOptions {
  canvas: HTMLCanvasElement;
  width?: number;
  height?: number;
}

export class UIRoot {
  private renderer: IsometricRenderer;
  private anchorLayout: AnchorLayout;
  private screen: UIComponent | null = null;
  private running = false;
  private lastTime = 0;
  private animationFrame: number | null = null;
  private onClick?: (x: number, y: number, component: UIComponent | null) => void;

  constructor(options: UIRootOptions) {
    this.renderer = new IsometricRenderer(options.canvas);
    this.anchorLayout = new AnchorLayout();
    if (options.width) this.renderer['width'] = options.width;
    if (options.height) this.renderer['height'] = options.height;
    this.renderer.resizeToFit();

    // Mouse hit testing
    options.canvas.addEventListener('mousedown', (e) => {
      const rect = options.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      this.handleClick(sx, sy);
    });
  }

  private handleClick(sx: number, sy: number): void {
    let hit: UIComponent | null = null;
    if (this.screen) {
      hit = this.findHit(this.screen, sx, sy);
    }
    this.onClick?.(sx, sy, hit);
  }

  private findHit(comp: UIComponent, sx: number, sy: number): UIComponent | null {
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

  setScreen(screen: UIComponent): void {
    if (this.screen) {
      this.screen.unmount();
    }
    this.screen = screen;
    this.screen.setRenderer(this.renderer);
    this.screen.mount();
  }

  getRenderer(): IsometricRenderer {
    return this.renderer;
  }

  getScreen(): UIComponent | null {
    return this.screen;
  }

  getAnchorLayout(): AnchorLayout {
    return this.anchorLayout;
  }

  registerAnchor(id: string, spec: AnchorSpec, w: number, h: number): void {
    this.anchorLayout.register(id, spec, w, h);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.loop();
  }

  stop(): void {
    this.running = false;
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  private loop = (): void => {
    if (!this.running) return;
    const now = performance.now();
    const deltaTime = now - this.lastTime;
    this.lastTime = now;

    this.update(deltaTime);
    this.render(deltaTime);

    this.animationFrame = requestAnimationFrame(this.loop);
  };

  private update(deltaTime: number): void {
    this.screen?.update(deltaTime);
  }

  private render(deltaTime: number): void {
    this.renderer.clear('#1E1B18');
    this.renderer.beginFrame();

    this.screen?.renderTree(this.renderer, deltaTime);

    this.renderer.endFrame();
  }

  resize(): void {
    this.renderer.resizeToFit();
  }

  setOnClick(handler: (x: number, y: number, component: UIComponent | null) => void): void {
    this.onClick = handler;
  }

  destroy(): void {
    this.stop();
    if (this.screen) {
      this.screen.unmount();
      this.screen = null;
    }
  }
}
