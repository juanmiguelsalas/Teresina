import { UIComponent, type ComponentProps } from './UIComponent';
import type { IsometricRenderer } from '../rendering/IsometricRenderer';
import { gridToScreen, tileCorners } from '../rendering/isoMath';

export interface IsoTileProps extends ComponentProps {
  gx: number;
  gy: number;
  color?: string;
  borderColor?: string;
  z?: number;
  highlight?: boolean;
  onClick?: () => void;
  cursor?: string;
}

export class IsoTile extends UIComponent<IsoTileProps> {
  private _color?: string;
  private _borderColor?: string;
  private _highlight = false;

  constructor(props: IsoTileProps) {
    super(props);
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const { gx, gy, z = 0, color = '#22394A', borderColor, highlight = false } = this.getProps();
    const center = gridToScreen(gx, gy, z);

    const tileColor = this._color ?? color;
    const tileBorder = this._borderColor ?? borderColor;
    const tileHighlight = this._highlight ?? highlight;

    renderer.drawIsoTile(gx, gy, tileColor, z, this.state.alpha);

    if (tileBorder || tileHighlight) {
      renderer.strokeIsoTile(gx, gy, tileBorder ?? '#C8902E', z, tileHighlight ? 2 : 1);
    }

    this.state.x = center.sx;
    this.state.y = center.sy;
  }

  setColor(color: string): void {
    this._color = color;
  }

  setHighlight(borderColor: string | undefined, highlighted: boolean): void {
    this._borderColor = borderColor;
    this._highlight = highlighted;
  }

  override hitTest(sx: number, sy: number): boolean {
    const { gx, gy, z = 0 } = this.getProps();
    const corners = tileCorners(gx, gy, z);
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
}

export interface IsoGridProps extends ComponentProps {
  width: number;
  height: number;
  tileColor?: string;
  borderColor?: string;
  onTileClick?: (gx: number, gy: number) => void;
}

export class IsoGrid extends UIComponent<IsoGridProps> {
  private tiles: IsoTile[][] = [];

  constructor(props: IsoGridProps) {
    super(props);
  }

  override onMount(): void {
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
          onClick: () => this.getProps().onTileClick?.(gx, gy),
        });
        this.addChild(tile);
        row.push(tile);
      }
      this.tiles.push(row);
    }
  }

  override render(_renderer: IsometricRenderer, _deltaTime: number): void {
    // Container; children render themselves
  }

  setTileColor(gx: number, gy: number, color: string): void {
    const tile = this.tiles[gy]?.[gx];
    if (tile) {
      tile.setColor(color);
      tile.invalidate();
    }
  }

  highlightTile(gx: number, gy: number, color: string): void {
    const tile = this.tiles[gy]?.[gx];
    if (tile) {
      tile.setHighlight(color, true);
      tile.invalidate();
    }
  }

  clearHighlights(): void {
    const borderColor = this.getProps().borderColor;
    this.tiles.forEach((row) =>
      row.forEach((t) => {
        t.setHighlight(borderColor, false);
        t.invalidate();
      })
    );
  }
}
