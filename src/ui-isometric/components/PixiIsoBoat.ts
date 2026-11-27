import { Graphics } from 'pixi.js';
import { PixiComponent, type ComponentProps } from './PixiComponent';
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import { gridToScreen } from '../rendering/isoMath';
import type { ComponentId, ScarSeverity } from '../../core/types.js';

export interface ScarOverlay {
  component: ComponentId;
  severity: ScarSeverity;
  x: number;
  y: number;
  size: number;
}

export interface IsoBoatProps extends ComponentProps {
  gx: number;
  gy: number;
  condition: Record<ComponentId, number>;
  hi: Record<'hull' | 'rigging' | 'sails' | 'paint', number>;
  hasEngine: boolean;
  scarOverlays: ScarOverlay[];
  sailColor: number;
  sailPattern: string;
  bowArt: 'none' | 'dove' | 'angel';
  eraTint?: number;
  onClick?: () => void;
  selected?: boolean;
}

export class IsoBoat extends PixiComponent<IsoBoatProps> {
  constructor(props: IsoBoatProps) {
    super(props);
  }

  override render(_renderer: PixiIsometricRenderer, _deltaTime: number): void {
    const {
      gx, gy, condition, hi, hasEngine, scarOverlays,
      sailColor, bowArt, z = 0, selected = false,
    } = this.getProps();

    this.clearGraphics();

    const center = gridToScreen(gx, gy, z);

    // Water wake / shadow
    const wake = new Graphics();
    wake.beginFill(0x000000, 0.15);
    wake.drawCircle(0, 10, 50);
    wake.endFill();
    this.track(wake);
    this.container.addChild(wake);

    // Hull
    const hullColor = this.conditionColor(condition.hull);
    const hull = new Graphics();
    hull.beginFill(hullColor);
    hull.drawRect(-44, -12, 88, 24);
    hull.endFill();
    hull.stroke({ width: 2, color: 0x1e1b18, alpha: 1 });
    this.track(hull);
    this.container.addChild(hull);

    // Historical integrity tint
    const hiAvg = (hi.hull + hi.rigging + hi.sails + hi.paint) / 4;
    if (hiAvg < 100) {
      const hiTint = new Graphics();
      hiTint.beginFill(hiAvg < 50 ? 0x9e3b26 : 0xc8902e, 0.3);
      hiTint.drawRect(-44, -12, 88, 24);
      hiTint.endFill();
      this.track(hiTint);
      this.container.addChild(hiTint);
    }

    // Sails
    const sails = new Graphics();
    sails.beginFill(sailColor);
    sails.drawRect(-20, -48, 40, 36);
    sails.endFill();
    sails.stroke({ width: 1, color: 0x1e1b18, alpha: 1 });
    this.track(sails);
    this.container.addChild(sails);

    // Mast
    const mast = new Graphics();
    mast.beginFill(0x53524e);
    mast.drawRect(-2, -56, 4, 16);
    mast.endFill();
    this.track(mast);
    this.container.addChild(mast);

    // Bow art
    if (bowArt !== 'none') {
      const bow = new Graphics();
      bow.beginFill(bowArt === 'dove' ? 0xefe8da : 0xc8902e);
      bow.drawCircle(-38, -4, 6);
      bow.endFill();
      this.track(bow);
      this.container.addChild(bow);
    }

    // Engine
    if (hasEngine) {
      const engine = new Graphics();
      engine.beginFill(0x53524e);
      engine.drawRect(36, -6, 16, 12);
      engine.endFill();
      this.track(engine);
      this.container.addChild(engine);

      const exhaust = new Graphics();
      exhaust.beginFill(0xffd79a);
      exhaust.drawRect(44, -4, 4, 8);
      exhaust.endFill();
      this.track(exhaust);
      this.container.addChild(exhaust);
    }

    // Scar overlays
    scarOverlays.forEach((scar) => {
      const scarColor = scar.severity === 'grave' ? 0x9e3b26
        : scar.severity === 'major' ? 0xc8902e : 0x8c8c88;
      const scarG = new Graphics();
      scarG.beginFill(scarColor);
      scarG.drawRect(scar.x - scar.size / 2, scar.y - scar.size / 2, scar.size, scar.size);
      scarG.endFill();
      this.track(scarG);
      this.container.addChild(scarG);
    });

    // Selection ring
    if (selected) {
      const ring = new Graphics();
      ring.stroke({ width: 2, color: 0xc8902e, alpha: 1 });
      ring.drawCircle(0, -20, 52);
      this.track(ring);
      this.container.addChild(ring);
    }

    // Condition meters above boat
    this.renderConditionMeters(center, condition);

    this.container.position.set(center.sx, center.sy);
    this.state.x = center.sx;
    this.state.y = center.sy;
  }

  private renderConditionMeters(
    center: { sx: number; sy: number },
    condition: Record<ComponentId, number>
  ): void {
    const parts: ComponentId[] = ['hull', 'rigging', 'sails', 'paint', 'gear'];
    const meterW = 60;
    const meterH = 6;
    const gap = 10;
    const startY = center.sy - 70;

    parts.forEach((part, i) => {
      const val = condition[part];
      const color = this.conditionColor(val);
      const y = startY + i * gap;

      const bg = new Graphics();
      bg.beginFill(0x000000, 0.3);
      bg.drawRect(-meterW / 2, y, meterW, meterH);
      bg.endFill();
      this.track(bg);
      this.container.addChild(bg);

      const fill = new Graphics();
      fill.beginFill(color);
      fill.drawRect(-meterW / 2, y, (meterW * val) / 100, meterH);
      fill.endFill();
      this.track(fill);
      this.container.addChild(fill);
    });
  }

  private conditionColor(val: number): number {
    if (val >= 70) return 0x4e7f74;
    if (val >= 40) return 0xc8902e;
    if (val >= 20) return 0xe07a22;
    return 0x9e3b26;
  }

  override hitTest(sx: number, sy: number): boolean {
    const { gx, gy, z = 0 } = this.getProps();
    const center = gridToScreen(gx, gy, z);
    const dx = Math.abs(sx - center.sx);
    const dy = Math.abs(sy - center.sy);
    return dx < 50 && dy < 40;
  }
}
