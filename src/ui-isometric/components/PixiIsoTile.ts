import { Graphics } from 'pixi.js';
import { PixiComponent, type ComponentProps } from './PixiComponent';
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import { tileCorners } from '../rendering/isoMath';

export interface IsoTileProps extends ComponentProps {
  gx: number;
  gy: number;
  color?: number;
  borderColor?: number;
  z?: number;
  highlight?: boolean;
  onClick?: () => void;
  waterTint?: number;
}

export class IsoTile extends PixiComponent<IsoTileProps> {
  private tileGraphic?: Graphics;
  private borderGraphic?: Graphics;

  constructor(props: IsoTileProps) {
    super(props);
  }

  override onMount(renderer: PixiIsometricRenderer): void {
    if (super.onMount) super.onMount(renderer);
  }

  override render(_renderer: PixiIsometricRenderer, _deltaTime: number): void {
    const { gx, gy, z = 0, color = 0x22394a, borderColor, highlight = false, waterTint = 1 } = this.getProps();

    // Clear previous graphics
    this.clearGraphics();

    const corners = tileCorners(gx, gy, z)!;

    // Apply water tint multiplier to base color
    const tinted = waterTint < 1
      ? ((Math.floor(((color >> 16) & 0xff) * waterTint) << 16) |
         (Math.floor(((color >> 8) & 0xff) * waterTint) << 8) |
         Math.floor((color & 0xff) * waterTint)) >>> 0
      : color;

    // Tile fill
    const fill = new Graphics();
    fill.beginFill(tinted, 1);
    fill.moveTo(corners[0]!.sx, corners[0]!.sy);
    fill.lineTo(corners[1]!.sx, corners[1]!.sy);
    fill.lineTo(corners[2]!.sx, corners[2]!.sy);
    fill.lineTo(corners[3]!.sx, corners[3]!.sy);
    fill.closePath();
    fill.endFill();
    this.track(fill);
    this.container.addChild(fill);
    this.tileGraphic = fill;

    // Border / selection
    if (borderColor || highlight) {
      const stroke = new Graphics();
      stroke.stroke({ width: highlight ? 2 : 1, color: borderColor ?? 0xc8902e, alpha: 1 });
      stroke.moveTo(corners[0]!.sx, corners[0]!.sy);
      stroke.lineTo(corners[1]!.sx, corners[1]!.sy);
      stroke.lineTo(corners[2]!.sx, corners[2]!.sy);
      stroke.lineTo(corners[3]!.sx, corners[3]!.sy);
      stroke.closePath();
      this.track(stroke);
      this.container.addChild(stroke);
      this.borderGraphic = stroke;
    }

    this.state.x = (corners[1]!.sx + corners[3]!.sx) / 2;
    this.state.y = (corners[0]!.sy + corners[2]!.sy) / 2;
  }

  override hitTest(sx: number, sy: number): boolean {
    const { gx, gy, z = 0 } = this.getProps();
    const corners = tileCorners(gx, gy, z)!;
    const minX = Math.min(corners[0]!.sx, corners[2]!.sx);
    const maxX = Math.max(corners[1]!.sx, corners[3]!.sx);
    const minY = Math.min(corners[0]!.sy, corners[2]!.sy);
    const maxY = Math.max(corners[1]!.sy, corners[3]!.sy);
    if (sx < minX || sx > maxX || sy < minY || sy > maxY) return false;

    const cx = (corners[1]!.sx + corners[3]!.sx) / 2;
    const cy = (corners[0]!.sy + corners[2]!.sy) / 2;
    const dx = Math.abs(sx - cx) / 32;
    const dy = Math.abs(sy - cy) / 16;
    return dx + dy <= 1;
  }

  setColor(_color: number): void {
    // Mark dirty so next render picks up new color
    this.invalidate();
  }

  setWaterTint(tint: number): void {
    const p = this.getProps() as IsoTileProps & { waterTint?: number };
    p.waterTint = tint;
    this.invalidate();
  }

  setHighlight(_borderColor: number | undefined, _highlighted: boolean): void {
    // Mark dirty so next render re-draws with new border
    this.invalidate();
  }
}

export interface IsoGridProps extends ComponentProps {
  width: number;
  height: number;
  tileColor?: number;
  borderColor?: number;
  onTileClick?: (gx: number, gy: number) => void;
}

export class IsoGrid extends PixiComponent<IsoGridProps> {
  private tiles: IsoTile[][] = [];

  constructor(props: IsoGridProps) {
    super(props);
  }

  override onMount(renderer: PixiIsometricRenderer): void {
    if (super.onMount) super.onMount(renderer);
    const { width, height } = this.getProps();
    for (let gy = 0; gy < height; gy++) {
      const row: IsoTile[] = [];
      for (let gx = 0; gx < width; gx++) {
        const tile = new IsoTile({
          id: `tile-${gx}-${gy}`,
          gx,
          gy,
          color: this.getProps().tileColor,
          borderColor: this.getProps().borderColor,
          z: 0,
        });
        this.addChild(tile);
        row.push(tile);
      }
      this.tiles.push(row);
    }
  }

  override render(_renderer: PixiIsometricRenderer, _deltaTime: number): void {
    // Container renders children automatically
  }

  setTileColor(gx: number, gy: number, _color: number): void {
    const tile = this.tiles[gy]?.[gx];
    if (tile) {
      tile.invalidate();
    }
  }

  highlightTile(gx: number, gy: number, _color: number): void {
    const tile = this.tiles[gy]?.[gx];
    if (tile) {
      tile.invalidate();
    }
  }

  clearHighlights(): void {
    this.tiles.forEach((row) =>
      row.forEach((t) => t.invalidate())
    );
  }
}
