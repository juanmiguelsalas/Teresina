/**
 * SeaScreen — isometric world map with sailing boat and HUD meters.
 *
 * Complete visual redesign: animated ocean with per-tile wave shimmer,
 * sailing boat with bob/roll/yaw motion, weather-based visual overlays,
 * zone buoys, sail trim indicator, and a polished HUD panel.
 */
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import { PixiComponent, type ComponentProps } from '../components/PixiComponent';
import { IsoGrid } from '../components/PixiIsoTile';
import type { IsoTile } from '../components/PixiIsoTile';
import { IsoBoat } from '../components/PixiIsoBoat';
import { IsoMeter } from '../components/PixiIsoMeter';
import { IsoLabel } from '../components/PixiIsoLabel';
import { eraPalettes } from '../tokens/eraPalettes';
import type { EraId } from '../tokens/types';
import { Graphics, Container, Text } from 'pixi.js';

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

type EraColorKey = 'ambient' | 'ambientMid' | 'water' | 'land' | 'hull' | 'accent' | 'warning';

export class SeaScreen extends PixiComponent<SeaScreenProps> {
  private grid: IsoGrid;
  private boat: IsoBoat;
  private tensionMeter: IsoMeter;
  private staminaMeter: IsoMeter;
  private fuelMeter: IsoMeter;
  private zoneLabel: IsoLabel;
  private weatherLabel: IsoLabel;
  private returnBtn: IsoSeaButton;
  private haulBtn: IsoSeaButton;
  private trimLabel: IsoLabel;
  private waterLayer: Container;
  private buoyLayer: Container;
  private waterTime = 0;
  private tensionFlash = 0;

