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
    <section className="panel" style={{ textAlign: 'center', padding: '2rem 1.5rem' }}>
      <div style={{ maxWidth: '36rem', margin: '0 auto' }}>
        <div className="canvas-viewport" style={{ marginBottom: '1.5rem' }}>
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
          style={{ marginBottom: '0.75rem' }}
          aria-hidden="true"
        />
        <h2 style={{ margin: '0 0 0.5rem' }}>{strings.night.title}</h2>
        <p className="hint">{strings.night.subtitle}</p>

        <div
          className="panel-surface"
          style={{
            textAlign: 'left',
            padding: '1.25rem',
            margin: '1.5rem 0',
            borderRadius: 'var(--radius-panel)',
          }}
        >
          <div className="flex" style={{ justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span>{strings.night.treasuryNightfall}</span>
            <strong>
              {game.cash} {strings.common.coins}
            </strong>
          </div>
          <div className="flex" style={{ justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span>{strings.night.householdMorale}</span>
            <strong>{game.family.morale} / 100</strong>
          </div>
          <div className="flex" style={{ justifyContent: 'space-between' }}>
            <span>{strings.night.currentDate}</span>
            <span>
              {seasonName} {strings.common.day} {game.date.day}, {game.date.year}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleNextDay}
          style={{
            padding: '0.75rem 2.5rem',
            fontSize: 'var(--text-base)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <Sparkles size={18} aria-hidden="true" />
          {strings.night.sleepBtn}
        </button>
      </div>
    </section>
  )
}
