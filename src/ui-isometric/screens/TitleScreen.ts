import { Screen } from './Screen';
import type { IsometricRenderer } from '../rendering/IsometricRenderer';
import { IsoGrid } from '../components/IsoTile';
import { IsoBoat } from '../components/IsoBoat';
import { IsoButton } from '../components/IsoButton';
import { IsoLabel } from '../components/IsoLabel';

export class TitleScreen extends Screen {
  private startBtn: IsoButton;
  private boat: IsoBoat;
  private grid: IsoGrid;
  private titleLabel: IsoLabel;
  private subtitleLabel: IsoLabel;

  constructor() {
    super({ id: 'title-screen', x: 0, y: 0, z: 0 });

    this.grid = new IsoGrid({
      id: 'title-grid',
      width: 12,
      height: 12,
      tileColor: '#22394A',
      borderColor: '#35566A',
    });
    this.addChild(this.grid);

    this.boat = new IsoBoat({
      id: 'title-boat',
      gx: 6,
      gy: 6,
      condition: { hull: 100, rigging: 100, sails: 100, paint: 100, gear: 90, engine: 100 },
      hi: { hull: 100, rigging: 100, sails: 100, paint: 100 },
      hasEngine: false,
      scarOverlays: [],
      sailColor: '#EFE8DA',
      sailPattern: 'bands_2',
      bowArt: 'dove',
      selected: true,
    });
    this.addChild(this.boat);

    this.startBtn = new IsoButton({
      id: 'title-start',
      x: 0,
      y: 120,
      width: 160,
      height: 44,
      label: 'New Voyage',
      color: '#C8902E',
      textColor: '#1E1B18',
    });
    this.addChild(this.startBtn);

    this.titleLabel = new IsoLabel({
      id: 'title-label',
      x: 0,
      y: -60,
      text: 'TERESINA',
      font: 'bold 34px "IM Fell English", serif',
      color: '#C8902E',
      align: 'center',
    });
    this.addChild(this.titleLabel);

    this.subtitleLabel = new IsoLabel({
      id: 'title-subtitle',
      x: 0,
      y: -20,
      text: 'Five owners. Fifty-five years. One boat.',
      font: '16px "EB Garamond", serif',
      color: '#EFE8DA',
      align: 'center',
    });
    this.addChild(this.subtitleLabel);

    this.onUpdate = (_deltaTime) => {
      const bob = Math.sin(Date.now() / 2000) * 3;
      this.boat.setPosition(6, 6, bob);
    };
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const { width, height } = renderer.getSize();
    renderer.fillRect(-width / 2, -height / 2, width, height, '#1E1B18');
    renderer.drawText('TERESINA', 0, -62, 0, {
      font: 'bold 34px "IM Fell English", serif',
      fillStyle: '#00000088',
      textAlign: 'center',
      textBaseline: 'middle',
      offsetX: 2,
      offsetY: 2,
    });
  }

  onStart?: () => void;
}
