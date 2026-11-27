/**
 * TitleScreen — opening screen with isometric boat diorama and "New Voyage"
 * button.
 */
import { PixiComponent } from '../components/PixiComponent';
import { IsoGrid } from '../components/PixiIsoTile';
import { IsoBoat } from '../components/PixiIsoBoat';
import { IsoButton } from '../components/PixiIsoButton';
import { IsoLabel } from '../components/PixiIsoLabel';
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';

export class TitleScreen extends PixiComponent {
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
      tileColor: 0x22394a,
      borderColor: 0x35566a,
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
      sailColor: 0xefe8da,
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
      color: 0xc8902e,
      textColor: 0x1e1b18,
    });
    this.addChild(this.startBtn);

    this.titleLabel = new IsoLabel({
      id: 'title-label',
      x: 0,
      y: -60,
      text: 'TERESINA',
      fontSize: 34,
      fontFamily: 'IM Fell English, serif',
      fill: 0xc8902e,
      align: 'center',
    });
    this.addChild(this.titleLabel);

    this.subtitleLabel = new IsoLabel({
      id: 'title-subtitle',
      x: 0,
      y: -20,
      text: 'Five owners. Fifty-five years. One boat.',
      fontSize: 16,
      fontFamily: 'EB Garamond, serif',
      fill: 0xefe8da,
      align: 'center',
    });
    this.addChild(this.subtitleLabel);

    this.onUpdate = (_renderer, _deltaTime) => {
      const bob = Math.sin(Date.now() / 2000) * 3;
      this.boat.setPosition(6, 6, bob);
    };
  }

  override render(renderer: PixiIsometricRenderer, _deltaTime: number): void {
    this.clearGraphics();
    const shadow = renderer.drawHUDText(
      'TERESINA',
      0,
      -58,
      { fontSize: 34, fontFamily: 'IM Fell English, serif', fill: 0x000000, align: 'center', anchorX: 0.5, anchorY: 0.5 }
    );
    this.trackHUD(shadow);
  }

  onStart?: () => void;
}
