/**
 * Squero Workshop Log subcomponent.
 * Registry of past works and navigation links.
 */

import {
  Button,
  ButtonVariant,
  ButtonWidth,
  Card,
  CardTone,
  Chip,
  ChipTone,
} from '../../components/kit.js'

export interface SqueroWorkshopLogProps {
  selectedIntervention: string | null
  onOpenSailEditor: () => void
  onOpenNavalLab: () => void
  onReturnHarbor: () => void
}

interface LogEntry {
  date: string
  place: string
  text: string
}

const LOG_ENTRIES: LogEntry[] = [
  {
    date: 'Ottobre 1952',
    place: 'Squero Bellaria',
    text: "Ispezione periodica: calafatura a caldo della linea di galleggiamento. Pece d'Istria e stoppa.",
  },
  {
    date: 'Aprile 1948',
    place: 'Varo Murano',
    text: 'Consegna del Bragozzo Teresina a Bepi Scarpa. Moneta votiva da 10 Lire incastonata sotto il madiere prodiero.',
  },
]

export function SqueroWorkshopLog({
  selectedIntervention,
  onOpenSailEditor,
  onOpenNavalLab,
  onReturnHarbor,
}: SqueroWorkshopLogProps): JSX.Element {
  return (
    <Card className="stack">
      <div className="row">
        <h3 className="section-heading flex-1">Registro Lavori Squero</h3>
        <span className="muted">1948 - 1952</span>
      </div>

      {selectedIntervention && (
        <Chip tone={ChipTone.Teal} icon="check_circle">
          {selectedIntervention}
        </Chip>
      )}

      <div className="stack">
        {LOG_ENTRIES.map((entry) => (
          <Card key={entry.date} tone={CardTone.Inset} className="stack !gap-space-xs">
            <div className="row">
              <span className="kicker">{entry.date}</span>
              <span className="section-label">{entry.place}</span>
            </div>
            <p className="text-sm">{entry.text}</p>
          </Card>
        ))}
      </div>

      <div className="stack !gap-space-sm">
        <Button
          variant={ButtonVariant.Secondary}
          width={ButtonWidth.Block}
          icon="palette"
          onClick={onOpenSailEditor}
        >
          Personalizza Araldica Vele
        </Button>
        <Button
          variant={ButtonVariant.Secondary}
          width={ButtonWidth.Block}
          icon="science"
          onClick={onOpenNavalLab}
        >
          Laboratorio Navale
        </Button>
        <Button width={ButtonWidth.Block} icon="anchor" onClick={onReturnHarbor}>
          Torna al Porto Canale
        </Button>
      </div>
    </Card>
  )
}
