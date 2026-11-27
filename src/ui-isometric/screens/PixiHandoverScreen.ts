/**
 * HandoverScreen — era transition summary.
 */
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import { PixiComponent, type ComponentProps } from '../components/PixiComponent';
import { IsoLabel } from '../components/PixiIsoLabel';
import { IsoButton } from '../components/PixiIsoButton';
import type { EraId } from '../tokens/types';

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

export class HandoverScreen extends PixiComponent<HandoverScreenProps> {
  private continueBtn: IsoButton;

  constructor(props: HandoverScreenProps) {
    super(props);

    const { record } = props;

    const eraLabel = new IsoLabel({
      id: 'handover-era',
      x: 0,
      y: -80,
      text: `${record.from.toUpperCase()} → ${record.to.toUpperCase()}`,
      fontSize: 24,
      fontFamily: 'IM Fell English, serif',
      fill: 0xc8902e,
      align: 'center',
    });
    this.addChild(eraLabel);

    const knowLabel = new IsoLabel({
      id: 'handover-know',
      x: 0,
      y: -30,
      text: `Knowledge taught: ${record.knowledgePassed.join(', ') || 'none'}`,
      fontSize: 14,
      fontFamily: 'EB Garamond, serif',
      fill: 0xefe8da,
      align: 'center',
    });
    this.addChild(knowLabel);

    const recLabel = new IsoLabel({
      id: 'handover-rec',
      x: 0,
      y: 0,
      text: `Recognition: ${record.recognitionBefore} → ${record.recognitionAfter}`,
      fontSize: 14,
      fontFamily: 'EB Garamond, serif',
      fill: 0xefe8da,
      align: 'center',
    });
    this.addChild(recLabel);

    const debtLabel = new IsoLabel({
      id: 'handover-debt',
      x: 0,
      y: 30,
      text: `Debt inherited: ${record.inheritedNotes} notes, ${record.inheritedDebt} lire`,
      fontSize: 14,
      fontFamily: 'EB Garamond, serif',
      fill: 0x9e3b26,
      align: 'center',
    });
    this.addChild(debtLabel);

    if (record.prejudiceApplied) {
      const prejLabel = new IsoLabel({
        id: 'handover-prej',
        x: 0,
        y: 60,
        text: 'The fleet still holds its prejudice.',
        fontSize: 12,
        fontFamily: 'Space Mono, monospace',
        fill: 0xd2362a,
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
      color: 0x4e7f74,
      textColor: 0xefe8da,
      onClick: props.onContinue,
    });
    this.addChild(this.continueBtn);
  }

  override render(renderer: PixiIsometricRenderer, _deltaTime: number): void {
    this.clearGraphics();
    const w = renderer.size.width;
    const h = renderer.size.height;
    const bg = renderer.drawHUDRect(-w / 2, -h / 2, w, h, 0x1e1b18);
    const vignette = renderer.drawHUDRect(-w / 2 + 60, -h / 2 + 60, w - 120, h - 120, 0x000000, 0.3);
    const border = renderer.strokeHUDRect(-w / 2 + 60, -h / 2 + 60, w - 120, h - 120, 0xc8902e, 1);
    this.trackHUD(bg);
    this.trackHUD(vignette);
    this.trackHUD(border);
  }
}
