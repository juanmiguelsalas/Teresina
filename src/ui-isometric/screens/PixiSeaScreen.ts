/**
 * SeaScreen — isometric world map with sailing boat and HUD meters.
 */
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import { PixiComponent, type ComponentProps } from '../components/PixiComponent';
import { IsoGrid } from '../components/PixiIsoTile';
import { IsoBoat } from '../components/PixiIsoBoat';
import { IsoLabel } from '../components/PixiIsoLabel';
import { IsoMeter } from '../components/PixiIsoMeter';
import { IsoButton } from '../components/PixiIsoButton';
import { eraPalettes } from '../tokens/eraPalettes';
import type { EraId } from '../tokens/types';

export interface SeaScreenProps extends ComponentProps {
  era: EraId;
  zone: string;
  tension: number;
  stamina: number;
  fuel: number;
  boatCondition: Record<string, number>;
  weather: string;
  onReturn: () => void;
  onHaul: () => void;
  onMoveZone: (zone: string) => void;
  onSailTrim: (trim: string) => void;
}

export class SeaScreen extends PixiComponent<SeaScreenProps> {
  private grid: IsoGrid;
  private boat: IsoBoat;
  private tensionMeter: IsoMeter;
  private staminaMeter: IsoMeter;
  private fuelMeter: IsoMeter;
  private zoneLabel: IsoLabel;
  private weatherLabel: IsoLabel;
  private returnBtn: IsoButton;
  private haulBtn: IsoButton;

  constructor(props: SeaScreenProps) {
    super(props);

    const palette = eraPalettes.find((p) => p.id === props.era) ?? eraPalettes[1]!;

    this.grid = new IsoGrid({
      id: 'sea-grid',
      width: 20,
      height: 20,
      tileColor: this.hex(palette.water),
      borderColor: 0x35566a,
    });
    this.addChild(this.grid);

    this.boat = new IsoBoat({
      id: 'sea-boat',
      gx: 10, gy: 10,
      condition: props.boatCondition as Record<'hull' | 'rigging' | 'sails' | 'paint' | 'gear' | 'engine', number>,
      hi: { hull: 100, rigging: 100, sails: 100, paint: 100 },
      hasEngine: false,
      scarOverlays: [],
      sailColor: 0xefe8da,
      sailPattern: 'bands_2',
      bowArt: 'dove',
      selected: true,
    });
    this.addChild(this.boat);

    this.tensionMeter = new IsoMeter({
      id: 'hud-tension',
      x: 20,
      y: 20,
      label: 'Tension',
      value: props.tension,
      max: 10,
      color: 0x9e3b26,
      lowThreshold: 6,
      width: 140,
      height: 12,
    });
    this.addChild(this.tensionMeter);

    this.staminaMeter = new IsoMeter({
      id: 'hud-stamina',
      x: 20,
      y: 44,
      label: 'Stamina',
      value: props.stamina,
      max: 10,
      color: 0x4e7f74,
      width: 140,
      height: 12,
    });
    this.addChild(this.staminaMeter);

    this.fuelMeter = new IsoMeter({
      id: 'hud-fuel',
      x: 20,
      y: 68,
      label: 'Fuel',
      value: props.fuel,
      max: 20,
      color: 0x3e6e86,
      width: 140,
      height: 12,
    });
    this.addChild(this.fuelMeter);

    this.zoneLabel = new IsoLabel({
      id: 'hud-zone',
      x: -20,
      y: 20,
      text: props.zone.toUpperCase(),
      fontSize: 14,
      fontFamily: 'IM Fell English, serif',
      fill: this.hex(palette.accent),
      align: 'right',
    });
    this.addChild(this.zoneLabel);

    this.weatherLabel = new IsoLabel({
      id: 'hud-weather',
      x: -20,
      y: 44,
      text: props.weather,
      fontSize: 12,
      fontFamily: 'Space Mono, monospace',
      fill: 0x94a3b8,
      align: 'right',
    });
    this.addChild(this.weatherLabel);

    this.returnBtn = new IsoButton({
      id: 'btn-return',
      x: 0,
      y: 140,
      width: 140,
      height: 40,
      label: 'Return to Port',
      color: 0x9e3b26,
      textColor: 0xefe8da,
      onClick: props.onReturn,
    });
    this.addChild(this.returnBtn);

    this.haulBtn = new IsoButton({
      id: 'btn-haul',
      x: 0,
      y: 190,
      width: 140,
      height: 40,
      label: 'Haul Nets',
      color: 0x4e7f74,
      textColor: 0xefe8da,
      onClick: props.onHaul,
    });
    this.addChild(this.haulBtn);

    this.onUpdate = (_renderer, _deltaTime) => {
      const bob = Math.sin(Date.now() / 1000) * 4;
      const roll = Math.cos(Date.now() / 800) * 2;
      this.boat.setPosition(10, 10, bob + roll);
    };
  }

  override render(renderer: PixiIsometricRenderer, _deltaTime: number): void {
    this.clearGraphics();
    if (this.getProps().tension >= 8) {
      const flash = Math.sin(Date.now() / 100) > 0.5 ? 0.3 : 0.1;
      const rect = renderer.drawHUDRect(
        -renderer.size.width / 2,
        -renderer.size.height / 2,
        renderer.size.width,
        renderer.size.height,
        0xffffff,
        flash
      );
      this.trackHUD(rect);
    }
  }

  private hex(css: string): number {
    return parseInt(css.replace('#', ''), 16);
  }

  updateTension(value: number): void {
    this.tensionMeter.getProps().value = value;
    this.tensionMeter.invalidate();
  }
}
