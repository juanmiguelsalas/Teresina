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
          <div
            className="flex"
            style={{
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.25rem',
            }}
          >
            <div>
              <h2 style={{ margin: 0 }}>{strings.land.title}</h2>
              <p className="hint" style={{ margin: 0 }}>
                {strings.land.subtitle}
              </p>
            </div>
            <span className="chip" style={{ fontSize: 'var(--text-sm)', padding: '0.4rem 0.8rem' }}>
              {strings.land.dayLabel}{' '}
              <strong>
                {seasonName} {game.date.day}
              </strong>
            </span>
          </div>

          <div
            className="grid"
            style={{
              gridTemplateColumns: 'repeat(auto-fit, minmax(13rem, 1fr))',
              gap: '1rem',
            }}
          >
            <div
              className="card panel-surface"
              style={{ padding: '1.25rem', borderRadius: 'var(--radius-panel)' }}
            >
              <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Home size={16} aria-hidden="true" />
                {strings.land.homeTitle}
              </h4>
              <p className="hint" style={{ fontSize: 'var(--text-xs)', marginTop: '0.4rem' }}>
                {strings.land.homeDesc}
              </p>
              <button
                type="button"
                className="btn"
                onClick={handleRest}
                style={{ marginTop: '0.75rem', width: '100%' }}
              >
                {strings.land.homeBtn}
              </button>
            </div>

            <div
              className="card panel-surface"
              style={{ padding: '1.25rem', borderRadius: 'var(--radius-panel)' }}
            >
              <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Anchor size={16} aria-hidden="true" />
                {strings.land.quayTitle}
              </h4>
              <p className="hint" style={{ fontSize: 'var(--text-xs)', marginTop: '0.4rem' }}>
                {strings.land.quayDesc}
              </p>
              <button
                type="button"
                className="btn"
                onClick={handleMend}
                style={{ marginTop: '0.75rem', width: '100%' }}
              >
                {strings.land.quayBtn}
              </button>
            </div>

            <div
              className="card panel-surface"
              style={{ padding: '1.25rem', borderRadius: 'var(--radius-panel)' }}
            >
              <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Hammer size={16} aria-hidden="true" />
                {strings.land.squeroTitle}
              </h4>
              <p className="hint" style={{ fontSize: 'var(--text-xs)', marginTop: '0.4rem' }}>
                {strings.land.squeroDesc}
              </p>
              <div style={{ marginTop: '0.75rem', fontSize: 'var(--text-xs)' }}>
                {strings.land.hullLabel} {game.boat.condition.hull}% · {strings.land.gearLabel}{' '}
                {game.boat.condition.gear}%
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="cockpit-sidebar">
        <section className="panel">
          <h3 style={{ margin: '0 0 0.75rem' }}>{strings.land.actionsLogTitle}</h3>

          {log.length === 0 ? (
            <p className="hint" style={{ margin: '0 0 1.25rem', fontSize: 'var(--text-xs)' }}>
              No activities logged today yet.
            </p>
          ) : (
            <div
              className="panel-surface"
              style={{
                padding: '0.75rem 1rem',
                marginBottom: '1.25rem',
                borderRadius: 'var(--radius-panel)',
              }}
            >
              {log.map((item, idx) => (
                <div
                  key={idx}
                  style={{ fontSize: 'var(--text-xs)', color: 'var(--ink)', padding: '0.2rem 0' }}
                >
                  • {item}
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleComplete}
            style={{
              padding: '0.85rem 1.5rem',
              fontSize: 'var(--text-base)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              width: '100%',
            }}
          >
            <Sparkles size={18} aria-hidden="true" />
            {strings.land.endDayBtn}
          </button>
        </section>
      </div>
    </div>
  )
}
