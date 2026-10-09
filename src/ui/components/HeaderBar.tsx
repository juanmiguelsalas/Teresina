/**
 * Unified Modern Maritime Navigation Header (§12.1).
 *
 * Implements the Stitch design header bar with telemetry HUD,
 * brand crest, era indicator, resources, and persistent global navigation.
 */

import { AppTab, DrawerVisibility, useGameStore } from '../../app/store.js'
import { SettingsToggles } from '../ThemeToggle.js'
import { useTranslation } from '../../i18n/index.js'

export function HeaderBar(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const activeTab = useGameStore((s) => s.activeTab)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const setLogbook = useGameStore((s) => s.setLogbook)
  const setSaveModal = useGameStore((s) => s.setSaveModal)
  const { strings } = useTranslation()

  const { year, season, day } = game.date
  const seasonName = strings.common.seasons[season] ?? season
  const lireAmount = (game.cash * 500).toLocaleString()

  const eraLabel =
    game.era === 'e1'
      ? 'Era I: Vela'
      : game.era === 'e2'
        ? 'Era II: Motoveliero'
        : 'Era III: Motopeschereccio'

  return (
    <header className="fixed top-0 left-0 right-0 w-full z-50 bg-surface-container-low/95 backdrop-blur-md border-b border-outline-variant/60 shadow-[0_2px_12px_rgba(30,27,24,0.06)]">
      <div className="h-20 w-full px-4 sm:px-8 flex items-center justify-between gap-4">
        {/* Brand & Era Indicator */}
        <div className="flex items-center gap-6 min-w-max">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => setActiveTab(AppTab.Title)}
              className="w-10 h-10 rounded-full bg-surface-container-lowest border border-outline-variant/40 flex items-center justify-center p-1 hover:scale-105 transition-transform"
              title={strings.nav.returnTitle}
            >
              <img
                src="/assets/illustrations/logo_emblem.svg"
                alt="Teresina Crest"
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            </button>

            <div className="flex flex-col justify-center">
              <div className="flex items-baseline gap-2.5">
                <span className="font-heading font-bold text-2xl tracking-tight text-on-surface">
                  TERESINA
                </span>
                <span className="font-heading text-[11px] uppercase tracking-wider text-primary font-bold px-2 py-0.5 rounded bg-primary-fixed/30 border border-primary/20">
                  {year} · {eraLabel}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-on-surface-variant font-medium mt-0.5">
                <span className="material-symbols-outlined text-[15px] text-tertiary">
                  water_lux
                </span>
                <span className="capitalize">
                  {seasonName} • {strings.common.day} {day}
                </span>
                <span className="text-outline-variant">•</span>
                <span className="font-heading text-[11px] uppercase tracking-wider text-outline font-semibold">
                  Adriatico Settentrionale
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Real-time HUD Status Stats */}
        <div className="hidden xl:flex items-center gap-4 bg-surface-container-lowest px-4 py-2 rounded-lg border border-outline-variant/40 shadow-sm">
          {/* Treasury */}
          <div className="flex items-center gap-2 pr-4 border-r border-outline-variant/30">
            <div className="w-7 h-7 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-700">
              <span className="material-symbols-outlined text-[17px]">monetization_on</span>
            </div>
            <div className="flex flex-col">
              <span className="font-heading text-[10px] tracking-wider text-outline uppercase font-semibold">
                {strings.common.coins}
              </span>
              <span className="font-heading text-xs font-bold text-on-surface">
                {game.cash} • {lireAmount} L.
              </span>
            </div>
          </div>

          {/* Cambiali */}
          <div className="flex items-center gap-2 px-3 border-r border-outline-variant/30">
            <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[17px]">history_edu</span>
            </div>
            <div className="flex flex-col">
              <span className="font-heading text-[10px] tracking-wider text-outline uppercase font-semibold">
                {strings.common.cambiali}
              </span>
              <span className="font-heading text-xs font-bold text-primary">
                {game.notes.length > 0 ? `${game.notes.length} attive` : 'Nessun debito'}
              </span>
            </div>
          </div>

          {/* Morale */}
          <div className="flex items-center gap-2 px-3 border-r border-outline-variant/30">
            <div className="w-7 h-7 rounded-full bg-tertiary/10 flex items-center justify-center text-tertiary">
              <span className="material-symbols-outlined text-[17px]">family_restroom</span>
            </div>
            <div className="flex flex-col">
              <span className="font-heading text-[10px] tracking-wider text-outline uppercase font-semibold">
                Morale Equipaggio
              </span>
              <span className="font-heading text-xs font-bold text-on-surface">
                {game.reputation.fleet ?? 74}% (Stabile)
              </span>
            </div>
          </div>

          {/* Fleet Signal */}
          <div className="flex items-center gap-2 pl-2">
            <div className="w-7 h-7 rounded-full bg-secondary/15 flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[17px]">sailing</span>
            </div>
            <div className="flex flex-col">
              <span className="font-heading text-[10px] tracking-wider text-outline uppercase font-semibold">
                Segnale Flotta
              </span>
              <span className="font-sans text-xs font-semibold text-on-surface-variant">
                Barche in uscita
              </span>
            </div>
          </div>
        </div>

        {/* Navigation tabs and system controls */}
        <div className="flex items-center gap-3">
          <nav className="flex items-center gap-1 bg-surface-container-high/70 p-1 rounded-lg border border-outline-variant/50">
            <button
              type="button"
              onClick={() => setActiveTab(AppTab.SeaTable)}
              className={`px-3 py-1.5 rounded-md font-heading text-xs font-semibold transition-all ${
                activeTab === AppTab.SeaTable || activeTab === AppTab.Game
                  ? 'bg-primary text-on-primary shadow-sm border border-primary font-bold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              {strings.nav.seaTable}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab(AppTab.Harbor)}
              className={`px-3 py-1.5 rounded-md font-heading text-xs font-semibold transition-all ${
                activeTab === AppTab.Harbor
                  ? 'bg-primary text-on-primary shadow-sm border border-primary font-bold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              {strings.nav.harbor}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab(AppTab.Squero)}
              className={`px-3 py-1.5 rounded-md font-heading text-xs font-semibold transition-all ${
                activeTab === AppTab.Squero
                  ? 'bg-primary text-on-primary shadow-sm border border-primary font-bold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              {strings.nav.squero}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab(AppTab.SailEditor)}
              className={`px-3 py-1.5 rounded-md font-heading text-xs font-semibold transition-all ${
                activeTab === AppTab.SailEditor
                  ? 'bg-primary text-on-primary shadow-sm border border-primary font-bold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              {strings.nav.sailEditor}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab(AppTab.Prologue)}
              className={`px-3 py-1.5 rounded-md font-heading text-xs font-semibold transition-all ${
                activeTab === AppTab.Prologue
                  ? 'bg-primary text-on-primary shadow-sm border border-primary font-bold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              {strings.nav.prologue}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab(AppTab.Lab)}
              className={`px-3 py-1.5 rounded-md font-heading text-xs font-semibold transition-all ${
                activeTab === AppTab.Lab
                  ? 'bg-primary text-on-primary shadow-sm border border-primary font-bold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              {strings.nav.lab}
            </button>
          </nav>

          {/* Quick Action Drawer Buttons */}
          <div className="flex items-center gap-1.5 pl-2 border-l border-outline-variant/50">
            <button
              type="button"
              onClick={() => setLogbook(DrawerVisibility.Toggle)}
              aria-label="Diario di Bordo"
              className="px-2.5 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high text-on-surface font-heading text-xs font-semibold border border-outline-variant/50 flex items-center gap-1.5 transition-colors"
              title={strings.logbook.title}
            >
              <span className="material-symbols-outlined text-[17px] text-tertiary">menu_book</span>
              <span className="hidden md:inline">{strings.logbook.title}</span>
            </button>

            <button
              type="button"
              onClick={() => setSaveModal(DrawerVisibility.Open)}
              aria-label="Salvar Partida"
              className="p-1.5 rounded-md bg-surface-container hover:bg-surface-container-high text-on-surface font-heading text-xs font-semibold border border-outline-variant/50 flex items-center justify-center transition-colors"
              title={strings.common.save}
            >
              <span className="material-symbols-outlined text-[18px]">save</span>
            </button>

            <SettingsToggles />
          </div>
        </div>
      </div>
    </header>
  )
}