  constructor(props: SeaScreenProps) {
    super(props);

    const palette = eraPalettes.find((p) => p.id === props.era) ?? eraPalettes[1]!;
    const pc = palette as Record<EraColorKey, string>;

    // Layer containers
    this.waterLayer = new Container();
    this.waterLayer.name = 'water-layer';
    this.container.addChild(this.waterLayer);

    this.buoyLayer = new Container();
    this.buoyLayer.name = 'buoy-layer';
    this.container.addChild(this.buoyLayer);

    // Grid — ocean tiles
    this.grid = new IsoGrid({
      id: 'sea-grid',
      width: 20,
      height: 20,
      tileColor: this.hex(pc.water),
      borderColor: this.darken(this.hex(pc.water), 0.15),
    });
    this.addChild(this.grid);

    // Zone buoys
    this.addZoneBuoys(pc);

    // Boat at center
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
      selected: false,
    });
    this.addChild(this.boat);

    // HUD meters
    this.tensionMeter = new IsoMeter({
      id: 'hud-tension',
      x: 20,
      y: 16,
      label: 'Tension',
      value: props.tension,
      max: 10,
      color: 0x9e3b26,
      bgColor: 0x1e1b18,
      showValue: true,
      width: 150,
      height: 14,
      lowThreshold: 6,
    });
    this.addChild(this.tensionMeter);

    this.staminaMeter = new IsoMeter({
      id: 'hud-stamina',
      x: 20,
      y: 40,
      label: 'Stamina',
      value: props.stamina,
      max: 10,
      color: 0x4e7f74,
      bgColor: 0x1e1b18,
      showValue: true,
      width: 150,
      height: 14,
      lowThreshold: 3,
    });
    this.addChild(this.staminaMeter);

    this.fuelMeter = new IsoMeter({
      id: 'hud-fuel',
      x: 20,
      y: 64,
      label: 'Fuel',
      value: props.fuel,
      max: 20,
      color: 0x3e6e86,
      bgColor: 0x1e1b18,
      showValue: true,
      width: 150,
      height: 14,
      lowThreshold: 4,
    });
    this.addChild(this.fuelMeter);

    this.zoneLabel = new IsoLabel({
      id: 'hud-zone',
      x: -20,
      y: 16,
      text: props.zone.toUpperCase(),
      fontSize: 14,
      fontFamily: 'IM Fell English, serif',
      fill: this.hex(pc.accent),
      align: 'right',
    });
    this.addChild(this.zoneLabel);

    this.weatherLabel = new IsoLabel({
      id: 'hud-weather',
      x: -20,
      y: 40,
      text: props.weather,
      fontSize: 12,
      fontFamily: 'Space Mono, monospace',
      fill: 0x94a3b8,
      align: 'right',
    });
    this.addChild(this.weatherLabel);

    this.trimLabel = new IsoLabel({
      id: 'hud-trim',
      x: -20,
      y: 64,
      text: 'SAIL TRIM: FULL',
      fontSize: 10,
      fontFamily: 'Space Mono, monospace',
      fill: 0x94a3b8,
      align: 'right',
    });
    this.addChild(this.trimLabel);

    this.returnBtn = new IsoSeaButton({
      id: 'btn-return',
      x: 0,
      y: 130,
      width: 150,
      height: 40,
      label: 'Return to Port',
      color: 0x9e3b26,
      textColor: 0xefe8da,
      onClick: props.onReturn,
    });
    this.addChild(this.returnBtn);

    this.haulBtn = new IsoSeaButton({
      id: 'btn-haul',
      x: 0,
      y: 180,
      width: 150,
      height: 40,
      label: 'Haul Nets',
      color: 0x4e7f74,
      textColor: 0xefe8da,
      onClick: props.onHaul,
    });
    this.addChild(this.haulBtn);

    this.onUpdate = (_renderer, deltaTime) => {
      this.waterTime += deltaTime;
      this.tensionFlash += deltaTime;

      // Bob + roll + yaw motion
      const bob = Math.sin(this.waterTime / 900) * 4;
      const roll = Math.cos(this.waterTime / 700) * 2;
      const yaw = Math.sin(this.waterTime / 1100) * 3;
      this.boat.setPosition(10, 10, bob + roll + yaw);

      // Animate water shimmer
      this.updateWaterShimmer();

      // Update tension flash
      if (props.tension >= 8) {
        this.tensionFlash += deltaTime;
      }

      // Update buttons
      this.returnBtn.tick(deltaTime);
      this.haulBtn.tick(deltaTime);
    };
  }

  private addZoneBuoys(_pc: Record<EraColorKey, string>): void {
    const buoyColor = 0xc8902e;
    const buoyPositions = [
      { gx: 4, gy: 4 },
      { gx: 16, gy: 4 },
      { gx: 4, gy: 16 },
      { gx: 16, gy: 16 },
    ];

    buoyPositions.forEach((pos) => {
      const buoy = new Graphics();
      buoy.beginFill(buoyColor);
      buoy.drawCircle(0, -10, 6);
      buoy.endFill();
      const center = gridToScreenP(pos.gx, pos.gy, 0);
      buoy.position.set(center.sx, center.sy);
      this.track(buoy);
      this.buoyLayer.addChild(buoy);

      // Buoy rope / chain
      const chain = new Graphics();
      chain.lineStyle(1, 0x53524e, 0.5);
      chain.moveTo(0, -4);
      chain.lineTo(0, 4);
      chain.endFill();
      chain.position.set(center.sx, center.sy);
      this.buoyLayer.addChild(chain);

      // Buoy light pulse
      const light = new Graphics();
      light.beginFill(0xffd79a);
      light.drawCircle(0, -12, 2);
      light.endFill();
      light.position.set(center.sx, center.sy);
      this.track(light);
      this.buoyLayer.addChild(light);
    });
  }

  private updateWaterShimmer(): void {
    const time = this.waterTime / 1000;
    const children = this.grid.getChildren();
    children.forEach((tile, idx) => {
      const isoTile = tile as IsoTile;
      const wave = Math.sin(time + idx * 0.5 + (idx % 5) * 0.7) * 0.1 + 0.9;
      isoTile.setWaterTint(wave);
    });
  }

  override render(renderer: PixiIsometricRenderer, _deltaTime: number): void {
    this.clearGraphics();

    const props = this.getProps();

    // HUD background panel
    const pad = 16;
    const w = 240;
    const h = 190;
    const x = -renderer.size.width / 2 + pad;
    const y = -renderer.size.height / 2 + pad;

    const bg = new Graphics();
    bg.beginFill(0x000000, 0.55);
    bg.drawRoundedRect(x, y, w, h, 8);
    bg.endFill();
    this.trackHUD(bg);
    this.container.addChild(bg);

    const border = new Graphics();
    border.stroke({ width: 2, color: 0x465d70, alpha: 0.8 });
    border.drawRoundedRect(x, y, w, h, 8);
    this.trackHUD(border);
    this.container.addChild(border);

    // Tension warning flash (red overlay when tension is high)
    if (props.tension >= 8) {
      const flash = Math.abs(Math.sin(this.tensionFlash / 150)) * 0.25 + 0.1;
      const rect = new Graphics();
      rect.beginFill(0x9e3b26, flash);
      rect.drawRect(
        -renderer.size.width / 2,
        -renderer.size.height / 2,
        renderer.size.width,
        renderer.size.height,
      );
      rect.endFill();
      this.trackHUD(rect);
      this.container.addChild(rect);
    }

    // Weather overlay
    const weather = props.weather.toLowerCase();
    if (weather.includes('fog') || weather.includes('mist')) {
      const fog = new Graphics();
      fog.beginFill(0xe0e0e0, 0.15);
      fog.drawRect(
        -renderer.size.width / 2,
        -renderer.size.height / 2,
        renderer.size.width,
        renderer.size.height,
      );
      fog.endFill();
      this.trackHUD(fog);
      this.container.addChild(fog);
    }
    if (weather.includes('rain') || weather.includes('storm')) {
      const rain = new Graphics();
      rain.beginFill(0x22394a, 0.2);
      rain.drawRect(
        -renderer.size.width / 2,
        -renderer.size.height / 2,
        renderer.size.width,
        renderer.size.height,
      );
      rain.endFill();
      this.trackHUD(rain);
      this.container.addChild(rain);
    }
  }

  private hex(css: string): number {
    return parseInt(css.replace('#', ''), 16);
  }

  private darken(hex: number, amount: number): number {
    const r = Math.max(0, ((hex >> 16) & 0xff) * (1 - amount));
    const g = Math.max(0, ((hex >> 8) & 0xff) * (1 - amount));
    const b = Math.max(0, (hex & 0xff) * (1 - amount));
    return ((r << 16) | (g << 8) | b) >>> 0;
  }

  updateTension(value: number): void {
    this.tensionMeter.getProps().value = value;
    this.tensionMeter.invalidate();
  }
}

