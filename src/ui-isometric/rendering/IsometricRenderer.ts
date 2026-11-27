/**
 * IsometricRenderer — Canvas 2D rendering context wrapper with isometric
 * projection, camera, and draw-call batching.
 */
import {
  gridToScreen,
  tileCorners,
  tileCenter,
  screenShake,
} from './isoMath';

export class IsometricRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  private cameraX = 0;
  private cameraY = 0;
  private shakeIntensity = 0;
  private shakeSeed = 0;
  private drawCalls = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context not available');
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
    this.resizeToFit();
  }

  resizeToFit(): void {
    this.width = this.canvas.parentElement?.clientWidth ?? this.canvas.width;
    this.height = this.canvas.parentElement?.clientHeight ?? this.canvas.height;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  setCamera(tx: number, ty: number): void {
    this.cameraX = tx;
    this.cameraY = ty;
  }

  setShake(intensity: number, seed: number): void {
    this.shakeIntensity = intensity;
    this.shakeSeed = seed;
  }

  clear(color = '#1E1B18'): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.drawCalls = 0;
  }

  beginFrame(): void {
    this.ctx.save();
    this.ctx.translate(this.width / 2 - this.cameraX, this.height / 2 - this.cameraY);
    if (this.shakeIntensity > 0) {
      const { sx, sy } = screenShake(this.shakeIntensity, this.shakeSeed);
      this.ctx.translate(sx, sy);
    }
  }

  endFrame(): void {
    this.ctx.restore();
  }

  getContext(): CanvasRenderingContext2D {
    return this.ctx;
  }

  getSize(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  fillRect(sx: number, sy: number, w: number, h: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(sx, sy, w, h);
    this.drawCalls++;
  }

  strokeRect(sx: number, sy: number, w: number, h: number, color: string, lineWidth = 1): void {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    this.ctx.strokeRect(sx, sy, w, h);
    this.drawCalls++;
  }

  fillCircle(sx: number, sy: number, r: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.arc(sx, sy, r, 0, Math.PI * 2);
    this.ctx.fill();
    this.drawCalls++;
  }

  strokeCircle(sx: number, sy: number, r: number, color: string, lineWidth = 1): void {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    this.ctx.beginPath();
    this.ctx.arc(sx, sy, r, 0, Math.PI * 2);
    this.ctx.stroke();
    this.drawCalls++;
  }

  drawLine(x1: number, y1: number, x2: number, y2: number, color: string, lineWidth = 1): void {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.stroke();
    this.drawCalls++;
  }

  drawIsoTile(gx: number, gy: number, color: string, z = 0, alpha = 1): void {
    const corners = tileCorners(gx, gy, z);
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.moveTo(corners[0]!.sx, corners[0]!.sy);
    this.ctx.lineTo(corners[1]!.sx, corners[1]!.sy);
    this.ctx.lineTo(corners[2]!.sx, corners[2]!.sy);
    this.ctx.lineTo(corners[3]!.sx, corners[3]!.sy);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.restore();
    this.drawCalls++;
  }

  strokeIsoTile(gx: number, gy: number, color: string, z = 0, lineWidth = 1): void {
    const corners = tileCorners(gx, gy, z);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    this.ctx.beginPath();
    this.ctx.moveTo(corners[0]!.sx, corners[0]!.sy);
    this.ctx.lineTo(corners[1]!.sx, corners[1]!.sy);
    this.ctx.lineTo(corners[2]!.sx, corners[2]!.sy);
    this.ctx.lineTo(corners[3]!.sx, corners[3]!.sy);
    this.ctx.closePath();
    this.ctx.stroke();
    this.drawCalls++;
  }

  drawIsoRect(
    gx: number,
    gy: number,
    w: number,
    h: number,
    color: string,
    z = 0,
    alpha = 1
  ): void {
    const corners = [
      gridToScreen(gx, gy, z),
      gridToScreen(gx + w, gy, z),
      gridToScreen(gx + w, gy + h, z),
      gridToScreen(gx, gy + h, z),
    ];
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.moveTo(corners[0]!.sx, corners[0]!.sy);
    this.ctx.lineTo(corners[1]!.sx, corners[1]!.sy);
    this.ctx.lineTo(corners[2]!.sx, corners[2]!.sy);
    this.ctx.lineTo(corners[3]!.sx, corners[3]!.sy);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.restore();
    this.drawCalls++;
  }

  drawIsoDiamond(
    cx: number,
    cy: number,
    radiusX: number,
    radiusY: number,
    color: string,
    z = 0
  ): void {
    const center = tileCenter(cx, cy, z);
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.moveTo(center.sx, center.sy - radiusY);
    this.ctx.lineTo(center.sx + radiusX, center.sy);
    this.ctx.lineTo(center.sx, center.sy + radiusY);
    this.ctx.lineTo(center.sx - radiusX, center.sy);
    this.ctx.closePath();
    this.ctx.fill();
    this.drawCalls++;
  }

  drawIsoLine(
    gx1: number,
    gy1: number,
    gx2: number,
    gy2: number,
    color: string,
    z = 0,
    lineWidth = 1
  ): void {
    const p1 = gridToScreen(gx1, gy1, z);
    const p2 = gridToScreen(gx2, gy2, z);
    this.drawLine(p1.sx, p1.sy, p2.sx, p2.sy, color, lineWidth);
  }

  drawImageIso(
    image: HTMLImageElement | HTMLCanvasElement,
    gx: number,
    gy: number,
    z = 0,
    w?: number,
    h?: number,
    alpha = 1
  ): void {
    const center = tileCenter(gx, gy, z);
    const drawW = w ?? image.width;
    const drawH = h ?? image.height;
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(
      image,
      center.sx - drawW / 2,
      center.sy - drawH / 2,
      drawW,
      drawH
    );
    this.ctx.restore();
    this.drawCalls++;
  }

  drawText(
    text: string,
    gx: number,
    gy: number,
    z = 0,
    opts: {
      font?: string;
      fillStyle?: string;
      textAlign?: CanvasTextAlign;
      textBaseline?: CanvasTextBaseline;
      offsetX?: number;
      offsetY?: number;
    } = {}
  ): void {
    const center = tileCenter(gx, gy, z);
    this.ctx.save();
    this.ctx.font = opts.font ?? '16px "EB Garamond", serif';
    this.ctx.fillStyle = opts.fillStyle ?? '#EFE8DA';
    this.ctx.textAlign = opts.textAlign ?? 'center';
    this.ctx.textBaseline = opts.textBaseline ?? 'middle';
    this.ctx.fillText(
      text,
      center.sx + (opts.offsetX ?? 0),
      center.sy + (opts.offsetY ?? 0)
    );
    this.ctx.restore();
    this.drawCalls++;
  }

  getDrawCalls(): number {
    return this.drawCalls;
  }
}
