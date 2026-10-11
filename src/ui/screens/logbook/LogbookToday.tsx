/**
 * Today's journey and daily status subcomponent.
 * Displays date, phase, active sortie state, and catches on land.
 */

import { BLOCKS_PER_DAY } from '../../../core/balance.js'
import type { GameState } from '../../../core/types.js'
import { Card, CardTone, Chip, ChipTone } from '../../components/kit.js'
import type { Catalog } from '../../../i18n/types.js'
import { HoldCrossSectionSvg } from '../../components/svg/HoldCrossSectionSvg.js'

export interface LogbookTodayProps {
  game: GameState
  strings: Catalog
}

export function LogbookToday({ game, strings }: LogbookTodayProps): JSX.Element {
  const t = strings.logbook
  const common = strings.common
  const seasonName = common.seasons[game.date.season] ?? game.date.season
  const phaseName = (
    common.phases[game.phase as keyof typeof common.phases] ?? game.phase
  ).toUpperCase()

  const contractsCount = game.contracts?.length ?? 0

  return (
    <Card tone={CardTone.Raised} className="stack">
      <div className="row border-b border-outline-variant/60 pb-space-sm">
        <div>
          <p className="kicker">
            {seasonName.toUpperCase()} {game.date.year}
          </p>
          <h2 className="heading-2">{t.today.journeyTitle}</h2>
        </div>
        <Chip tone={ChipTone.Teal}>{game.era.toUpperCase()}</Chip>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <span className="stat-label">{common.day}</span>
          <span className="stat-value">{game.date.day}</span>
        </div>
        <div className="stat">
          <span className="stat-label">{common.phase}</span>
          <span className="stat-value">{phaseName}</span>
        </div>
        <div className="stat">
          <span className="stat-label">{t.today.catchInStore}</span>
          <span className="stat-value">
            {game.catchStore.length} {common.crates}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">{strings.nav.treasury}</span>
          <span className="stat-value num text-primary">
            {game.cash} {common.coins}
          </span>
        </div>
      </div>

      {game.sortie && (
        <div className="card-inset stack !gap-space-xs">
          <div className="row">
            <span className="font-semibold text-primary">
              {t.today.sortieTo}{' '}
              {strings.prep.zones[game.sortie.zone as keyof typeof strings.prep.zones]?.name ??
                game.sortie.zone}
            </span>
            <Chip tone={ChipTone.Neutral}>
              {common.block} {game.sortie.block}/{BLOCKS_PER_DAY}
            </Chip>
          </div>

          <p className="muted text-xs">
            {common.stamina}: {game.sortie.stamina} · {common.hold}: {game.sortie.hold.length}/
            {game.boat.hold}
          </p>

          <HoldCrossSectionSvg
            crates={game.sortie.hold}
            capacity={game.boat.hold}
            className="mt-space-xs"
          />
        </div>
      )}

      {!game.sortie && game.catchStore.length > 0 && (
        <div className="card-inset stack !gap-space-xs">
          <HoldCrossSectionSvg
            crates={game.catchStore}
            capacity={game.boat.hold}
            className="mt-space-xs"
          />
        </div>
      )}

      {contractsCount > 0 && (
        <div className="card-inset stack !gap-space-xs text-xs">
          <span className="kicker">{t.today.hotelContractsTitle}</span>
          <p className="muted">
            {t.today.hotelContractsDesc.replace('%{count}', String(contractsCount))}
          </p>
        </div>
      )}
    </Card>
  )
}
