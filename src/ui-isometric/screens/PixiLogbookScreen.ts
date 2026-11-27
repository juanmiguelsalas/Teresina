/**
 * LogbookScreen — family logbook entries per era.
 */
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer';
import { PixiComponent, type ComponentProps } from '../components/PixiComponent';
import { IsoLabel } from '../components/PixiIsoLabel';
import { IsoButton } from '../components/PixiIsoButton';
import type { EraId } from '../tokens/types';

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

export class LogbookScreen extends PixiComponent<LogbookScreenProps> {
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
      color: 0x9e3b26,
      textColor: 0xefe8da,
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
        fontSize: 12,
        fontFamily: 'EB Garamond, serif',
        fill: entry.importance === 3 ? 0xc8902e : 0xefe8da,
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
        fontSize: 12,
        fontFamily: 'IM Fell English, serif',
        fill: 0x9e3b26,
        align: 'left',
      });
      this.addChild(scarLabel);

      props.scars.forEach((scar, i) => {
        const scarLabel = new IsoLabel({
          id: `log-scar-${i}`,
          x: -160,
          y: yStart + props.entries.length * 24 + 36 + i * 20,
          text: `${scar.component} — ${scar.severity} (${scar.date})`,
          fontSize: 11,
          fontFamily: 'Space Mono, monospace',
          fill: 0x94a3b8,
          align: 'left',
        });
        this.addChild(scarLabel);
      });
    }
  }

  override render(renderer: PixiIsometricRenderer, _deltaTime: number): void {
    this.clearGraphics();
    const w = renderer.size.width;
    const h = renderer.size.height;
    const bg = renderer.drawHUDRect(-w / 2 + 40, -h / 2 + 40, w - 80, h - 80, 0xefe8da);
    const border = renderer.strokeHUDRect(-w / 2 + 40, -h / 2 + 40, w - 80, h - 80, 0x8a5a34, 2);
    this.trackHUD(bg);
    this.trackHUD(border);
  }
}
