import { Screen } from './Screen';
import type { IsometricRenderer } from '../rendering/IsometricRenderer';
import { IsoLabel } from '../components/IsoLabel';
import { IsoButton } from '../components/IsoButton';
import type { EraId } from '../tokens/types';
import type { ComponentProps } from '../components/UIComponent';

export interface HandoverRecord {
  from: EraId;
  to: EraId;
  knowledgePassed: string[];
  knowledgeQuota: number;
  recognitionBefore: number;
  recognitionAfter: number;
  prejudiceApplied: boolean;
  inheritedNotes: number;
  inheritedDebt: number;
}

export interface HandoverScreenProps extends ComponentProps {
  record: HandoverRecord;
  onContinue: () => void;
}

export class HandoverScreen extends Screen<HandoverScreenProps> {
  private continueBtn: IsoButton;

  constructor(props: HandoverScreenProps) {
    super(props);

    const { record } = props;

    const eraLabel = new IsoLabel({
      id: 'handover-era',
      x: 0,
      y: -80,
      text: `${record.from.toUpperCase()} → ${record.to.toUpperCase()}`,
      font: 'bold 24px "IM Fell English", serif',
      color: '#C8902E',
      align: 'center',
    });
    this.addChild(eraLabel);

    const knowLabel = new IsoLabel({
      id: 'handover-know',
      x: 0,
      y: -30,
      text: `Knowledge taught: ${record.knowledgePassed.join(', ') || 'none'}`,
      font: '14px "EB Garamond", serif',
      color: '#EFE8DA',
      align: 'center',
    });
    this.addChild(knowLabel);

    const recLabel = new IsoLabel({
      id: 'handover-rec',
      x: 0,
      y: 0,
      text: `Recognition: ${record.recognitionBefore} → ${record.recognitionAfter}`,
      font: '14px "EB Garamond", serif',
      color: '#EFE8DA',
      align: 'center',
    });
    this.addChild(recLabel);

    const debtLabel = new IsoLabel({
      id: 'handover-debt',
      x: 0,
      y: 30,
      text: `Debt inherited: ${record.inheritedNotes} notes, ${record.inheritedDebt} lire`,
      font: '14px "EB Garamond", serif',
      color: '#9E3B26',
      align: 'center',
    });
    this.addChild(debtLabel);

    if (record.prejudiceApplied) {
      const prejLabel = new IsoLabel({
        id: 'handover-prej',
        x: 0,
        y: 60,
        text: 'The fleet still holds its prejudice.',
        font: '12px "Space Mono", monospace',
        color: '#D2362A',
        align: 'center',
      });
      this.addChild(prejLabel);
    }

    this.continueBtn = new IsoButton({
      id: 'btn-continue',
      x: 0,
      y: 110,
      width: 160,
      height: 44,
      label: 'Continue',
      color: '#4E7F74',
      textColor: '#EFE8DA',
      onClick: props.onContinue,
    });
    this.addChild(this.continueBtn);
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const { width, height } = renderer.getSize();
    renderer.fillRect(-width / 2, -height / 2, width, height, '#1E1B18');
    renderer.fillRect(-width / 2 + 60, -height / 2 + 60, width - 120, height - 120, '#00000044');
    renderer.strokeRect(-width / 2 + 60, -height / 2 + 60, width - 120, height - 120, '#C8902E', 1);
  }
}
