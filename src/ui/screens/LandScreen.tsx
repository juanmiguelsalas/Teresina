/**
 * Village land day screen (§4.3, §12.1).
 *
 * Ashore locations for mending nets, resting the family,
 * or inspecting the squero when sea conditions forbid sailing.
 */

import { useState } from 'react'
import { Anchor, Hammer, Home, Sparkles } from 'lucide-react'
import { useGameStore } from '../../app/store.js'

export function LandScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const finishDay = useGameStore((s) => s.finishDay)
  const [log, setLog] = useState<string[]>([])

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
    setLog((prev) => [...prev, 'Rest at home: family morale increased (+5).'])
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
    setLog((prev) => [...prev, 'Mend nets at Quay: gear condition improved (+15).'])
  }

  const handleComplete = (): void => {
    finishDay()
  }

  return (
    <section className="panel">
      <div
        className="flex"
        style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}
      >
        <div>
          <h2>Il Borgo — Ashore in Bellaria</h2>
          <p className="hint">
            The sails are furled. Spend the daylight hours resting, maintaining gear, and checking
            with neighbors.
          </p>
        </div>
        <span className="chip" style={{ fontSize: 'var(--text-sm)', padding: '0.4rem 0.8rem' }}>
          Day:{' '}
          <strong>
            {game.date.season} {game.date.day}
          </strong>
        </span>
      </div>

      <div
        className="grid"
        style={{
          gridTemplateColumns: 'repeat(auto-fit, minmax(14rem, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div
          className="card panel-surface"
          style={{ padding: '1rem', borderRadius: 'var(--radius-panel)' }}
        >
          <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Home size={16} aria-hidden="true" />
            Home (Casa)
          </h4>
          <p className="hint" style={{ fontSize: 'var(--text-xs)', marginTop: '0.4rem' }}>
            Rest by the hearth with the household. Strengthens family morale and resets crew
            stamina.
          </p>
          <button
            type="button"
            className="btn"
            onClick={handleRest}
            style={{ marginTop: '0.75rem', width: '100%' }}
          >
            Rest at Home (+5 Morale)
          </button>
        </div>

        <div
          className="card panel-surface"
          style={{ padding: '1rem', borderRadius: 'var(--radius-panel)' }}
        >
          <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Anchor size={16} aria-hidden="true" />
            Quay (Banchina)
          </h4>
          <p className="hint" style={{ fontSize: 'var(--text-xs)', marginTop: '0.4rem' }}>
            Spread the cotton nets along the stone quay to mend torn meshes and dry them in the sun.
          </p>
          <button
            type="button"
            className="btn"
            onClick={handleMend}
            style={{ marginTop: '0.75rem', width: '100%' }}
          >
            Mend Nets (+15 Gear)
          </button>
        </div>

        <div
          className="card panel-surface"
          style={{ padding: '1rem', borderRadius: 'var(--radius-panel)' }}
        >
          <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Hammer size={16} aria-hidden="true" />
            Squero
          </h4>
          <p className="hint" style={{ fontSize: 'var(--text-xs)', marginTop: '0.4rem' }}>
            Inspect the caulking, pitch, and timbers with the maestro d'ascia.
          </p>
          <div style={{ marginTop: '0.75rem', fontSize: 'var(--text-xs)' }}>
            Hull: {game.boat.condition.hull}% · Gear: {game.boat.condition.gear}%
          </div>
        </div>
      </div>

      {log.length > 0 && (
        <div
          className="panel-surface"
          style={{
            padding: '0.75rem 1rem',
            marginBottom: '1.5rem',
            borderRadius: 'var(--radius-panel)',
          }}
        >
          <h4 style={{ margin: 0, marginBottom: '0.35rem', fontSize: 'var(--text-xs)' }}>
            Actions Performed Today
          </h4>
          {log.map((item, idx) => (
            <div key={idx} style={{ fontSize: 'var(--text-xs)', color: 'var(--ink)' }}>
              • {item}
            </div>
          ))}
        </div>
      )}

      <div style={{ borderTop: '1px solid var(--line)', paddingTop: '1.25rem' }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleComplete}
          style={{
            padding: '0.75rem 2rem',
            fontSize: 'var(--text-base)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <Sparkles size={18} aria-hidden="true" />
          End Land Day & Sleep
        </button>
      </div>
    </section>
  )
}
