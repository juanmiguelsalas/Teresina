import { Graphics, Text } from 'pixi.js';
import { PixiComponent, type ComponentProps } from './PixiComponent';
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';

export interface IsoButtonProps extends ComponentProps {
  label: string;
  width?: number;
  height?: number;
  color?: number;
  textColor?: number;
  borderColor?: number;
  onClick?: () => void;
  disabled?: boolean;
  isometric?: boolean;
  gx?: number;
  gy?: number;
}

export class IsoButton extends PixiComponent<IsoButtonProps> {
  private hovered = false;
  private pressed = false;
  private bgGraphic?: Graphics;
  private borderGraphic?: Graphics;
  private labelText?: Text;

  constructor(props: IsoButtonProps) {
    super(props);
    // Enable pointer events on the container
    this.container.eventMode = 'static';
    this.container.cursor = 'pointer';
    this.container.on('pointerdown', () => this.onPointerDown());
    this.container.on('pointerup', () => this.onPointerUp());
    this.container.on('pointerupoutside', () => this.onPointerUpOutside());
    this.container.on('pointerover', () => this.onPointerOver());
    this.container.on('pointerout', () => this.onPointerOut());
  }

  private onPointerDown(): void {
    const { disabled } = this.getProps();
    if (disabled) return;
    this.pressed = true;
    this.invalidate();
  }

  private onPointerUp(): void {
    const { onClick, disabled } = this.getProps();
    if (disabled) return;
    this.pressed = false;
    if (this.hovered && onClick) onClick();
    this.invalidate();
  }

  private onPointerUpOutside(): void {
    this.pressed = false;
    this.invalidate();
  }

  private onPointerOver(): void {
    this.hovered = true;
    this.invalidate();
  }

  private onPointerOut(): void {
    this.hovered = false;
    this.invalidate();
  }

  override render(_renderer: PixiIsometricRenderer, _deltaTime: number): void {
    const {
      label, width = 120, height = 36, color = 0x2f5d7c,
      textColor = 0xefe8da, borderColor = 0x465d70,
      disabled = false, isometric = false, gx, gy,
    } = this.getProps();

    this.clearGraphics();

    const isActive = disabled ? false : (this.hovered || this.pressed);
    const barColor = disabled ? 0x1e1b18 : isActive ? 0x3e6e86 : color;

    const gxVal = isometric && gx !== undefined ? gx : 0;
    const gyVal = isometric && gy !== undefined ? gy : 0;
    const centerX = isometric ? (gxVal - gyVal) * 32 : this.state.x;
    const centerY = isometric ? (gxVal + gyVal) * 16 : this.state.y;

    // Button body
    const bg = new Graphics();
    bg.beginFill(barColor);
    bg.drawRoundedRect(-width / 2, -height / 2, width, height, 6);
    bg.endFill();
    this.track(bg);
    this.container.addChild(bg);
    this.bgGraphic = bg;

    // Border
    const border = new Graphics();
    border.stroke({
      width: disabled ? 1 : 2,
      color: disabled ? 0x465d70 : isActive ? 0xc8902e : borderColor,
      alpha: 1,
    });
    border.drawRoundedRect(-width / 2, -height / 2, width, height, 6);
    this.track(border);
    this.container.addChild(border);
    this.borderGraphic = border;

    // Inner highlight on active
    if (!disabled && isActive) {
      const hl = new Graphics();
      hl.beginFill(0xffffff, 0.15);
      hl.drawRoundedRect(-width / 2 + 2, -height / 2 + 2, width - 4, 4, 2);
      hl.endFill();
      this.track(hl);
      this.container.addChild(hl);
    }

    // Label
    const labelText = new Text({
      text: label,
      style: {
        fontSize: 12,
        fontFamily: 'EB Garamond, serif',
        fill: disabled ? 0x64748b : textColor,
        fontWeight: 'bold',
      },
    });
    labelText.anchor.set(0.5, 0.5);
    labelText.position.set(0, 0);
    this.track(labelText);
    this.container.addChild(labelText);
    this.labelText = labelText;

    this.container.position.set(centerX, centerY);
    this.state.x = centerX;
    this.state.y = centerY;
  }

  override hitTest(sx: number, sy: number): boolean {
    const { width = 120, height = 36 } = this.getProps();
    const dx = Math.abs(sx - this.state.x);
    const dy = Math.abs(sy - this.state.y);
    return dx < width / 2 && dy < height / 2;
  }

  setHovered(h: boolean): void {
    this.hovered = h;
    this.invalidate();
  }

  setPressed(p: boolean): void {
    this.pressed = p;
    this.invalidate();
  }

  override unmount(): void {
    this.container.off('pointerdown');
    this.container.off('pointerup');
    this.container.off('pointerupoutside');
    this.container.off('pointerover');
    this.container.off('pointerout');
    super.unmount();
  }
}
