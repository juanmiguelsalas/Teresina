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
import { formatWorkshopEntry, useTranslation } from '../../../i18n/index.js'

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
  // The register lives in GameState (and persists with the save); select it there.
  const workshopLog = useGameStore((s) => s.game.workshopLog)
  const { lang, strings } = useTranslation()
  const sqLog = strings.squero.log
  const common = strings.common

  const creditAvail = squeroCreditAvailable(game)
  const totalLimit = creditLimitFor(game)
  const squeroNotesTotal = game.notes
    .filter((n) => n.creditor === 'squero')
    .reduce((sum, n) => sum + n.amount, 0)

  const squeroRep = game.reputation.squero ?? 50
  const repStatus =
    squeroRep >= 70 ? sqLog.repPriority : squeroRep <= 30 ? sqLog.repWarned : sqLog.repStandard

  return (
    <Card className="stack">
      <div className="row items-center justify-between">
        <h3 className="section-heading flex-1">{sqLog.title}</h3>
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
          <span className="muted">{sqLog.creditLine}</span>
          <strong>
            {creditAvail} / {totalLimit} {common.coins}
          </strong>
        </div>
        <div className="row justify-between">
          <span className="muted">{sqLog.creditNotes}</span>
          <span className={squeroNotesTotal > 0 ? 'text-error font-bold' : 'text-on-surface'}>
            {squeroNotesTotal} {common.coins}
          </span>
        </div>
        <div className="row justify-between pt-0.5 border-t border-outline-variant/30">
          <span className="muted">{sqLog.masterRelationship}</span>
          <span className="font-semibold text-primary">
            {repStatus} ({squeroRep} pt)
          </span>
        </div>
      </Card>

      <div className="stack max-h-72 overflow-y-auto pr-space-xs">
        {workshopLog.map((entry) => {
          // The register stores keys, not prose: the line is built here so the
          // history reads in the language the campaign is opened in.
          const line = formatWorkshopEntry(lang, entry)

          return (
            <Card key={entry.id} tone={CardTone.Inset} className="stack !gap-space-xs">
              <div className="row justify-between text-xs">
                <span className="kicker">{line.date}</span>
                <span className="section-label">{line.place}</span>
              </div>
              <p className="text-sm">{line.text}</p>
              {(entry.costCoins !== undefined || entry.creditCoins !== undefined) && (
                <div className="flex gap-space-xs pt-space-xs">
                  {entry.costCoins !== undefined && (
                    <Chip tone={ChipTone.Neutral}>
                      {sqLog.costBadge} {entry.costCoins} {common.coins}
                    </Chip>
                  )}
                  {entry.creditCoins !== undefined && (
                    <Chip tone={ChipTone.Info}>
                      {sqLog.noteBadge} {entry.creditCoins} {common.coins}
                    </Chip>
                  )}
                  {entry.hiLoss !== undefined && entry.hiLoss > 0 && (
                    <Chip tone={ChipTone.Error}>HI -{entry.hiLoss}</Chip>
                  )}
                </div>
              )}
            </Card>
          )
        })}
      </div>

      <div className="stack !gap-space-sm pt-space-xs">
        <Button
          variant={ButtonVariant.Secondary}
          width={ButtonWidth.Block}
          icon="palette"
          onClick={onOpenSailEditor}
        >
          {sqLog.customizeSails}
        </Button>
        <Button
          variant={ButtonVariant.Secondary}
          width={ButtonWidth.Block}
          icon="science"
          onClick={onOpenNavalLab}
        >
          {sqLog.navalLab}
        </Button>
        <Button width={ButtonWidth.Block} icon="anchor" onClick={onReturnHarbor}>
          {sqLog.returnHarbor}
        </Button>
      </div>
    </Card>
  )
}
