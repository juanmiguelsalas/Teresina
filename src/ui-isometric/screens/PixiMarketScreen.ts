/**
 * MarketScreen — isometric market stalls for selling catch.
 */
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import { PixiComponent, type ComponentProps } from '../components/PixiComponent';
import { IsoGrid } from '../components/PixiIsoTile';
import { IsoBuilding } from '../components/PixiIsoBuilding';
import { IsoLabel } from '../components/PixiIsoLabel';
import { IsoMeter } from '../components/PixiIsoMeter';
import { IsoButton } from '../components/PixiIsoButton';
import { eraPalettes } from '../tokens/eraPalettes';
import type { EraId } from '../tokens/types';

export interface MarketScreenProps extends ComponentProps {
  era: EraId;
  cash: number;
  catchValue: number;
  buyers: Array<{ id: string; name: string; modifier: number; repRequired: number }>;
  onSell: (buyerId: string) => void;
  onDone: () => void;
}

export class MarketScreen extends PixiComponent<MarketScreenProps> {
  private grid: IsoGrid;
  private stalls: IsoBuilding[] = [];
  private cashMeter: IsoMeter;
  private totalLabel: IsoLabel;
  private doneBtn: IsoButton;

  constructor(props: MarketScreenProps) {
    super(props);

    const palette = eraPalettes.find((p) => p.id === props.era) ?? eraPalettes[1]!;

    this.grid = new IsoGrid({
      id: 'market-grid',
      width: 14,
      height: 14,
      tileColor: 0xd9c49a,
      borderColor: 0xa79d8d,
    });
    this.addChild(this.grid);

    const stallPositions = [
      { gx: 2, gy: 4, label: 'Pescheria' },
      { gx: 6, gy: 4, label: 'Quay' },
      { gx: 10, gy: 4, label: 'Trattoria' },
      { gx: 2, gy: 8, label: 'Hotel' },
      { gx: 6, gy: 8, label: 'Wholesaler' },
    ];

    stallPositions.forEach((pos, i) => {
      const buyer = props.buyers[i];
      const stall = new IsoBuilding({
        id: `stall-${pos.label.toLowerCase()}`,
        gx: pos.gx,
        gy: pos.gy,
        footprintW: 2, footprintD: 2,
        height: 16,
        roofColor: 0xc8902e,
        wallColor: 0xd9c49a,
        doorColor: 0x4e7f74,
        label: pos.label,
        eraTint: this.hex(palette.ambient),
        onClick: buyer ? () => props.onSell(buyer.id) : undefined,
      });
      this.addChild(stall);
      this.stalls.push(stall);
    });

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

    this.totalLabel = new IsoLabel({
      id: 'hud-total',
      x: 20,
      y: 8,
      text: `Catch value: ${props.catchValue}`,
      fontSize: 14,
      fontFamily: 'EB Garamond, serif',
      fill: 0xefe8da,
      align: 'left',
    });
    this.addChild(this.totalLabel);

    this.doneBtn = new IsoButton({
      id: 'btn-done',
      x: 0,
      y: 160,
      width: 140,
      height: 40,
      label: 'Done Selling',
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
      0xd9c49a
    );
    this.trackHUD(bg);
  }

  private hex(css: string): number {
    return parseInt(css.replace('#', ''), 16);
  }

  updateCash(value: number): void {
    this.cashMeter.getProps().value = value;
    this.cashMeter.invalidate();
  }
}
