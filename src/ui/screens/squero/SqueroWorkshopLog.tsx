/**
 * Squero Workshop Log subcomponent.
 * Dynamic registry of past works, squero credit line, and navigation links.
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
import { useGameStore } from '../../../app/store.js'
import { creditLimitFor, squeroCreditAvailable } from '../../../core/squero.js'

export interface SqueroWorkshopLogProps {
  selectedIntervention: string | null
  onOpenSailEditor: () => void
  onOpenNavalLab: () => void
  onReturnHarbor: () => void
}

export function SqueroWorkshopLog({
  selectedIntervention,
  onOpenSailEditor,
  onOpenNavalLab,
  onReturnHarbor,
}: SqueroWorkshopLogProps): JSX.Element {
  const game = useGameStore((s) => s.game)
  const workshopLog = useGameStore((s) => s.workshopLog)

  const creditAvail = squeroCreditAvailable(game)
  const totalLimit = creditLimitFor(game)
  const squeroNotesTotal = game.notes
    .filter((n) => n.creditor === 'squero')
    .reduce((sum, n) => sum + n.amount, 0)

  const squeroRep = game.reputation.squero ?? 50
  const repStatus =
    squeroRep >= 70 ? 'Prioritario (-1 gg)' : squeroRep <= 30 ? 'Diffidato (+1 gg)' : 'Ordinario'

  return (
    <Card className="stack">
      <div className="row items-center justify-between">
        <h3 className="section-heading flex-1">Registro Lavori Squero</h3>
        <span className="muted">{game.date.year}</span>
      </div>

      {selectedIntervention && (
        <Chip tone={ChipTone.Teal} icon="check_circle">
          {selectedIntervention}
        </Chip>
      )}

      {/* Squero credit and relationship ledger */}
      <Card tone={CardTone.Inset} className="stack !gap-space-xs text-xs">
        <div className="row justify-between">
          <span className="muted">Fido di Bottega:</span>
          <strong>
            {creditAvail} / {totalLimit} Monete
          </strong>
        </div>
        <div className="row justify-between">
          <span className="muted">Debito Cambiali Squero:</span>
          <span className={squeroNotesTotal > 0 ? 'text-error font-bold' : 'text-on-surface'}>
            {squeroNotesTotal} Monete
          </span>
        </div>
        <div className="row justify-between pt-0.5 border-t border-outline-variant/30">
          <span className="muted">Rapporto Maestro d&apos;Ascia:</span>
          <span className="font-semibold text-primary">
            {repStatus} ({squeroRep} pt)
          </span>
        </div>
      </Card>

      <div className="stack max-h-72 overflow-y-auto pr-space-xs">
        {(workshopLog && workshopLog.length > 0 ? workshopLog : []).map((entry) => (
          <Card key={entry.id} tone={CardTone.Inset} className="stack !gap-space-xs">
            <div className="row justify-between text-xs">
              <span className="kicker">{entry.date}</span>
              <span className="section-label">{entry.place}</span>
            </div>
            <p className="text-sm">{entry.text}</p>
            {(entry.costCoins !== undefined || entry.creditCoins !== undefined) && (
              <div className="flex gap-space-xs pt-space-xs">
                {entry.costCoins !== undefined && (
                  <Chip tone={ChipTone.Neutral}>Spesa: {entry.costCoins} Monete</Chip>
                )}
                {entry.creditCoins !== undefined && (
                  <Chip tone={ChipTone.Info}>Cambiale: {entry.creditCoins} M.</Chip>
                )}
                {entry.hiLoss !== undefined && entry.hiLoss > 0 && (
                  <Chip tone={ChipTone.Error}>HI -{entry.hiLoss}</Chip>
                )}
              </div>
            )}
          </Card>
        ))}
      </div>

      <div className="stack !gap-space-sm pt-space-xs">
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
