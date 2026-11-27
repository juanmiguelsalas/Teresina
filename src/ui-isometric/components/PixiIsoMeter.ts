import { Graphics, Text } from 'pixi.js';
import { PixiComponent, type ComponentProps } from './PixiComponent';
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';

export interface IsoMeterProps extends ComponentProps {
  label: string;
  value: number;
  max: number;
  color: number;
  bgColor?: number;
  width?: number;
  height?: number;
  showValue?: boolean;
  lowThreshold?: number;
}

export class IsoMeter extends PixiComponent<IsoMeterProps> {
  private labelText?: Text;
  private valueText?: Text;

  constructor(props: IsoMeterProps) {
    super(props);
  }

  override render(_renderer: PixiIsometricRenderer, _deltaTime: number): void {
    const {
      label, value, max, color, bgColor = 0x1e1b18,
      width = 120, height = 10, showValue = true, lowThreshold = 30,
    } = this.getProps();

    this.clearGraphics();

    const pct = Math.max(0, Math.min(100, (value / max) * 100));
    const isLow = pct < lowThreshold;
    const barColor = isLow ? 0x9e3b26 : color;

    // Background
    const bg = new Graphics();
    bg.beginFill(bgColor);
    bg.drawRect(0, 0, width, height);
    bg.endFill();
    this.track(bg);
    this.container.addChild(bg);

    // Fill
    const fill = new Graphics();
    fill.beginFill(barColor);
    fill.drawRect(0, 0, (width * pct) / 100, height);
    fill.endFill();
    this.track(fill);
    this.container.addChild(fill);

    // Border
    const border = new Graphics();
    border.stroke({ width: 1, color: 0x465d70, alpha: 1 });
    border.drawRect(0, 0, width, height);
    this.track(border);
    this.container.addChild(border);

    // Label text
    const labelText = new Text({
      text: label,
      style: { fontSize: 12, fontFamily: 'Space Mono, monospace', fill: 0x94a3b8 },
    });
    labelText.anchor.set(0, 0.5);
    labelText.position.set(-4, -10);
    this.track(labelText);
    this.container.addChild(labelText);
    this.labelText = labelText;

    // Value text
    if (showValue) {
      const valueText = new Text({
        text: `${Math.round(pct)}%`,
        style: { fontSize: 12, fontFamily: 'Space Mono, monospace', fill: 0xefe8da },
      });
      valueText.anchor.set(0, 0.5);
      valueText.position.set(width + 4, height / 2);
      this.track(valueText);
      this.container.addChild(valueText);
      this.valueText = valueText;
    }

    this.container.position.set(this.state.x, this.state.y);
  }

  override clearGraphics(): void {
    super.clearGraphics();
    this.labelText = undefined;
    this.valueText = undefined;
  }
}
