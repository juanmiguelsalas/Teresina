/**
 * Title and lineage selection screen (§12.1).
 *
 * Game entry point styled as an open sea chest with wax-sealed lineage dossiers,
 * brass nameplates, and voyage configuration charts.
 */

import { useState } from 'react'
import { FlaskConical, Play, Plus, Ship } from 'lucide-react'
import { AppTab, useGameStore } from '../../app/store.js'
import { SettingsToggles } from '../ThemeToggle.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import type { EraId } from '../../core/types.js'
import type { SaveSlotId } from '../../app/save/types.js'
import { useTranslation } from '../../i18n/index.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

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
    <div className="title-screen title-landscape desk-viewport">
      <header className="screen-header">
        <SettingsToggles />
      </header>

      <div className="title-grid">
        {/* Main Hero Parchment & Brass Bezel */}
        <ParchmentCard variant={ParchmentVariant.Standard} className="hero-panel">
          <div className="canvas-viewport">
            <PixiStage era={selectedEra} sceneType="title" />
          </div>

          <h1 className="title-hero-heading font-serif">Teresina</h1>
          <p className="title-hero-tagline font-serif">{strings.title.tagline}</p>

          <div className="flex flex-center gap-md flex-wrap margin-top-md">
            <BrassButton
              variant={BrassButtonVariant.Primary}
              size={BrassButtonSize.Large}
              icon={<Play size={18} aria-hidden="true" />}
              onClick={handleContinue}
            >
              {latestSave
                ? `${strings.title.continueGame} (${latestSave.era.toUpperCase()} ${latestSave.year})`
                : strings.title.startGame}
            </BrassButton>

            <BrassButton
              variant={BrassButtonVariant.Secondary}
              size={BrassButtonSize.Large}
              icon={<Plus size={18} aria-hidden="true" />}
              onClick={() => setShowNewGame(!showNewGame)}
            >
              {strings.title.newLineage}
            </BrassButton>
          </div>

          {/* Voyage Configuration Parchment */}
          {showNewGame && (
            <ParchmentCard variant={ParchmentVariant.Aged} className="margin-top-md">
              <h3 className="font-serif margin-bottom-sm">{strings.title.configureVoyage}</h3>
              <div className="flex gap-md flex-wrap margin-bottom-md">
                <div className="form-group">
                  <label className="form-label font-serif">{strings.title.worldSeed}</label>
                  <input
                    type="text"
                    className="form-input"
                    value={seedInput}
                    onChange={(e) => setSeedInput(e.target.value)}
                  />
                </div>

                <div>
                  <label className="form-label font-serif">{strings.title.openingEra}</label>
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

              <BrassButton
                variant={BrassButtonVariant.Primary}
                size={BrassButtonSize.Medium}
                icon={<Ship size={16} aria-hidden="true" />}
                onClick={handleStartNew}
              >
                {strings.title.launchLineage}
              </BrassButton>
            </ParchmentCard>
          )}
        </ParchmentCard>

        {/* Lineage Dossiers / Archives */}
        <div>
          {metas.length > 0 && (
            <ParchmentCard variant={ParchmentVariant.Aged} className="margin-bottom-md">
              <div className="flex flex-between flex-center margin-bottom-sm">
                <h3 className="font-serif margin-none">{strings.title.savedLineages}</h3>
                <WaxSealBadge label="LOG" color={WaxSealColor.Vermilion} size={WaxSealSize.Small} />
              </div>

              <div className="card-grid-1col">
                {metas.map((meta) => {
                  const seasonName = strings.common.seasons[meta.season] ?? meta.season
                  return (
                    <ParchmentCard
                      key={meta.slotId}
                      variant={ParchmentVariant.Standard}
                      className="slot-card flex"
                    >
                      <div>
                        <strong className="slot-card-title font-serif">{meta.name}</strong>
                        <div className="slot-card-meta font-serif text-xs">
                          {meta.era.toUpperCase()} · {strings.common.year} {meta.year} ·{' '}
                          {seasonName} {strings.common.day.toLowerCase()} {meta.day}
                        </div>
                        <div className="slot-card-sub text-xs">
                          🪙 {meta.cash} {strings.common.coins} · {meta.boatHealth}%{' '}
                          {strings.common.boat}
                        </div>
                      </div>

                      <BrassButton
                        variant={BrassButtonVariant.Secondary}
                        size={BrassButtonSize.Small}
                        onClick={() => handleLoadSlot(meta.slotId)}
                      >
                        {strings.common.load}
                      </BrassButton>
                    </ParchmentCard>
                  )
                })}
              </div>
            </ParchmentCard>
          )}

          {/* Tooling links */}
          <footer className="flex flex-center gap-md margin-top-md">
            <BrassButton
              variant={BrassButtonVariant.Wood}
              size={BrassButtonSize.Small}
              icon={<FlaskConical size={14} aria-hidden="true" />}
              onClick={() => setActiveTab(AppTab.Lab)}
            >
              {strings.title.m1Lab}
            </BrassButton>
          </footer>
        </div>
      </div>
    </div>
  )
}
