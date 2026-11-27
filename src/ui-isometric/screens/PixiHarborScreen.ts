/**
 * HarborScreen — main harbor view with isometric buildings and docked boat.
 */
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import { PixiComponent } from '../components/PixiComponent';
import { IsoGrid } from '../components/PixiIsoTile';
import { IsoBuilding } from '../components/PixiIsoBuilding';
import { IsoBoat } from '../components/PixiIsoBoat';
import { IsoLabel } from '../components/PixiIsoLabel';
import { IsoMeter } from '../components/PixiIsoMeter';
import { eraPalettes } from '../tokens/eraPalettes';
import type { ComponentProps } from '../components/PixiComponent';
import type { EraId } from '../tokens/types';

export interface HarborScreenProps extends ComponentProps {
  era: EraId;
  cash: number;
  boatCondition: Record<string, number>;
  onGoToSea: () => void;
  onVisitSquero: () => void;
  onVisitPescheria: () => void;
  onVisitOsteria: () => void;
  onVisitChurch: () => void;
  onVisitHome: () => void;
}

export class HarborScreen extends PixiComponent<HarborScreenProps> {
  private grid: IsoGrid;
  private boat: IsoBoat;
  private squero: IsoBuilding;
  private pescheria: IsoBuilding;
  private osteria: IsoBuilding;
  private church: IsoBuilding;
  private home: IsoBuilding;
  private cashMeter: IsoMeter;
  private cashLabel: IsoLabel;
  private eraLabel: IsoLabel;

  constructor(props: HarborScreenProps) {
    super(props);

    const palette = eraPalettes.find((p) => p.id === props.era) ?? eraPalettes[1]!;

    this.grid = new IsoGrid({
      id: 'harbor-grid',
      width: 16,
      height: 16,
      tileColor: this.hex(palette.water),
      borderColor: 0x35566a,
    });
    this.addChild(this.grid);

    this.squero = new IsoBuilding({
      id: 'building-squero',
      gx: 2, gy: 2,
      footprintW: 3, footprintD: 3,
      height: 28,
      roofColor: 0x8a5a34,
      wallColor: 0xa79d8d,
      doorColor: 0x9e3b26,
      label: 'Squero',
      eraTint: this.hex(palette.ambient),
    });
    this.addChild(this.squero);

    this.pescheria = new IsoBuilding({
      id: 'building-pescheria',
      gx: 8, gy: 2,
      footprintW: 3, footprintD: 2,
      height: 24,
      roofColor: 0x4e7f74,
      wallColor: 0xd9c49a,
      doorColor: 0x3e6e86,
      label: 'Pescheria',
      eraTint: this.hex(palette.ambient),
    });
    this.addChild(this.pescheria);

    this.osteria = new IsoBuilding({
      id: 'building-osteria',
      gx: 2, gy: 9,
      footprintW: 3, footprintD: 2,
      height: 20,
      roofColor: 0x9e3b26,
      wallColor: 0x8a5a34,
      doorColor: 0xc8902e,
      label: 'Osteria',
      eraTint: this.hex(palette.ambient),
    });
    this.addChild(this.osteria);

    this.church = new IsoBuilding({
      id: 'building-church',
      gx: 10, gy: 9,
      footprintW: 3, footprintD: 3,
      height: 32,
      roofColor: 0x3e6e86,
      wallColor: 0xa79d8d,
      doorColor: 0x4e7f74,
      label: 'Church',
      eraTint: this.hex(palette.ambient),
    });
    this.addChild(this.church);

    this.home = new IsoBuilding({
      id: 'building-home',
      gx: 6, gy: 12,
      footprintW: 2, footprintD: 2,
      height: 20,
      roofColor: 0x8a5a34,
      wallColor: 0xd9c49a,
      doorColor: 0xe07a22,
      label: 'Home',
      eraTint: this.hex(palette.ambient),
    });
    this.addChild(this.home);

    this.boat = new IsoBoat({
      id: 'harbor-boat',
      gx: 6, gy: 6,
      condition: props.boatCondition as Record<'hull' | 'rigging' | 'sails' | 'paint' | 'gear' | 'engine', number>,
      hi: { hull: 100, rigging: 100, sails: 100, paint: 100 },
      hasEngine: false,
      scarOverlays: [],
      sailColor: 0xefe8da,
      sailPattern: 'bands_2',
      bowArt: 'dove',
      selected: true,
      onClick: props.onGoToSea,
    });
    this.addChild(this.boat);

    this.cashMeter = new IsoMeter({
      id: 'hud-cash',
      x: 20,
      y: 20,
      label: 'Cash',
      value: props.cash,
      max: 999,
      color: 0xc8902e,
      showValue: true,
      width: 140,
      height: 12,
    });
    this.addChild(this.cashMeter);

    this.cashLabel = new IsoLabel({
      id: 'hud-cash-label',
      x: 20,
      y: 8,
      text: 'Lire',
      fontSize: 12,
      fontFamily: 'Space Mono, monospace',
      fill: 0x94a3b8,
      align: 'left',
    });
    this.addChild(this.cashLabel);

    this.eraLabel = new IsoLabel({
      id: 'hud-era',
      x: -20,
      y: 20,
      text: props.era.toUpperCase(),
      fontSize: 14,
      fontFamily: 'IM Fell English, serif',
      fill: this.hex(palette.accent),
      align: 'right',
    });
    this.addChild(this.eraLabel);

    this.onUpdate = (_renderer, _deltaTime) => {
      const bob = Math.sin(Date.now() / 1500) * 2;
      this.boat.setPosition(6, 6, bob);
    };
  }

  override render(renderer: PixiIsometricRenderer, _deltaTime: number): void {
    this.clearGraphics();
    const bg = renderer.drawHUDRect(-renderer.size.width / 2 + 10, -renderer.size.height / 2 + 10, 200, 100, 0x000000, 0.6);
    const border = renderer.strokeHUDRect(-renderer.size.width / 2 + 10, -renderer.size.height / 2 + 10, 200, 100, 0x465d70, 1);
    this.trackHUD(bg);
    this.trackHUD(border);
  }

  private hex(css: string): number {
    return parseInt(css.replace('#', ''), 16);
  }

  updateCash(value: number): void {
    this.cashMeter.getProps().value = value;
    this.cashMeter.invalidate();
  }
}
