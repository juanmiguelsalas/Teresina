/**
 * Sea Table Screen - Sortie Navigation (§5.3, §12.2).
 *
 * Implements the Stitch Sea Table layout:
 * - 8-block daylight track (04:00 to 20:00) with current hour badge
 * - Tension Barometer with danger thresholds (0 Bonaccia to 10 Fortunale)
 * - Tactical Wind & Weather Card with compass vector
 * - Pixi navigation canvas with brass bezel framing
 * - Fish-well cargo hold with live fish catch triage
 * - Interactive helm controls (Tirare la Rete, Rientro in Porto, Alleggerire Carico).
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { blockClock } from '../lab.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import type { Wind } from '../../core/types.js'
import { getSpeciesName, useTranslation } from '../../i18n/index.js'

export function SeaTableScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const stepSea = useGameStore((s) => s.stepSea)
  const concludeSortie = useGameStore((s) => s.concludeSortie)
  const emitted = useGameStore((s) => s.emitted)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { lang } = useTranslation()

  const sortie = game.sortie
  const [selectedKeeps, setSelectedKeeps] = useState<string[]>([])

  if (!sortie) {
    return (
      <div className="w-full flex-1 flex flex-col pt-24 items-center justify-center p-8 text-center bg-background text-on-surface">
        <div className="p-8 bg-surface-container-lowest rounded-2xl border border-outline-variant/60 shadow-md max-w-lg space-y-4">
          <div className="w-14 h-14 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center">
            <span className="material-symbols-outlined text-[32px]">sailing</span>
          </div>
          <h2 className="font-heading text-xl font-bold text-on-surface">
            Nessuna Uscita in Mare Attiva
          </h2>
          <p className="font-sans text-xs text-on-surface-variant leading-relaxed">
            Il Bragozzo Teresina è ormeggiato nel porto-canale di Bellaria. Pianifica la prossima
            uscita all'alba o visita lo Squero per la manutenzione delle vele.
          </p>
          <div className="flex gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={() => setActiveTab(AppTab.Squero)}
              className="px-4 py-2 bg-surface-container hover:bg-surface-container-high rounded-lg font-heading text-xs font-bold text-on-surface border border-outline-variant/50"
            >
              Visita lo Squero
            </button>
            <button
              type="button"
              onClick={() => setActiveTab(AppTab.Harbor)}
              className="px-4 py-2 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-heading text-xs font-bold"
            >
              Borgo & Porto
            </button>
          </div>
        </div>
      </div>
    )
  }

  const currentBlock = sortie.block
  const currentWind: Wind = sortie.prevailingWind
  const holdCount = sortie.hold.length
  const holdMax = game.boat.hold
  const currentHaul = sortie.currentHaul ?? []
  const hasPendingHaul = currentHaul.length > 0
  const isStorm = sortie.tension >= 10 || sortie.pendingStorm !== undefined
  const isStranded = sortie.phase === 'stranded'
  const isSunk = sortie.phase === 'sunk'
  const isTerminated = isStranded || isSunk

  const handleHaul = (): void => {
    stepSea({ type: 'HAUL' })
  }

  const handleReturn = (): void => {
    stepSea({ type: 'RETURN' })
  }

  const handleLighten = (): void => {
    stepSea({ type: 'STORM_CHOICE', lighten: true })
  }

  const handleConclude = (): void => {
    concludeSortie()
  }

  const handleConfirmCatch = (): void => {
    stepSea({
      type: 'SELECT_CATCH',
      keep: selectedKeeps,
    })
    setSelectedKeeps([])
  }

  const toggleKeep = (cardId: string): void => {
    if (selectedKeeps.includes(cardId)) {
      setSelectedKeeps(selectedKeeps.filter((id) => id !== cardId))
      return
    }
    setSelectedKeeps([...selectedKeeps, cardId])
  }

  return (
    <div className="w-full flex-1 flex flex-col pt-20 bg-background text-on-surface">
      <div className="relative w-full px-4 sm:px-8 py-4 flex flex-col gap-5 max-w-7xl mx-auto">
        {/* 1. Daylight Timeline & Tension Header HUD Banner */}
        <section className="relative z-10 w-full bg-surface-container-high rounded-xl p-4 border border-outline-variant/60 shadow-sm flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-5">
          {/* Timeline 8 Blocks */}
          <div className="flex flex-col gap-1 min-w-max">
            <div className="flex items-center justify-between">
              <span className="font-heading text-[11px] uppercase tracking-wider text-on-surface font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-primary">schedule</span>
                Daylight Timeline • 04:00 to 20:00
              </span>
              <span className="font-heading text-[11px] text-primary font-bold bg-primary-fixed/40 px-2 py-0.5 rounded">
                Blocco {currentBlock}: {blockClock(currentBlock)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 pt-1 overflow-x-auto">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((b) => {
                const isPast = b < currentBlock
                const isCurrent = b === currentBlock
                const isLate = b >= 6
                return (
                  <div
                    key={b}
                    className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg border transition-all ${
                      isCurrent
                        ? 'bg-primary text-on-primary shadow font-bold border-primary'
                        : isPast
                          ? 'bg-surface-container text-on-surface border-outline-variant/60'
                          : 'bg-surface-container-lowest text-on-surface border-outline-variant/50'
                    }`}
                  >
                    <span className="font-heading text-xs font-bold">
                      {isCurrent ? `B${b} • Ora` : `B${b}`}
                    </span>
                    <span className="font-heading text-[10px] opacity-80">{blockClock(b)}</span>
                    {isPast && (
                      <span className="material-symbols-outlined text-[13px] text-tertiary font-bold">
                        check
                      </span>
                    )}
                    {isCurrent && (
                      <span className="material-symbols-outlined text-[13px] text-white font-bold">
                        navigation
                      </span>
                    )}
                    {isLate && !isPast && !isCurrent && (
                      <span className="material-symbols-outlined text-[13px] text-red-600 font-bold">
                        dark_mode
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Tension Barometer */}
          <div className="flex-1 max-w-xl flex flex-col gap-1.5 bg-surface-container-lowest p-3 rounded-lg border border-outline-variant/50 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[17px] text-tertiary">air</span>
                <span className="font-heading text-xs uppercase tracking-widest text-on-surface font-bold">
                  Barometro Tensione Adriatica
                </span>
              </div>
              <span className="font-heading text-xs text-on-surface font-bold bg-surface-container px-2 py-0.5 rounded border border-outline-variant/40">
                Tensione: <span className="text-primary font-bold">{sortie.tension} / 10</span>
              </span>
            </div>

            <div className="w-full bg-surface-container-high h-4 rounded overflow-hidden flex border border-outline-variant/40">
              <div
                className={`h-full transition-all rounded ${
                  sortie.tension >= 7
                    ? 'bg-red-600'
                    : sortie.tension >= 4
                      ? 'bg-amber-500'
                      : 'bg-emerald-600'
                }`}
                style={{ width: `${Math.min(100, sortie.tension * 10)}%` }}
              />
            </div>
            <div className="w-full flex justify-between font-heading text-[10px] font-bold text-outline">
              <span>0 Bonaccia</span>
              <span>5 Brezza Tesa</span>
              <span>7 Limite Tonino</span>
              <span className="text-red-700 uppercase">10 Fortunale</span>
            </div>
          </div>
        </section>

        {/* 2. Main Three-Column Board */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Wind & Telemetry (3 cols) */}
          <aside className="lg:col-span-3 flex flex-col gap-4">
            {/* Wind Card */}
            <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/50 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-outline-variant/30 pb-2">
                <div className="flex items-center gap-1.5 font-heading text-xs uppercase font-bold text-on-surface">
                  <span className="material-symbols-outlined text-[18px] text-primary">
                    explore
                  </span>
                  <span>Vento Vigente</span>
                </div>
                <span className="font-heading text-[10px] font-bold px-2 py-0.5 rounded bg-primary/10 text-primary uppercase">
                  Forza {currentWind.strength}
                </span>
              </div>

              <div className="p-3 bg-surface-container-low rounded-lg border border-outline-variant/30 space-y-2">
                <div className="font-heading text-lg font-bold text-on-surface">
                  {currentWind.direction.toUpperCase()} ({currentWind.strength}B)
                </div>
                <p className="font-sans text-xs text-on-surface-variant">
                  {currentWind.direction !== 'calm'
                    ? 'Raffiche costiere con rotazione al largo.'
                    : 'Calma piatta.'}
                </p>
              </div>

              <div className="font-sans text-xs space-y-1.5 pt-1">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Fase Sortie:</span>
                  <span className="font-heading font-bold text-primary capitalize">
                    {sortie.phase}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Paranza Partner:</span>
                  <span className="font-heading font-bold text-on-surface">L'Assunta (Tonino)</span>
                </div>
              </div>
            </div>

            {/* Tactical Action Commands */}
            <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/50 shadow-sm space-y-2.5">
              <div className="font-heading text-xs uppercase font-bold text-primary tracking-wider">
                Ordini di Manovra
              </div>

              {!isTerminated && !hasPendingHaul && (
                <>
                  <button
                    type="button"
                    onClick={handleHaul}
                    disabled={currentBlock >= 7}
                    className="w-full py-2.5 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-heading text-xs font-bold tracking-wider uppercase transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[18px]">catching_pokemon</span>
                    <span>TIRA LA RETE (PESCA)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReturn}
                    className="w-full py-2.5 bg-secondary hover:bg-secondary-container text-on-secondary rounded-lg font-heading text-xs font-bold tracking-wider uppercase transition-all shadow-sm flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">anchor</span>
                    <span>ROTTA DI RIENTRO IN PORTO</span>
                  </button>
                </>
              )}

              {isStorm && (
                <button
                  type="button"
                  onClick={handleLighten}
                  className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-heading text-xs font-bold uppercase transition-all shadow-sm"
                >
                  ALLEGGIRISCI IL CARICO
                </button>
              )}

              {isTerminated && (
                <button
                  type="button"
                  onClick={handleConclude}
                  className="w-full py-3 bg-red-700 hover:bg-red-800 text-white rounded-lg font-heading text-xs font-bold uppercase transition-all shadow-md"
                >
                  CONCLUDI SORTIE
                </button>
              )}
            </div>
          </aside>

          {/* Center Column: Pixi Navigation Stage & Chart (6 cols) */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/50 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between pb-1.5 border-b border-outline-variant/30">
                <span className="font-heading text-xs uppercase font-bold text-on-surface">
                  Carta Nautica & Visore di Rotta
                </span>
                <span className="font-heading text-[11px] text-tertiary font-bold">
                  Acque di Bellaria • Prof. 14 - 32 m
                </span>
              </div>

              {/* Pixi Stage Viewport */}
              <div className="relative w-full h-[360px] rounded-lg overflow-hidden border border-outline-variant/60 shadow-inner bg-black">
                <PixiStage
                  boat={game.boat}
                  sails={game.sail}
                  scars={game.scars}
                  era={game.era}
                  sceneType="sea"
                  tension={sortie.tension}
                  windStrength={currentWind.strength}
                />
              </div>

              {/* Haul Triage Modal Panel */}
              {hasPendingHaul && (
                <div className="p-4 bg-surface-container-high rounded-xl border border-primary/40 shadow-md space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="font-heading text-xs uppercase font-bold text-primary">
                      Salpata Rete: Seleziona Pescato da Conservare
                    </span>
                    <span className="font-heading text-xs text-on-surface">
                      Stiva: {holdCount + selectedKeeps.length}/{holdMax}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {currentHaul.map((hauled) => {
                      const isSelected = selectedKeeps.includes(hauled.cardId)
                      const card = hauled.card
                      const isFish = card.kind === 'fish'
                      const spName = isFish ? getSpeciesName(lang, card.id) : card.id
                      return (
                        <button
                          key={hauled.cardId}
                          type="button"
                          onClick={() => toggleKeep(hauled.cardId)}
                          className={`p-2.5 rounded-lg border text-left flex flex-col gap-1 transition-all ${
                            isSelected
                              ? 'bg-primary text-on-primary border-primary shadow'
                              : 'bg-surface hover:bg-surface-container border-outline-variant/40'
                          }`}
                        >
                          <div className="font-heading text-xs font-bold capitalize">{spName}</div>
                          <div className="font-sans text-[11px] opacity-80">
                            {isFish ? `Taglia ${card.size}` : 'Speciale'}
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleConfirmCatch}
                    className="w-full py-2.5 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-heading text-xs font-bold uppercase tracking-wider"
                  >
                    STIVA IL PESCATO SELEZIONATO
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Fish Well & Log (3 cols) */}
          <aside className="lg:col-span-3 flex flex-col gap-4">
            {/* Cargo Hold */}
            <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/50 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-outline-variant/30 pb-2">
                <span className="font-heading text-xs uppercase font-bold text-on-surface">
                  Stiva Pescato
                </span>
                <span className="font-heading text-xs font-bold text-primary">
                  {holdCount} / {holdMax} Casse
                </span>
              </div>

              {sortie.hold.length === 0 ? (
                <div className="p-4 bg-surface-container-low rounded-lg text-center font-sans text-xs text-outline">
                  Stiva vuota. Cala le reti per iniziare a pescare.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {sortie.hold.map((c, i) => (
                    <div
                      key={c.cardId ?? i}
                      className="p-2 bg-surface rounded border border-outline-variant/30 flex justify-between items-center text-xs font-sans"
                    >
                      <span className="font-semibold capitalize">
                        {getSpeciesName(lang, c.species)}
                      </span>
                      <span className="text-outline">Taglia {c.size}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Live Navigation Event Ticker */}
            <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/50 shadow-sm space-y-2">
              <span className="font-heading text-xs uppercase font-bold text-outline">
                Registro di Navigazione
              </span>
              <div className="space-y-1.5 text-xs font-sans max-h-40 overflow-y-auto">
                {emitted.slice(-4).map((e, idx) => (
                  <div key={idx} className="p-1.5 bg-surface rounded text-on-surface-variant">
                    {e.type === 'STORM' ? `Tempesta: ${e.damage} danni` : `Evento: ${e.type}`}
                  </div>
                ))}
                {emitted.length === 0 && (
                  <div className="text-outline">Rotte tracciate regolarmente.</div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
