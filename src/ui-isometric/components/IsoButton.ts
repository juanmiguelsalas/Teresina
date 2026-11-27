import { UIComponent, type ComponentProps } from './UIComponent';
import type { IsometricRenderer } from '../rendering/IsometricRenderer';

export interface IsoButtonProps extends ComponentProps {
  label: string;
  width?: number;
  height?: number;
  color?: string;
  textColor?: string;
  borderColor?: string;
  onClick?: () => void;
  disabled?: boolean;
  isometric?: boolean;
  gx?: number;
  gy?: number;
}

export class IsoButton extends UIComponent<IsoButtonProps> {
  private hovered = false;
  private pressed = false;

  constructor(props: IsoButtonProps) {
    super(props);
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const {
      label, width = 120, height = 36, color = '#2F5D7C',
      textColor = '#EFE8DA', borderColor = '#465D70',
      disabled = false, isometric = false, gx, gy,
    } = this.getProps();

    const isActive = disabled ? false : (this.hovered || this.pressed);
    const barColor = disabled ? '#1E1B18' : isActive ? '#3E6E86' : color;

    const centerX = isometric && gx !== undefined ? (gx - gy!) * 32 : this.state.x;
    const centerY = isometric && gy !== undefined ? (gx! + gy) * 16 : this.state.y;

    renderer.fillRect(
      centerX - width / 2, centerY - height / 2,
      width, height,
      barColor
    );
    renderer.strokeRect(
      centerX - width / 2, centerY - height / 2,
      width, height,
      disabled ? '#465D70' : (isActive ? '#C8902E' : borderColor),
      disabled ? 1 : 2
    );
    if (!disabled && isActive) {
      renderer.fillRect(
        centerX - width / 2 + 2, centerY - height / 2 + 2,
        width - 4, 4,
        '#FFFFFF22'
      );
    }

    renderer.drawText(
      label,
      centerX, centerY,
      0,
      {
        font: 'bold 12px "EB Garamond", serif',
        fillStyle: disabled ? '#64748B' : textColor,
        textAlign: 'center',
        textBaseline: 'middle',
      }
    );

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
}
