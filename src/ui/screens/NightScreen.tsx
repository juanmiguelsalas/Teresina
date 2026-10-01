/**
 * Night screen (§4.1, §12.1).
 *
 * Evening conclusion where the family rests, accounts reconcile,
 * and the logbook records the voyage before the next dawn.
 */

import { Moon, Sparkles } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'

export function NightScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const finishDay = useGameStore((s) => s.finishDay)
  const { strings } = useTranslation()

  const handleNextDay = (): void => {
    finishDay()
  }

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

  return (
    <section className="panel text-center padding-lg">
      <div className="container-centered">
        <div className="canvas-viewport margin-bottom-md">
          <PixiStage
            boat={game.boat}
            sails={game.sail}
            scars={game.scars}
            era={game.era}
            sceneType="harbor"
            windStrength={0}
          />
        </div>

        <Moon
          size={40}
          color="var(--ochre)"
          className="margin-bottom-sm"
          aria-hidden="true"
        />
        <h2 className="margin-bottom-xs">{strings.night.title}</h2>
        <p className="hint">{strings.night.subtitle}</p>

        <div className="panel-surface padding-md margin-md-y radius-panel text-left">
          <div className="flex flex-between margin-bottom-xs">
            <span>{strings.night.treasuryNightfall}</span>
            <strong>
              {game.cash} {strings.common.coins}
            </strong>
          </div>
          <div className="flex flex-between margin-bottom-xs">
            <span>{strings.night.householdMorale}</span>
            <strong>{game.family.morale} / 100</strong>
          </div>
          <div className="flex flex-between">
            <span>{strings.night.currentDate}</span>
            <span>
              {seasonName} {strings.common.day} {game.date.day}, {game.date.year}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-lg btn-icon-text"
          onClick={handleNextDay}
        >
          <Sparkles size={18} aria-hidden="true" />
          {strings.night.sleepBtn}
        </button>
      </div>
    </section>
  )
}