/**
 * IsoSeaButton — sea-screen CTA with glow pulse and press animation.
 */
class IsoSeaButton extends PixiComponent {
  private hovered = false;
  private pressed = false;
  private onClick?: () => void;
  private pulseTime = 0;

  constructor(props: {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    label: string;
    color: number;
    textColor: number;
    onClick: () => void;
  }) {
    super(props);
    this.onClick = props.onClick;
    this.container.eventMode = 'static';
    this.container.cursor = 'pointer';
    this.container.on('pointerdown', () => { this.pressed = true; this.invalidate(); });
    this.container.on('pointerup', () => {
      if (this.hovered) { this.pressed = false; this.invalidate(); this.onClick?.(); }
      else { this.pressed = false; this.invalidate(); }
    });
    this.container.on('pointerupoutside', () => { this.pressed = false; this.invalidate(); });
    this.container.on('pointerover', () => { this.hovered = true; this.invalidate(); });
    this.container.on('pointerout', () => { this.hovered = false; this.invalidate(); });
  }

  tick(deltaTime: number): void {
    this.pulseTime += deltaTime;
    this.invalidate();
  }

  override render(_renderer: PixiIsometricRenderer, _deltaTime: number): void {
    const props = this.getProps() as {
      x: number; y: number; width: number; height: number;
      label: string; color: number; textColor: number;
    };

    const { x, y, width, height, label, color, textColor } = props;

    this.clearGraphics();

    const pulse = Math.sin(this.pulseTime / 600) * 0.15 + 0.85;
    const active = this.hovered || this.pressed;
    const barColor = active ? 0xe07a22 : color;
    const borderColor = active ? 0xffd79a : 0x465d70;

    // Outer glow pulse
    const glow = new Graphics();
    glow.lineStyle(2, 0xc8902e, pulse * 0.6);
    glow.drawRoundedRect(-width / 2 - 4, -height / 2 - 4, width + 8, height + 8, 10);
    glow.endFill();
    this.track(glow);
    this.container.addChild(glow);

    // Button body
    const bg = new Graphics();
    bg.beginFill(barColor);
    bg.drawRoundedRect(-width / 2, -height / 2, width, height, 8);
    bg.endFill();
    this.track(bg);
    this.container.addChild(bg);

    // Border
    const border = new Graphics();
    border.stroke({ width: active ? 3 : 2, color: borderColor, alpha: 1 });
    border.drawRoundedRect(-width / 2, -height / 2, width, height, 8);
    this.track(border);
    this.container.addChild(border);

    // Inner highlight
    if (active) {
      const hl = new Graphics();
      hl.beginFill(0xffffff, 0.15);
      hl.drawRoundedRect(-width / 2 + 2, -height / 2 + 2, width - 4, 4, 2);
      hl.endFill();
      this.track(hl);
      this.container.addChild(hl);
    }

    // Label
    const labelText = new Text({
      text: label,
      style: {
        fontSize: 14,
        fontFamily: 'IM Fell English, serif',
        fill: textColor,
        fontWeight: 'bold',
      },
    });
    labelText.anchor.set(0.5, 0.5);
    labelText.position.set(0, active ? 1 : 0);
    this.track(labelText);
    this.container.addChild(labelText);

    this.container.position.set(x, y);
    this.state.x = x;
    this.state.y = y;
  }

  override unmount(): void {
    this.container.off('pointerdown');
    this.container.off('pointerup');
    this.container.off('pointerupoutside');
    this.container.off('pointerover');
    this.container.off('pointerout');
    super.unmount();
  }
}

function gridToScreenP(gx: number, gy: number, z = 0): { sx: number; sy: number } {
  const sx = (gx - gy) * 32;
  const sy = (gx + gy) * 16 - z;
  return { sx, sy };
}
