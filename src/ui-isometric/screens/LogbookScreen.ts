import { Screen } from './Screen';
import type { IsometricRenderer } from '../rendering/IsometricRenderer';
import { IsoLabel } from '../components/IsoLabel';
import { IsoButton } from '../components/IsoButton';
import type { EraId } from '../tokens/types';
import type { ComponentProps } from '../components/UIComponent';

export interface LogEntry {
  id: string;
  owner: string;
  date: string;
  text: string;
  importance: 1 | 2 | 3;
}

export interface LogbookScreenProps extends ComponentProps {
  era: EraId;
  entries: LogEntry[];
  scars: Array<{ id: string; component: string; severity: string; date: string }>;
  onClose: () => void;
}

export class LogbookScreen extends Screen<LogbookScreenProps> {
  private closeBtn: IsoButton;

  constructor(props: LogbookScreenProps) {
    super(props);

    this.closeBtn = new IsoButton({
      id: 'btn-close',
      x: 0,
      y: -140,
      width: 140,
      height: 40,
      label: 'Close Logbook',
      color: '#9E3B26',
      textColor: '#EFE8DA',
      onClick: props.onClose,
    });
    this.addChild(this.closeBtn);

    const yStart = -80;
    props.entries.forEach((entry, i) => {
      const label = new IsoLabel({
        id: `log-entry-${i}`,
        x: -160,
        y: yStart + i * 24,
        text: `[${entry.owner}] ${entry.text}`,
        font: '12px "EB Garamond", serif',
        color: entry.importance === 3 ? '#C8902E' : '#EFE8DA',
        align: 'left',
      });
      this.addChild(label);
    });

    if (props.scars.length > 0) {
      const scarLabel = new IsoLabel({
        id: 'log-scar-header',
        x: -160,
        y: yStart + props.entries.length * 24 + 20,
        text: 'Scars on the Hull:',
        font: 'bold 12px "IM Fell English", serif',
        color: '#9E3B26',
        align: 'left',
      });
      this.addChild(scarLabel);

      props.scars.forEach((scar, i) => {
        const scarLabel = new IsoLabel({
          id: `log-scar-${i}`,
          x: -160,
          y: yStart + props.entries.length * 24 + 36 + i * 20,
          text: `${scar.component} — ${scar.severity} (${scar.date})`,
          font: '11px "Space Mono", monospace',
          color: '#94A3B8',
          align: 'left',
        });
        this.addChild(scarLabel);
      });
    }
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const { width, height } = renderer.getSize();
    renderer.fillRect(-width / 2 + 40, -height / 2 + 40, width - 80, height - 80, '#EFE8DA');
    renderer.strokeRect(-width / 2 + 40, -height / 2 + 40, width - 80, height - 80, '#8A5A34', 2);
  }
}
