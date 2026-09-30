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
import { useTranslation } from '../../i18n/index.js'

export function TitleScreen(): JSX.Element {
  const initGame = useGameStore((s) => s.game && s.initGame)
  const loadGame = useGameStore((s) => s.loadGame)
  const getSlotMetas = useGameStore((s) => s.getSlotMetas)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()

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
      className="title-screen title-landscape"
      style={{ margin: '1rem auto', padding: '0 1rem' }}
    >
      <header className="flex" style={{ justifyContent: 'flex-end', marginBottom: '1rem' }}>
        <SettingsToggles />
      </header>

      <div className="title-grid">
        <section
          className="panel"
          style={{ textAlign: 'center', padding: '1.75rem 1.5rem', marginBottom: '1.5rem' }}
        >
          <div className="canvas-viewport" style={{ marginBottom: '1.5rem' }}>
            <PixiStage era={selectedEra} sceneType="title" />
          </div>

          <h1 style={{ fontSize: 'var(--text-3xl)', margin: 0 }}>Teresina</h1>
          <p
            className="tagline"
            style={{ fontSize: 'var(--text-base)', margin: '0.75rem 0 1.5rem' }}
          >
            {strings.title.tagline}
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
                ? `${strings.title.continueGame} (${latestSave.era.toUpperCase()} ${latestSave.year})`
                : strings.title.startGame}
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
              {strings.title.newLineage}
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
              <h3 style={{ margin: '0 0 0.75rem' }}>{strings.title.configureVoyage}</h3>
              <div className="flex" style={{ gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <div style={{ flex: 1, minWidth: '12rem' }}>
                  <label
                    style={{
                      fontSize: 'var(--text-xs)',
                      display: 'block',
                      marginBottom: '0.25rem',
                    }}
                  >
                    {strings.title.worldSeed}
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
                    style={{
                      fontSize: 'var(--text-xs)',
                      display: 'block',
                      marginBottom: '0.25rem',
                    }}
                  >
                    {strings.title.openingEra}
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
                    <option value="e1">{strings.title.eras.e1}</option>
                    <option value="e2">{strings.title.eras.e2}</option>
                    <option value="e3">{strings.title.eras.e3}</option>
                    <option value="e4">{strings.title.eras.e4}</option>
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
                {strings.title.launchLineage}
              </button>
            </div>
          )}
        </section>

        <div>
          {/* Saved Lineages */}
          {metas.length > 0 && (
            <section className="panel" style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ margin: '0 0 0.75rem' }}>{strings.title.savedLineages}</h3>
              <div
                className="grid"
                style={{
                  gridTemplateColumns: '1fr',
                  gap: '0.75rem',
                }}
              >
                {metas.map((meta) => {
                  const seasonName = strings.common.seasons[meta.season] ?? meta.season
                  return (
                    <div
                      key={meta.slotId}
                      className="panel-surface flex"
                      style={{
                        padding: '0.85rem 1rem',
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
                          {meta.era.toUpperCase()} · {strings.common.year} {meta.year} ·{' '}
                          {seasonName} {strings.common.day.toLowerCase()} {meta.day}
                        </div>
                        <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--ink-soft)' }}>
                          🪙 {meta.cash} {strings.common.coins} · {meta.boatHealth}%{' '}
                          {strings.common.boat}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn"
                        onClick={() => handleLoadSlot(meta.slotId)}
                        style={{ fontSize: 'var(--text-xs)', padding: '0.4rem 0.85rem' }}
                      >
                        {strings.common.load}
                      </button>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Tooling links */}
          <footer
            className="flex"
            style={{ justifyContent: 'center', gap: '1rem', marginTop: '1rem' }}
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
              {strings.title.m1Lab}
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
