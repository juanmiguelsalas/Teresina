/**
 * Title Screen - Teresina Modern Maritime System (§12.1).
 *
 * Implements the Stitch Title screen with naval crest,
 * campaign launcher, prologue access, sail heraldry studio, and saved lineages.
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { SettingsToggles } from '../ThemeToggle.js'
import type { EraId } from '../../core/types.js'
import type { SaveSlotId } from '../../app/save/types.js'
import { useTranslation } from '../../i18n/index.js'

export function TitleScreen(): JSX.Element {
  const initGame = useGameStore((s) => s.initGame)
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
    <div className="w-full min-h-screen bg-background text-on-surface flex flex-col justify-between selection:bg-secondary-fixed selection:text-on-secondary-fixed">
      {/* Top Header Controls */}
      <header className="w-full px-6 py-4 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <img
            src="/assets/illustrations/logo_emblem.svg"
            alt="Teresina Crest"
            className="w-10 h-10 object-contain drop-shadow-sm"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
          <div className="flex flex-col">
            <span className="font-heading font-bold text-lg tracking-tight text-on-surface">
              TERESINA
            </span>
            <span className="font-heading text-[10px] uppercase tracking-wider text-primary font-bold">
              1948 – 2003 • Chioggia & Bellaria
            </span>
          </div>
        </div>

        <SettingsToggles />
      </header>

      {/* Main Hero Card Container */}
      <main className="w-full max-w-5xl mx-auto px-4 py-8 flex flex-col gap-8 items-center">
        {/* Visual Hero Panel */}
        <div className="w-full bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-outline-variant/60 shadow-lg flex flex-col lg:flex-row items-center gap-8 overflow-hidden">
          {/* Historical Engraving Viewport */}
          <div className="relative w-full lg:w-1/2 h-72 rounded-xl overflow-hidden bg-surface-container-high border border-outline-variant/40 shadow-inner">
            <img
              src="/assets/illustrations/bragozzo_teresina_chioggia_1952.webp"
              alt="Bragozzo Teresina Chioggia 1952"
              className="w-full h-full object-cover object-center"
              onError={(e) => {
                e.currentTarget.src =
                  'https://lh3.googleusercontent.com/aida/AEtjO1WUsDhYdCwFIXQIyG2PxIdpj1atRIG7to7DiYgP8noebulIG1iGENQpNRAa6RYoAgf44fQXcphJ7tOeQCQAZPEGBB7XwVk5z_QJTM4kM1yzATSEMPy88Y17NdtB7f4SzjkCmGwggP3MRuvGCr-SEdDrEV3iR8sYHxTaeFb2BslCK3toVD5rbUgk8CY8h5N9iiKvZJP8ldVKAz95v7xz-o2aFVEfl4u9ULNwdkC2oTBw9U7KjRCDOXSqOrfG'
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-3 left-3 text-white font-heading text-xs font-bold drop-shadow">
              Bragozzo Tradizionale Chioggiotto • 1948
            </div>
          </div>

          {/* Hero Actions & Title */}
          <div className="w-full lg:w-1/2 flex flex-col gap-4 text-center lg:text-left">
            <div>
              <span className="font-heading text-xs uppercase tracking-widest text-primary font-bold bg-primary/10 px-2.5 py-1 rounded">
                SIMULATORE GENERAZIONALE ADRIATICO
              </span>
              <h1 className="font-heading text-3xl md:text-4xl font-bold text-on-surface tracking-tight mt-2">
                Teresina
              </h1>
              <p className="font-sans text-xs md:text-sm text-on-surface-variant mt-1 leading-relaxed">
                Cinque proprietari. Cinquantacinque anni di mare. Una sola barca di rovere che
                ricorda ogni onda, ogni tempesta e ogni mano al timone.
              </p>
            </div>

            {/* Main Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={handleContinue}
                className="flex-1 py-3.5 bg-primary hover:bg-primary-container text-on-primary rounded-xl font-heading text-xs font-bold uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                <span>
                  {latestSave
                    ? `${strings.title.continueGame} (${latestSave.era.toUpperCase()} ${latestSave.year})`
                    : 'INIZIA LA CAMPAGNA'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowNewGame(!showNewGame)}
                className="px-4 py-3.5 bg-surface-container-high hover:bg-surface-container-highest text-on-surface rounded-xl font-heading text-xs font-bold uppercase tracking-wider transition-all border border-outline-variant/60"
              >
                {strings.title.newLineage}
              </button>
            </div>

            {/* Quick Explore Links */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-outline-variant/30 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab(AppTab.Prologue)}
                className="p-2 bg-surface-container-low hover:bg-surface-container rounded-lg border border-outline-variant/40 font-heading font-semibold text-center flex flex-col items-center gap-1"
              >
                <span className="material-symbols-outlined text-primary text-[18px]">history</span>
                <span>Prólogo 1948</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab(AppTab.Squero)}
                className="p-2 bg-surface-container-low hover:bg-surface-container rounded-lg border border-outline-variant/40 font-heading font-semibold text-center flex flex-col items-center gap-1"
              >
                <span className="material-symbols-outlined text-tertiary text-[18px]">
                  carpenter
                </span>
                <span>The Squero</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab(AppTab.SailEditor)}
                className="p-2 bg-surface-container-low hover:bg-surface-container rounded-lg border border-outline-variant/40 font-heading font-semibold text-center flex flex-col items-center gap-1"
              >
                <span className="material-symbols-outlined text-amber-700 text-[18px]">
                  palette
                </span>
                <span>Editor Vele</span>
              </button>
            </div>
          </div>
        </div>

        {/* New Lineage Configuration Drawer */}
        {showNewGame && (
          <div className="w-full bg-surface-container-low rounded-2xl p-6 border border-outline-variant/60 shadow-md space-y-4">
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-primary">
              {strings.title.configureVoyage}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans text-xs">
              <div>
                <label className="font-heading font-bold text-outline block mb-1">
                  {strings.title.worldSeed}
                </label>
                <input
                  type="text"
                  className="w-full p-2.5 rounded-lg bg-surface border border-outline-variant/60 font-mono text-xs"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                />
              </div>

              <div>
                <label className="font-heading font-bold text-outline block mb-1">
                  {strings.title.openingEra}
                </label>
                <select
                  className="w-full p-2.5 rounded-lg bg-surface border border-outline-variant/60 font-heading text-xs font-semibold"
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
              onClick={handleStartNew}
              className="w-full py-3 bg-primary hover:bg-primary-container text-on-primary rounded-xl font-heading text-xs font-bold uppercase tracking-wider transition-all shadow-md"
            >
              {strings.title.launchLineage}
            </button>
          </div>
        )}

        {/* Saved Lineages Dossiers */}
        {metas.length > 0 && (
          <div className="w-full bg-surface-container-low rounded-2xl p-6 border border-outline-variant/60 shadow-md space-y-3">
            <div className="flex justify-between items-center pb-2 border-b border-outline-variant/30">
              <h3 className="font-heading text-sm font-bold uppercase text-on-surface">
                {strings.title.savedLineages}
              </h3>
              <span className="font-heading text-xs font-bold text-primary">
                {metas.length} Salvataggi
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {metas.map((meta) => {
                const seasonName = strings.common.seasons[meta.season] ?? meta.season
                return (
                  <div
                    key={meta.slotId}
                    className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-sm flex items-center justify-between"
                  >
                    <div className="space-y-0.5">
                      <strong className="font-heading text-xs font-bold text-on-surface block">
                        {meta.name}
                      </strong>
                      <span className="font-sans text-[11px] text-outline block">
                        {meta.era.toUpperCase()} · {strings.common.year} {meta.year} · {seasonName}{' '}
                        {strings.common.day} {meta.day}
                      </span>
                      <span className="font-sans text-[11px] text-primary font-semibold block">
                        🪙 {meta.cash} {strings.common.coins} • {meta.boatHealth}% Barca
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleLoadSlot(meta.slotId)}
                      className="px-3 py-1.5 bg-surface-container hover:bg-surface-container-high rounded-md font-heading text-xs font-bold text-on-surface border border-outline-variant/50"
                    >
                      {strings.common.load}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full px-6 py-4 text-center font-sans text-xs text-outline border-t border-outline-variant/30">
        Teresina © 1948 – 2003 • Bellaria-Igea Marina & Chioggia • Adriatic Life-Sim
      </footer>
    </div>
  )
}
