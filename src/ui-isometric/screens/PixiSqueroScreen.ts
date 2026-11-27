/**
 * SqueroScreen — boatyard for repairing components and installing engine.
 */
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import { PixiComponent, type ComponentProps } from '../components/PixiComponent';
import { IsoBuilding } from '../components/PixiIsoBuilding';
import { IsoMeter } from '../components/PixiIsoMeter';
import { IsoButton } from '../components/PixiIsoButton';
import { eraPalettes } from '../tokens/eraPalettes';
import type { EraId } from '../tokens/types';

export interface SqueroScreenProps extends ComponentProps {
  era: EraId;
  cash: number;
  boatCondition: Record<string, number>;
  hasEngine: boolean;
  onRepair: (component: string, mode: 'traditional' | 'quick') => void;
  onInstallEngine: (mode: 'careful' | 'quick') => void;
  onDone: () => void;
}

export class SqueroScreen extends PixiComponent<SqueroScreenProps> {
  private squero: IsoBuilding;
  private conditionMeters: IsoMeter[] = [];
  private cashMeter: IsoMeter;
  private repairBtns: IsoButton[] = [];
  private doneBtn: IsoButton;

  constructor(props: SqueroScreenProps) {
    super(props);

    const palette = eraPalettes.find((p) => p.id === props.era) ?? eraPalettes[1]!;

    this.squero = new IsoBuilding({
      id: 'building-squero',
      gx: 6, gy: 6,
      footprintW: 4, footprintD: 4,
      height: 36,
      roofColor: 0x8a5a34,
      wallColor: 0xa79d8d,
      doorColor: 0x9e3b26,
      label: 'Squero',
      eraTint: this.hex(palette.ambient),
    });
    this.addChild(this.squero);

    this.cashMeter = new IsoMeter({
      id: 'hud-cash',
      x: 20,
      y: 20,
      label: 'Cash',
      value: props.cash,
      max: 999,
      color: 0xc8902e,
      width: 140,
      height: 12,
    });
    this.addChild(this.cashMeter);

    const parts: Array<{ id: string; label: string }> = [
      { id: 'hull', label: 'Hull' },
      { id: 'rigging', label: 'Rigging' },
      { id: 'sails', label: 'Sails' },
      { id: 'paint', label: 'Paint' },
      { id: 'gear', label: 'Gear' },
    ];

    parts.forEach((part, i) => {
      const meter = new IsoMeter({
        id: `meter-${part.id}`,
        x: 20,
        y: 60 + i * 30,
        label: part.label,
        value: props.boatCondition[part.id] ?? 100,
        max: 100,
        color: 0x4e7f74,
        lowThreshold: 40,
        width: 160,
        height: 14,
      });
      this.addChild(meter);
      this.conditionMeters.push(meter);

      const btnTrad = new IsoButton({
        id: `btn-${part.id}-trad`,
        x: 200,
        y: 52 + i * 30,
        width: 80,
        height: 28,
        label: 'Traditional',
        color: 0x8a5a34,
        textColor: 0xefe8da,
        onClick: () => props.onRepair(part.id, 'traditional'),
      });
      this.addChild(btnTrad);
      this.repairBtns.push(btnTrad);

      const btnQuick = new IsoButton({
        id: `btn-${part.id}-quick`,
        x: 290,
        y: 52 + i * 30,
        width: 80,
        height: 28,
        label: 'Quick',
        color: 0x8c8c88,
        textColor: 0xefe8da,
        onClick: () => props.onRepair(part.id, 'quick'),
      });
      this.addChild(btnQuick);
      this.repairBtns.push(btnQuick);
    });

    if (!props.hasEngine && props.era !== 'prologue' && props.era !== 'e1') {
      const engineBtn = new IsoButton({
        id: 'btn-install-engine',
        x: 20,
        y: 220,
        width: 160,
        height: 40,
        label: 'Install Engine',
        color: 0x3e6e86,
        textColor: 0xefe8da,
        onClick: () => props.onInstallEngine('careful'),
      });
      this.addChild(engineBtn);
      this.repairBtns.push(engineBtn);
    }

    this.doneBtn = new IsoButton({
      id: 'btn-done',
      x: 0,
      y: 280,
      width: 140,
      height: 40,
      label: 'Leave Boatyard',
      color: 0x4e7f74,
      textColor: 0xefe8da,
      onClick: props.onDone,
    });
    this.addChild(this.doneBtn);
  }

  override render(renderer: PixiIsometricRenderer, _deltaTime: number): void {
    this.clearGraphics();
    const bg = renderer.drawHUDRect(
      -renderer.size.width / 2,
      -renderer.size.height / 2,
      renderer.size.width,
      renderer.size.height,
      0xa79d8d
    );
    this.trackHUD(bg);
  }

  private hex(css: string): number {
    return parseInt(css.replace('#', ''), 16);
  }

  updateCondition(part: string, value: number): void {
    const meter = this.conditionMeters.find((m) => m.getProps().label === part);
    if (meter) {
      meter.getProps().value = value;
      meter.invalidate();
    }
  }

  updateCash(value: number): void {
    this.cashMeter.getProps().value = value;
    this.cashMeter.invalidate();
  }
}
