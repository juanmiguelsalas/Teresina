/**
 * Reputation standings, Tonino partnership and recognition subcomponent.
 * Displays faction relations, paranza pair standing, and naval recognition.
 */

import type { GameState } from '../../../core/types.js'
import {
  Card,
  CardTone,
  Chip,
  ChipTone,
  MeterRow,
  MeterTone,
} from '../../components/kit.js'
import type { Catalog } from '../../../i18n/types.js'

export interface LogbookReputationProps {
  game: GameState
  strings: Catalog
}

export function LogbookReputation({
  game,
  strings,
}: LogbookReputationProps): JSX.Element {
  const t = strings.logbook.reputation
  const rep = game.reputation

  const factions = [
    { key: 'fleet', label: t.fleet, val: rep.fleet ?? 50 },
    { key: 'squero', label: t.squero, val: rep.squero ?? 50 },
    { key: 'pescheria', label: t.pescheria, val: rep.pescheria ?? 50 },
    { key: 'village', label: t.village, val: rep.village ?? 50 },
    { key: 'capitaneria', label: t.capitaneria, val: rep.capitaneria ?? 50 },
    { key: 'hoteliers', label: t.hoteliers, val: rep.hoteliers ?? 50 },
  ] as const

  return (
    <Card tone={CardTone.Raised} className="stack">
      <h2 className="section-heading">{t.title}</h2>

      {/* Factions Standings */}
      <div className="grid-cards-2">
        {factions.map((f) => {
          const tone =
            f.val >= 70 ? MeterTone.Teal : f.val <= 30 ? MeterTone.Warn : MeterTone.Primary

          return (
            <div key={f.key} className="card-inset stack !gap-space-xs">
              <div className="row">
                <span className="font-semibold text-xs">{f.label}</span>
                <span className="num font-bold text-xs">{f.val} pt</span>
              </div>
              <MeterRow label="" value={f.val} tone={tone} />
            </div>
          )
        })}
      </div>

      {/* Tonino Paranza Partnership */}
      <div className="border-t border-outline-variant/60 pt-space-md stack !gap-space-xs">
        <div className="row">
          <h3 className="section-label">{t.partnershipTitle}</h3>
          <Chip tone={ChipTone.Teal}>{game.partnership ?? 50} %</Chip>
        </div>
        <p className="muted text-xs">
          Accordo per la pesca a coppia con l'Assunta di Tonino. Un valore alto aumenta le catture a strascico.
        </p>
        <MeterRow
          label="Sintonia a Coppia"
          value={game.partnership ?? 50}
          tone={MeterTone.Blue}
        />
      </div>

      {/* Fleet Recognition */}
      <div className="border-t border-outline-variant/60 pt-space-md stack !gap-space-xs">
        <div className="row">
          <h3 className="section-label">{t.recognitionTitle}</h3>
          <span className="num font-bold text-primary">{game.recognition ?? 0} pt</span>
        </div>
        <p className="muted text-xs">
          Riconoscimento di onore e prestigio presso i capitani della Romagna.
        </p>
      </div>
    </Card>
  )
}
