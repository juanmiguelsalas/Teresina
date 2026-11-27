import { Screen } from './Screen';
import type { IsometricRenderer } from '../rendering/IsometricRenderer';
import { IsoBoat } from '../components/IsoBoat';
import { IsoLabel } from '../components/IsoLabel';
import { IsoButton } from '../components/IsoButton';
import type { ComponentProps } from '../components/UIComponent';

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

export class EpilogueScreen extends Screen<EpilogueScreenProps> {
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
      sailColor: '#EFE8DA',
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
        font: '12px "EB Garamond", serif',
        color: '#EFE8DA',
        align: 'left',
      });
      this.addChild(label);

      const optionLabel = new IsoLabel({
        id: `epi-option-${part.id}`,
        x: 0,
        y: yStart + i * 26,
        text: part.option.toUpperCase(),
        font: '10px "Space Mono", monospace',
        color: '#C8902E',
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
      font: '12px "EB Garamond", serif',
      color: '#94A3B8',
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
      color: this.honest ? '#4E7F74' : '#1E1B18',
      textColor: '#EFE8DA',
      onClick: () => {
        this.honest = !this.honest;
        this.honestBtn.getProps().label = this.honest ? 'Honest' : 'Romantic';
        this.honestBtn.getProps().color = this.honest ? '#4E7F74' : '#1E1B18';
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
      color: '#4E7F74',
      textColor: '#EFE8DA',
      onClick: () => props.onFinish(this.partAssignments, this.honest),
    });
    this.addChild(this.finishBtn);
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const { width, height } = renderer.getSize();
    renderer.fillRect(-width / 2, -height / 2, width, height, '#EFE8DA');
    renderer.fillRect(-width / 2 + 40, -height / 2 + 40, width - 80, height - 80, '#FFFFFF66');
    renderer.strokeRect(-width / 2 + 40, -height / 2 + 40, width - 80, height - 80, '#8A5A34', 2);
  }
}
