/**
 * PixiIsometricRenderer — wraps a PixiJS v8 Application and provides
 * isometric projection helpers plus two layers: `world` (camera-movable
 * isometric content) and `hud` (screen-space overlays).
 *
 * Usage:
 *   const renderer = new PixiIsometricRenderer(canvas);
 *   await renderer.init();
 *   renderer.drawIsoTile(gx, gy, 0x22394A, 0);   // world space
 *   renderer.drawHUDRect(x, y, w, h, 0x000000); // screen space
 */
import { Application, Container, Graphics, Text } from 'pixi.js'
import {
  gridToScreen,
  tileCorners,
  tileCenter,
  lerp,
  clamp,
  screenShake,
  screenToGrid,
  type ScreenPoint,
  type TileCoord,
} from './isoMath'

export interface PixiRendererOptions {
  canvas?: HTMLCanvasElement
  width?: number
  height?: number
  background?: number
  antialias?: boolean
  resolution?: number
}

export class PixiIsometricRenderer {
  public app: Application | null = null
  public world: Container
  public hud: Container

  private cameraX = 0
  private cameraY = 0
  private shakeIntensity = 0
  private shakeSeed = 0
  private initialized = false
  private booting = false

  constructor(_options: PixiRendererOptions = {}) {
    this.world = new Container()
    this.hud = new Container()
  }

  /** Async boot — required by PixiJS v8. Call once before drawing. */
  async init(options: PixiRendererOptions = {}): Promise<void> {
    if (this.initialized || this.booting) return
    this.booting = true

    const {
      canvas,
      width = 800,
      height = 600,
      background = 0x1e1b18,
      antialias = true,
      resolution = 1,
    } = options

    this.app = new Application()
    try {
      await this.app.init({
        width,
        height,
        background,
        antialias,
        resolution,
        view: canvas,
      })
    } catch (err) {
      // Leave a half-built app for destroy() to clean up safely.
      this.booting = false
      throw err
    }

    this.booting = false
    this.initialized = true

    if (canvas) {
      this.app.renderer.resize(canvas.clientWidth || width, canvas.clientHeight || height)
    }

    this.app.stage.addChild(this.world, this.hud)
    this.world.position.set(width / 2, height / 2)
  }

  get size(): { width: number; height: number } {
    if (!this.app) return { width: 800, height: 600 }
    return { width: this.app.screen.width, height: this.app.screen.height }
  }

  get canvas(): HTMLCanvasElement {
    if (!this.app) throw new Error('Renderer not initialized')
    return this.app.canvas
  }

  setCamera(tx: number, ty: number): void {
    this.cameraX = tx
    this.cameraY = ty
    this.applyTransform()
  }

  setShake(intensity: number, seed: number): void {
    this.shakeIntensity = intensity
    this.shakeSeed = seed
    this.applyTransform()
  }

  // Camera and shake both write world.position, so combine them in one place;
  // otherwise setCamera wipes the shake offset (and vice versa).
  private applyTransform(): void {
    if (!this.world) return
    const { sx, sy } = screenShake(this.shakeIntensity, this.shakeSeed)
    this.world.position.x = this.size.width / 2 - this.cameraX + sx
    this.world.position.y = this.size.height / 2 - this.cameraY + sy
  }

  clear(): void {
    // PixiJS auto-clears each frame; Graphics objects are cleared per draw call
  }

  /** Create a Graphics object in the world layer. */
  addWorldGraphics(graphics: Graphics): void {
    this.world.addChild(graphics)
  }

  /** Create a Graphics object in the HUD layer. */
  addHUDGraphics(graphics: Graphics): void {
    this.hud.addChild(graphics)
  }

  /** Create a Text object in the HUD layer. */
  addHUDText(text: Text): void {
    this.hud.addChild(text)
  }

  /** Remove all children from a layer. */
  clearWorld(): void {
    this.world.removeChildren()
  }

  clearHUD(): void {
    this.hud.removeChildren()
  }

  // -- Isometric drawing helpers --

  /** Draw a filled isometric diamond tile in world space. */
  drawIsoTile(gx: number, gy: number, color: number, z = 0, alpha = 1): Graphics {
    const corners = tileCorners(gx, gy, z)!
    const g = new Graphics()
    g.beginFill(color, alpha)
    g.moveTo(corners[0]!.sx, corners[0]!.sy)
    g.lineTo(corners[1]!.sx, corners[1]!.sy)
    g.lineTo(corners[2]!.sx, corners[2]!.sy)
    g.lineTo(corners[3]!.sx, corners[3]!.sy)
    g.closePath()
    g.endFill()
    this.world.addChild(g)
    return g
  }

