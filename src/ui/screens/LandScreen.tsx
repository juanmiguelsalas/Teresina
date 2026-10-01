/**
 * Village land day screen (§4.3, §12.1).
 *
 * Ashore locations for mending nets, resting the family,
 * or inspecting the squero when sea conditions forbid sailing.
 */

import { useState } from 'react'
import { Anchor, Hammer, Home, Sparkles } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'

export function LandScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const finishDay = useGameStore((s) => s.finishDay)
  const [log, setLog] = useState<string[]>([])
  const { strings } = useTranslation()

  const handleRest = (): void => {
    useGameStore.setState({
      game: {
        ...game,
        family: {
          ...game.family,
          morale: Math.min(100, game.family.morale + 5),
        },
      },
    })
    setLog((prev) => [...prev, strings.land.restLog])
  }

  const handleMend = (): void => {
    useGameStore.setState({
      game: {
        ...game,
        boat: {
          ...game.boat,
          condition: {
            ...game.boat.condition,
            gear: Math.min(100, game.boat.condition.gear + 15),
          },
        },
      },
    })
    setLog((prev) => [...prev, strings.land.mendLog])
  }

  const handleComplete = (): void => {
    finishDay()
  }

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

  return (
    <div className="cockpit-grid">
      <div className="cockpit-main">
        <div className="canvas-viewport">
          <PixiStage
            boat={game.boat}
            sails={game.sail}
            scars={game.scars}
            era={game.era}
            sceneType="harbor"
            windStrength={1}
          />
        </div>

        <section className="panel">
          <div className="flex flex-between flex-center margin-bottom-md">
            <div>
              <h2 className="margin-none">{strings.land.title}</h2>
              <p className="hint margin-none">
                {strings.land.subtitle}
              </p>
            </div>
            <span className="chip chip-sm">
              {strings.land.dayLabel}{' '}
              <strong>
                {seasonName} {game.date.day}
              </strong>
            </span>
          </div>

          <div className="card-grid-3col">
            <div className="card panel-surface padding-md radius-panel">
              <h4 className="margin-none flex flex-center gap-xs">
                <Home size={16} aria-hidden="true" />
                {strings.land.homeTitle}
              </h4>
              <p className="hint text-xs margin-top-xs">
                {strings.land.homeDesc}
              </p>
              <button
                type="button"
                className="btn btn-full margin-top-sm"
                onClick={handleRest}
              >
                {strings.land.homeBtn}
              </button>
            </div>

            <div className="card panel-surface padding-md radius-panel">
              <h4 className="margin-none flex flex-center gap-xs">
                <Anchor size={16} aria-hidden="true" />
                {strings.land.quayTitle}
              </h4>
              <p className="hint text-xs margin-top-xs">
                {strings.land.quayDesc}
              </p>
              <button
                type="button"
                className="btn btn-full margin-top-sm"
                onClick={handleMend}
              >
                {strings.land.quayBtn}
              </button>
            </div>

            <div className="card panel-surface padding-md radius-panel">
              <h4 className="margin-none flex flex-center gap-xs">
                <Hammer size={16} aria-hidden="true" />
                {strings.land.squeroTitle}
              </h4>
              <p className="hint text-xs margin-top-xs">
                {strings.land.squeroDesc}
              </p>
              <div className="margin-top-sm text-xs">
                {strings.land.hullLabel} {game.boat.condition.hull}% · {strings.land.gearLabel}{' '}
                {game.boat.condition.gear}%
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="cockpit-sidebar">
        <section className="panel">
          <h3 className="margin-bottom-sm">{strings.land.actionsLogTitle}</h3>

          {log.length === 0 ? (
            <p className="hint text-xs margin-bottom-md">
              {strings.land.noActivities}
            </p>
          ) : (
            <div className="panel-surface padding-sm margin-bottom-md radius-panel">
              {log.map((item, idx) => (
                <div key={idx} className="text-xs text-ink margin-xs-y">
                  • {item}
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-lg btn-icon-text btn-full"
            onClick={handleComplete}
          >
            <Sparkles size={18} aria-hidden="true" />
            {strings.land.endDayBtn}
          </button>
        </section>
      </div>
    </div>
  )
}
