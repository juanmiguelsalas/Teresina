import { Graphics } from 'pixi.js';
import { PixiComponent, type ComponentProps } from './PixiComponent';
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import { gridToScreen } from '../rendering/isoMath';

export interface IsoBuildingProps extends ComponentProps {
  gx: number;
  gy: number;
  footprintW: number;
  footprintD: number;
  height: number;
  roofColor: number;
  wallColor: number;
  doorColor?: number;
  eraTint?: number;
  onClick?: () => void;
  label?: string;
}

export class IsoBuilding extends PixiComponent<IsoBuildingProps> {
  constructor(props: IsoBuildingProps) {
    super(props);
  }

  override render(_renderer: PixiIsometricRenderer, _deltaTime: number): void {
    const {
      gx, gy, footprintW, footprintD, height,
      roofColor, wallColor, doorColor, eraTint, z = 0,
    } = this.getProps();

    this.clearGraphics();

    // Shadow / footprint on ground
    const shadow = new Graphics();
    shadow.beginFill(0x000000, 0.2);
    shadow.drawRect(-footprintW * 16, -footprintD * 8, footprintW * 32, footprintD * 16);
    shadow.endFill();
    this.track(shadow);
    this.container.addChild(shadow);

    // Walls
    const wall = new Graphics();
    wall.beginFill(wallColor);
    wall.drawRect(-footprintW * 16, -height - footprintD * 8, footprintW * 32, height);
    wall.endFill();
    this.track(wall);
    this.container.addChild(wall);

    // Roof
    const roof = new Graphics();
    roof.beginFill(roofColor);
    roof.drawRect(-footprintW * 16, -height - footprintD * 8, footprintW * 32, footprintD * 16);
    roof.endFill();
    this.track(roof);
    this.container.addChild(roof);

    // Era tint overlay
    if (eraTint) {
      const tint = new Graphics();
      tint.beginFill(eraTint, 0.15);
      tint.drawRect(-footprintW * 16, -height - footprintD * 8, footprintW * 32, footprintD * 16);
      tint.endFill();
      this.track(tint);
      this.container.addChild(tint);
    }

    // Door
    if (doorColor) {
      const door = new Graphics();
      door.beginFill(doorColor);
      door.drawRect(-8, -height - 16, 16, 16);
      door.endFill();
      this.track(door);
      this.container.addChild(door);
    }

    // Position the container at the isometric center
    const center = gridToScreen(gx + footprintW / 2, gy + footprintD / 2, z + height);
    this.container.position.set(center.sx, center.sy);

    this.state.x = center.sx;
    this.state.y = center.sy;
  }

  override hitTest(sx: number, sy: number): boolean {
    const { gx, gy, footprintW, footprintD, height, z = 0 } = this.getProps();
    const center = gridToScreen(gx + footprintW / 2, gy + footprintD / 2, z + height);
    const dx = Math.abs(sx - center.sx);
    const dy = Math.abs(sy - center.sy);
    const rx = (footprintW * 32) / 2;
    const ry = (footprintD * 16 + height) / 2;
    return dx / rx + dy / ry <= 1;
  }
}
