/**
 * Boat condition, historical integrity, scars, and heirloom subcomponent.
 * Displays vessel condition, timber memory marks, and family relic.
 */

import type { GameState } from '../../../core/types.js'
import { Card, CardTone, Chip, ChipTone, Icon, MeterRow, MeterTone } from '../../components/kit.js'
import type { Catalog } from '../../../i18n/types.js'

export interface LogbookBoatProps {
  game: GameState
  strings: Catalog
}

export function LogbookBoat({ game, strings }: LogbookBoatProps): JSX.Element {
  const t = strings.logbook.boat
  const common = strings.common
  const condition = game.boat.condition
  const scars = game.scars ?? []
  const heirloomKey = game.heirloom
  const heirloomData = heirloomKey ? t.heirlooms[heirloomKey] : undefined

  return (
    <Card tone={CardTone.Raised} className="stack">
      {/* Vessel Condition */}
      <h2 className="section-heading">{t.conditionTitle}</h2>
      <div className="grid-cards-2">
        <MeterRow label={t.hull} value={condition.hull} />
        <MeterRow label={t.rigging} value={condition.rigging} />
        <MeterRow label={t.sails} value={condition.sails} tone={MeterTone.Blue} />
        <MeterRow label={t.gear} value={condition.gear} tone={MeterTone.Blue} />
        <MeterRow label={t.paint} value={condition.paint} />
        {game.boat.hasEngine ? (
          <MeterRow label={t.engine} value={condition.engine} />
        ) : (
          <div className="row text-xs py-space-xs">
            <span className="font-medium">{t.engine}</span>
            <Chip tone={ChipTone.Neutral}>{t.engineNone}</Chip>
          </div>
        )}
      </div>

      {/* Historical Integrity (HI) */}
      <div className="border-t border-outline-variant/60 pt-space-md stack !gap-space-xs">
        <h3 className="section-label">{t.hiTitle}</h3>
        <p className="muted text-xs">{t.hiHint}</p>
        <div className="grid-cards-2 pt-space-xs">
          <MeterRow label={t.hull} value={game.boat.hi.hull} tone={MeterTone.Blue} />
          <MeterRow label={t.rigging} value={game.boat.hi.rigging} tone={MeterTone.Blue} />
          <MeterRow label={t.sails} value={game.boat.hi.sails} tone={MeterTone.Blue} />
          <MeterRow label={t.paint} value={game.boat.hi.paint} tone={MeterTone.Blue} />
        </div>
      </div>

      {/* Scars of the Sea */}
      <div className="border-t border-outline-variant/60 pt-space-md stack !gap-space-xs">
        <div className="row">
          <h3 className="section-label flex items-center gap-space-xs">
            <Icon name="hardware" className="text-[16px] text-primary" />
            {t.scarsTitle} ({scars.length})
          </h3>
        </div>
        <p className="muted text-xs">{t.scarsHint}</p>

        {scars.length === 0 ? (
          <p className="muted py-space-sm text-xs">{t.noScars}</p>
        ) : (
          <div className="stack pt-space-xs">
            {scars.map((scar) => {
              const compLabel = (
                (t[scar.component as keyof typeof t] as string | undefined) ?? scar.component
              ).replace(/:$/, '')
              const causeText = t.causes[scar.cause] ?? scar.cause
              const severityText = t.severities[scar.severity] ?? scar.severity
              const seasonName = common.seasons[scar.date.season] ?? scar.date.season
              const regionText = t.scarRegion.replace('%{region}', String(scar.region))
              const isRepaired = scar.repair && scar.repair !== 'none'

              return (
                <div key={scar.id} className="card-inset row text-xs">
                  <div className="flex flex-col">
                    <span className="font-bold uppercase text-primary">
                      {compLabel} · {causeText}
                    </span>
                    <span className="muted">
                      {seasonName} {scar.date.year} ({regionText})
                      {isRepaired && ` · ${t.scarRepaired}`}
                    </span>
                  </div>
                  <Chip tone={scar.severity === 'major' ? ChipTone.Error : ChipTone.Neutral}>
                    {severityText}
                  </Chip>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Family Heirloom on Board */}
      <div className="border-t border-outline-variant/60 pt-space-md stack !gap-space-xs">
        <h3 className="section-label flex items-center gap-space-xs">
          <Icon name="verified" className="text-[16px] text-ochre" />
          {t.heirloomTitle}
        </h3>
        <p className="muted text-xs">{t.heirloomHint}</p>

        {heirloomData ? (
          <div className="card-register mt-space-xs">
            <div className="card-register-header">
              <span className="font-bold text-primary">{heirloomData.name}</span>
              <span className="stamp-badge-ochre">{t.relicBadge}</span>
            </div>
            <p className="text-sm font-serif leading-relaxed">{heirloomData.desc}</p>
          </div>
        ) : (
          <div className="card-inset py-space-sm text-xs muted font-serif">{t.noHeirloom}</div>
        )}
      </div>
    </Card>
  )
}
