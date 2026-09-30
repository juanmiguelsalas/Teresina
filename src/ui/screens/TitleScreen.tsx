/**
 * Title and lineage selection screen (§12.1).
 *
 * Game entry point featuring continue option, lineage save management,
 * custom seed creation, and developer lab switcher.
 */

import { useState } from 'react'
import { FlaskConical, Play, Plus, Ship } from 'lucide-react'
import { AppTab, useGameStore } from '../../app/store.js'
import { SettingsToggles } from '../ThemeToggle.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import type { EraId } from '../../core/types.js'
import type { SaveSlotId } from '../../app/save/types.js'

export function TitleScreen(): JSX.Element {
  const initGame = useGameStore((s) => s.initGame)
  const loadGame = useGameStore((s) => s.loadGame)
  const getSlotMetas = useGameStore((s) => s.getSlotMetas)
  const setActiveTab = useGameStore((s) => s.setActiveTab)

  const [seedInput, setSeedInput] = useState<string>('teresina-1948')
  const [selectedEra, setSelectedEra] = useState<EraId>('e1')
  const [showNewGame, setShowNewGame] = useState<boolean>(false)

  const metas = getSlotMetas()
  const latestSave = metas[0]

  const handleContinue = (): void => {
    if (latestSave) {
      loadGame(latestSave.slotId)
      return
    }
    initGame('teresina-1948', 'e1')
  }

  const handleStartNew = (): void => {
    initGame(seedInput.trim() || 'teresina-1948', selectedEra)
  }

  const handleLoadSlot = (slotId: SaveSlotId): void => {
    loadGame(slotId)
  }

  return (
    <div
      className="title-screen"
      style={{ maxWidth: '44rem', margin: '2rem auto', padding: '0 1rem' }}
    >
      <header className="flex" style={{ justifyContent: 'flex-end', marginBottom: '1rem' }}>
        <SettingsToggles />
      </header>

      <section
        className="panel"
        style={{ textAlign: 'center', padding: '2rem 1.5rem', marginBottom: '1.5rem' }}
      >
        <div
          style={{
            height: '240px',
            width: '100%',
            marginBottom: '1.5rem',
            borderRadius: '4px',
            overflow: 'hidden',
            border: '1px solid var(--border)',
          }}
        >
          <PixiStage era={selectedEra} sceneType="title" />
        </div>

        <h1 style={{ fontSize: 'var(--text-3xl)', margin: 0 }}>Teresina</h1>
        <p className="tagline" style={{ fontSize: 'var(--text-base)', margin: '0.75rem 0 1.5rem' }}>
          Five owners. Fifty-five years. One boat that remembers all of them.
        </p>

        <div className="flex" style={{ justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleContinue}
            style={{
              padding: '0.85rem 2rem',
              fontSize: 'var(--text-base)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Play size={18} aria-hidden="true" />
            {latestSave
              ? `Continue (${latestSave.era.toUpperCase()} ${latestSave.year})`
              : 'Start Game (1948)'}
          </button>

          <button
            type="button"
            className="btn"
            onClick={() => setShowNewGame(!showNewGame)}
            style={{
              padding: '0.85rem 1.75rem',
              fontSize: 'var(--text-base)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Plus size={18} aria-hidden="true" />
            New Lineage
          </button>
        </div>

        {showNewGame && (
          <div
            className="panel-surface"
            style={{
              marginTop: '1.75rem',
              padding: '1.25rem',
              borderRadius: 'var(--radius-panel)',
              textAlign: 'left',
              border: '1px solid var(--line)',
            }}
          >
            <h3 style={{ margin: '0 0 0.75rem' }}>Configure New Voyage</h3>
            <div className="flex" style={{ gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              <div style={{ flex: 1, minWidth: '12rem' }}>
                <label
                  style={{ fontSize: 'var(--text-xs)', display: 'block', marginBottom: '0.25rem' }}
                >
                  World Seed:
                </label>
                <input
                  type="text"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    background: 'var(--surface)',
                    color: 'var(--ink)',
                    border: '1px solid var(--line)',
                    borderRadius: 'var(--radius-chip)',
                  }}
                />
              </div>

              <div>
                <label
                  style={{ fontSize: 'var(--text-xs)', display: 'block', marginBottom: '0.25rem' }}
                >
                  Opening Era:
                </label>
                <select
                  value={selectedEra}
                  onChange={(e) => setSelectedEra(e.target.value as EraId)}
                  style={{
                    padding: '0.5rem 0.75rem',
                    background: 'var(--surface)',
                    color: 'var(--ink)',
                    border: '1px solid var(--line)',
                    borderRadius: 'var(--radius-chip)',
                  }}
                >
                  <option value="e1">Era I — Vela (1948)</option>
                  <option value="e2">Era II — Motore (1959)</option>
                  <option value="e3">Era III — Hotel (1972)</option>
                  <option value="e4">Era IV — Vongolara (1983)</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleStartNew}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Ship size={16} aria-hidden="true" />
              Launch Lineage
            </button>
          </div>
        )}
      </section>

      {/* Saved Lineages */}
      {metas.length > 0 && (
        <section className="panel" style={{ marginBottom: '1.5rem' }}>
          <h3>Saved Lineages</h3>
          <div
            className="grid"
            style={{
              gridTemplateColumns: 'repeat(auto-fit, minmax(18rem, 1fr))',
              gap: '0.75rem',
              marginTop: '0.75rem',
            }}
          >
            {metas.map((meta) => (
              <div
                key={meta.slotId}
                className="panel-surface flex"
                style={{
                  padding: '0.75rem 1rem',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderRadius: 'var(--radius-panel)',
                  border: '1px solid var(--line)',
                }}
              >
                <div>
                  <strong>{meta.name}</strong>
                  <div
                    style={{
                      fontSize: 'var(--text-xs)',
                      color: 'var(--ink-soft)',
                      marginTop: '0.25rem',
                    }}
                  >
                    {meta.era.toUpperCase()} · Year {meta.year} · {meta.season} d{meta.day}
                  </div>
                  <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--ink-soft)' }}>
                    🪙 {meta.cash} coins · {meta.boatHealth}% boat
                  </div>
                </div>

                <button
                  type="button"
                  className="btn"
                  onClick={() => handleLoadSlot(meta.slotId)}
                  style={{ fontSize: 'var(--text-xs)', padding: '0.35rem 0.75rem' }}
                >
                  Load
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tooling links */}
      <footer
        className="flex"
        style={{ justifyContent: 'center', gap: '1rem', marginTop: '1.5rem' }}
      >
        <button
          type="button"
          className="btn"
          onClick={() => setActiveTab(AppTab.Lab)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: 'var(--text-xs)',
          }}
        >
          <FlaskConical size={14} aria-hidden="true" />
          M1 Sortie Lab
        </button>
      </footer>
    </div>
  )
}
