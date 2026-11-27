import { Screen } from './Screen';
import type { IsometricRenderer } from '../rendering/IsometricRenderer';
import { IsoGrid } from '../components/IsoTile';
import { IsoBuilding } from '../components/IsoBuilding';
import { IsoLabel } from '../components/IsoLabel';
import { IsoMeter } from '../components/IsoMeter';
import { IsoButton } from '../components/IsoButton';
import { eraPalettes } from '../tokens/eraPalettes';
import type { EraId, EraPalette } from '../tokens/types';
import type { ComponentProps } from '../components/UIComponent';

export interface MarketScreenProps extends ComponentProps {
  era: EraId;
  cash: number;
  catchValue: number;
  buyers: Array<{ id: string; name: string; modifier: number; repRequired: number }>;
  onSell: (buyerId: string) => void;
  onDone: () => void;
}

export class MarketScreen extends Screen<MarketScreenProps> {
  private grid: IsoGrid;
  private stalls: IsoBuilding[] = [];
  private cashMeter: IsoMeter;
  private totalLabel: IsoLabel;
  private doneBtn: IsoButton;

  constructor(props: MarketScreenProps) {
    super(props);

    const palette: EraPalette =
      eraPalettes.find((p) => p.id === props.era) ?? eraPalettes[1]!;

    this.grid = new IsoGrid({
      id: 'market-grid',
      width: 14,
      height: 14,
      tileColor: '#D9C49A',
      borderColor: '#A79D8D',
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
        roofColor: '#C8902E',
        wallColor: '#D9C49A',
        doorColor: '#4E7F74',
        label: pos.label,
        eraTint: palette.ambient,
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
      color: '#C8902E',
      width: 140,
      height: 12,
    });
    this.addChild(this.cashMeter);

    this.totalLabel = new IsoLabel({
      id: 'hud-total',
      x: 20,
      y: 8,
      text: `Catch value: ${props.catchValue}`,
      font: '14px "EB Garamond", serif',
      color: '#EFE8DA',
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
      color: '#4E7F74',
      textColor: '#EFE8DA',
      onClick: props.onDone,
    });
    this.addChild(this.doneBtn);
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const { width, height } = renderer.getSize();
    renderer.fillRect(-width / 2, -height / 2, width, height, '#D9C49A');
  }

  updateCash(value: number): void {
    this.cashMeter.getProps().value = value;
    this.cashMeter.invalidate();
  }
}