  /** Draw a stroked isometric diamond tile outline. */
  strokeIsoTile(gx: number, gy: number, color: number, z = 0, lineWidth = 1): Graphics {
    const corners = tileCorners(gx, gy, z)!
    const g = new Graphics()
    // Pixi v8: define the path first, then stroke it.
    g.moveTo(corners[0]!.sx, corners[0]!.sy)
    g.lineTo(corners[1]!.sx, corners[1]!.sy)
    g.lineTo(corners[2]!.sx, corners[2]!.sy)
    g.lineTo(corners[3]!.sx, corners[3]!.sy)
    g.closePath()
    g.stroke({ width: lineWidth, color, alpha: 1 })
    this.world.addChild(g)
    return g
  }

  /** Draw a filled isometric rectangle (footprint w×d tiles). */
  drawIsoRect(
    gx: number,
    gy: number,
    w: number,
    d: number,
    color: number,
    z = 0,
    alpha = 1,
  ): Graphics {
    const corners = [
      gridToScreen(gx, gy, z)!,
      gridToScreen(gx + w, gy, z)!,
      gridToScreen(gx + w, gy + d, z)!,
      gridToScreen(gx, gy + d, z)!,
    ] as [ScreenPoint, ScreenPoint, ScreenPoint, ScreenPoint]
    const g = new Graphics()
    g.beginFill(color, alpha)
    g.moveTo(corners[0]!.sx, corners[0]!.sy)
    g.lineTo(corners[1]!.sx, corners[1]!.sy)
    g.lineTo(corners[2]!.sx, corners[2]!.sy)
    g.lineTo(corners[3]!.sx, corners[3]!.sy)
    g.closePath()
    g.endFill()
    this.world.addChild(g)
    return g
  }

  /** Draw an isometric diamond centered on a grid point. */
  drawIsoDiamond(
    cx: number,
    cy: number,
    radiusX: number,
    radiusY: number,
    color: number,
    z = 0,
  ): Graphics {
    const center = tileCenter(cx, cy, z)
    const g = new Graphics()
    g.beginFill(color)
    g.moveTo(center.sx, center.sy - radiusY)
    g.lineTo(center.sx + radiusX, center.sy)
    g.lineTo(center.sx, center.sy + radiusY)
    g.lineTo(center.sx - radiusX, center.sy)
    g.closePath()
    g.endFill()
    this.world.addChild(g)
    return g
  }

  /** Draw a filled rectangle in screen space (HUD). */
  drawHUDRect(x: number, y: number, w: number, h: number, color: number, alpha = 1): Graphics {
    const g = new Graphics()
    g.beginFill(color, alpha)
    g.drawRect(x, y, w, h)
    g.endFill()
    this.hud.addChild(g)
    return g
  }

  /** Draw a stroked rectangle in screen space (HUD). */
  strokeHUDRect(
    x: number,
    y: number,
    w: number,
    h: number,
    color: number,
    lineWidth = 1,
  ): Graphics {
    const g = new Graphics()
    g.drawRect(x, y, w, h)
    g.stroke({ width: lineWidth, color, alpha: 1 })
    this.hud.addChild(g)
    return g
  }

  /** Draw a filled circle in screen space (HUD). */
  drawHUDCircle(x: number, y: number, r: number, color: number): Graphics {
    const g = new Graphics()
    g.beginFill(color)
    g.drawCircle(x, y, r)
    g.endFill()
    this.hud.addChild(g)
    return g
  }

  /** Draw text in screen space (HUD). */
  drawHUDText(
    text: string,
    x: number,
    y: number,
    opts: {
      fontSize?: number
      fontFamily?: string
      fill?: number | string
      align?: 'left' | 'center' | 'right'
      anchorX?: number
      anchorY?: number
    } = {},
  ): Text {
    const t = new Text({
      text,
      style: {
        fontSize: opts.fontSize ?? 14,
        fontFamily: opts.fontFamily ?? 'EB Garamond, serif',
        fill: opts.fill ?? 0xefe8da,
        align: opts.align ?? 'center',
      },
    })
    t.anchor.set(opts.anchorX ?? 0.5, opts.anchorY ?? 0.5)
    t.position.set(x, y)
    this.hud.addChild(t)
    return t
  }

  /** Convert grid coordinates to world-space screen point (relative to world container). */
  gridToWorldScreen(gx: number, gy: number, z = 0): ScreenPoint {
    return gridToScreen(gx, gy, z)
  }

  destroy(): void {
    // Only a fully-initialised app is safe to destroy; a half-built one (init
    // threw, e.g. no canvas in jsdom) would crash in ResizePlugin.destroy.
    if (this.app && this.initialized) {
      this.app.destroy({ removeView: true, releaseGlobalResources: true })
    } else if (this.app) {
      this.world.destroy({ children: true })
      this.hud.destroy({ children: true })
    }
    this.app = null
    this.initialized = false
    this.booting = false
  }
}

export type { ScreenPoint, TileCoord }
export { gridToScreen, screenToGrid, tileCorners, tileCenter, lerp, clamp }
