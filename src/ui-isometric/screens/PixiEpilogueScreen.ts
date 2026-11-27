/**
 * EpilogueScreen — boat restoration in museum workshop.
 */
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import { PixiComponent, type ComponentProps } from '../components/PixiComponent';
import { IsoBoat } from '../components/PixiIsoBoat';
import { IsoLabel } from '../components/PixiIsoLabel';
import { IsoButton } from '../components/PixiIsoButton';

export interface EpiloguePart {
  id: string;
  name: string;
  option: 'conserve' | 'traditional' | 'faithful' | 'modern';
}

export interface EpilogueScreenProps extends ComponentProps {
  parts: EpiloguePart[];
  memories: [string, string, string];
  honest: boolean;
  onFinish: (assignments: Record<string, string>, honest: boolean) => void;
}

export class EpilogueScreen extends PixiComponent<EpilogueScreenProps> {
  private boat: IsoBoat;
  private partAssignments: Record<string, string> = {};
  private finishBtn: IsoButton;
  private honestBtn: IsoButton;
  private honest: boolean;

  constructor(props: EpilogueScreenProps) {
    super(props);
    this.honest = props.honest;

    this.boat = new IsoBoat({
      id: 'epilogue-boat',
      gx: 6, gy: 6,
      condition: { hull: 100, rigging: 100, sails: 100, paint: 100, gear: 100, engine: 100 },
      hi: { hull: 100, rigging: 100, sails: 100, paint: 100 },
      hasEngine: true,
      scarOverlays: [],
      sailColor: 0xefe8da,
      sailPattern: 'bands_2',
      bowArt: 'dove',
      selected: true,
    });
    this.addChild(this.boat);

    const yStart = -60;
    props.parts.forEach((part, i) => {
      const label = new IsoLabel({
        id: `epi-part-${part.id}`,
        x: -140,
        y: yStart + i * 26,
        text: part.name,
        fontSize: 12,
        fontFamily: 'EB Garamond, serif',
        fill: 0xefe8da,
        align: 'left',
      });
      this.addChild(label);

      const optionLabel = new IsoLabel({
        id: `epi-option-${part.id}`,
        x: 0,
        y: yStart + i * 26,
        text: part.option.toUpperCase(),
        fontSize: 10,
        fontFamily: 'Space Mono, monospace',
        fill: 0xc8902e,
        align: 'center',
      });
      this.addChild(optionLabel);
      this.partAssignments[part.id] = part.option;
    });

    const honestLabel = new IsoLabel({
      id: 'epi-honest-label',
      x: -140,
      y: yStart + props.parts.length * 26 + 20,
      text: 'Honest account:',
      fontSize: 12,
      fontFamily: 'EB Garamond, serif',
      fill: 0x94a3b8,
      align: 'left',
    });
    this.addChild(honestLabel);

    this.honestBtn = new IsoButton({
      id: 'btn-honest',
      x: 0,
      y: yStart + props.parts.length * 26 + 16,
      width: 100,
      height: 32,
      label: this.honest ? 'Honest' : 'Romantic',
      color: this.honest ? 0x4e7f74 : 0x1e1b18,
      textColor: 0xefe8da,
      onClick: () => {
        this.honest = !this.honest;
        this.honestBtn.getProps().label = this.honest ? 'Honest' : 'Romantic';
        this.honestBtn.getProps().color = this.honest ? 0x4e7f74 : 0x1e1b18;
        this.honestBtn.invalidate();
      },
    });
    this.addChild(this.honestBtn);

    this.finishBtn = new IsoButton({
      id: 'btn-finish',
      x: 0,
      y: yStart + props.parts.length * 26 + 70,
      width: 160,
      height: 44,
      label: 'Complete Restoration',
      color: 0x4e7f74,
      textColor: 0xefe8da,
      onClick: () => props.onFinish(this.partAssignments, this.honest),
    });
    this.addChild(this.finishBtn);
  }

  override render(renderer: PixiIsometricRenderer, _deltaTime: number): void {
    this.clearGraphics();
    const w = renderer.size.width;
    const h = renderer.size.height;
    const bg = renderer.drawHUDRect(-w / 2, -h / 2, w, h, 0xefe8da);
    const light = renderer.drawHUDRect(-w / 2 + 40, -h / 2 + 40, w - 80, h - 80, 0xffffff, 0.4);
    const border = renderer.strokeHUDRect(-w / 2 + 40, -h / 2 + 40, w - 80, h - 80, 0x8a5a34, 2);
    this.trackHUD(bg);
    this.trackHUD(light);
    this.trackHUD(border);
  }
}
