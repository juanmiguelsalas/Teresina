import { Screen } from './Screen';
import type { IsometricRenderer } from '../rendering/IsometricRenderer';
import { IsoGrid } from '../components/IsoTile';
import { IsoBoat } from '../components/IsoBoat';
import { IsoLabel } from '../components/IsoLabel';
import { IsoMeter } from '../components/IsoMeter';
import { IsoButton } from '../components/IsoButton';
import { eraPalettes } from '../tokens/eraPalettes';
import type { EraId, EraPalette } from '../tokens/types';
import type { ComponentProps } from '../components/UIComponent';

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

export class SeaScreen extends Screen<SeaScreenProps> {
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

    const palette: EraPalette =
      eraPalettes.find((p) => p.id === props.era) ?? eraPalettes[1]!;

    this.grid = new IsoGrid({
      id: 'sea-grid',
      width: 20,
      height: 20,
      tileColor: palette.water,
      borderColor: '#35566A',
    });
    this.addChild(this.grid);

    this.boat = new IsoBoat({
      id: 'sea-boat',
      gx: 10, gy: 10,
      condition: props.boatCondition as Record<'hull' | 'rigging' | 'sails' | 'paint' | 'gear' | 'engine', number>,
      hi: { hull: 100, rigging: 100, sails: 100, paint: 100 },
      hasEngine: false,
      scarOverlays: [],
      sailColor: '#EFE8DA',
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
      color: '#9E3B26',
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
      color: '#4E7F74',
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
      color: '#3E6E86',
      width: 140,
      height: 12,
    });
    this.addChild(this.fuelMeter);

    this.zoneLabel = new IsoLabel({
      id: 'hud-zone',
      x: -20,
      y: 20,
      text: props.zone.toUpperCase(),
      font: 'bold 14px "IM Fell English", serif',
      color: palette.accent,
      align: 'right',
    });
    this.addChild(this.zoneLabel);

    this.weatherLabel = new IsoLabel({
      id: 'hud-weather',
      x: -20,
      y: 44,
      text: props.weather,
      font: '12px "Space Mono", monospace',
      color: '#94A3B8',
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
      color: '#9E3B26',
      textColor: '#EFE8DA',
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
      color: '#4E7F74',
      textColor: '#EFE8DA',
      onClick: props.onHaul,
    });
    this.addChild(this.haulBtn);

    this.onUpdate = (_deltaTime) => {
      const bob = Math.sin(Date.now() / 1000) * 4;
      const roll = Math.cos(Date.now() / 800) * 2;
      this.boat.setPosition(10, 10, bob + roll);
    };
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const { width, height } = renderer.getSize();
    renderer.fillRect(-width / 2, -height / 2, width, height, '#1B2F3D');

    if (this.getProps().tension >= 8) {
      const flash = Math.sin(Date.now() / 100) > 0.5 ? 0.3 : 0.1;
      const hex = Math.floor(flash * 255).toString(16).padStart(2, '0');
      renderer.fillRect(-width / 2, -height / 2, width, height, `#FFFFFF${hex}`);
    }
  }

  updateTension(value: number): void {
    this.tensionMeter.getProps().value = value;
    this.tensionMeter.invalidate();
  }
}
