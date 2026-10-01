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
    <div className="title-screen title-landscape">
      <header className="screen-header">
        <SettingsToggles />
      </header>

      <div className="title-grid">
        <section className="panel hero-panel">
          <div className="canvas-viewport">
            <PixiStage era={selectedEra} sceneType="title" />
          </div>

          <h1 className="title-hero-heading">Teresina</h1>
          <p className="title-hero-tagline">{strings.title.tagline}</p>

          <div className="flex flex-center gap-md flex-wrap">
            <button
              type="button"
              className="btn btn-primary btn-lg btn-icon-text"
              onClick={handleContinue}
            >
              <Play size={18} aria-hidden="true" />
              {latestSave
                ? `${strings.title.continueGame} (${latestSave.era.toUpperCase()} ${latestSave.year})`
                : strings.title.startGame}
            </button>

            <button
              type="button"
              className="btn btn-lg btn-icon-text"
              onClick={() => setShowNewGame(!showNewGame)}
            >
              <Plus size={18} aria-hidden="true" />
              {strings.title.newLineage}
            </button>
          </div>

          {showNewGame && (
            <div className="config-box">
              <h3 className="margin-bottom-sm">{strings.title.configureVoyage}</h3>
              <div className="flex gap-md flex-wrap margin-bottom-md">
                <div className="form-group">
                  <label className="form-label">{strings.title.worldSeed}</label>
                  <input
                    type="text"
                    className="form-input"
                    value={seedInput}
                    onChange={(e) => setSeedInput(e.target.value)}
                  />
                </div>

                <div>
                  <label className="form-label">{strings.title.openingEra}</label>
                  <select
                    className="form-select"
                    value={selectedEra}
                    onChange={(e) => setSelectedEra(e.target.value as EraId)}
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
                className="btn btn-primary btn-icon-text"
                onClick={handleStartNew}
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
            <section className="panel margin-bottom-md">
              <h3 className="margin-bottom-sm">{strings.title.savedLineages}</h3>
              <div className="card-grid-1col">
                {metas.map((meta) => {
                  const seasonName = strings.common.seasons[meta.season] ?? meta.season
                  return (
                    <div key={meta.slotId} className="slot-card flex">
                      <div>
                        <strong className="slot-card-title">{meta.name}</strong>
                        <div className="slot-card-meta">
                          {meta.era.toUpperCase()} · {strings.common.year} {meta.year} ·{' '}
                          {seasonName} {strings.common.day.toLowerCase()} {meta.day}
                        </div>
                        <div className="slot-card-sub">
                          🪙 {meta.cash} {strings.common.coins} · {meta.boatHealth}%{' '}
                          {strings.common.boat}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleLoadSlot(meta.slotId)}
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
          <footer className="flex flex-center gap-md margin-top-md">
            <button
              type="button"
              className="btn btn-icon-text btn-sm"
              onClick={() => setActiveTab(AppTab.Lab)}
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
