import { AppTab, DrawerVisibility, useGameStore } from '../../app/store.js'
import { SettingsToggles } from '../ThemeToggle.js'
import { useTranslation } from '../../i18n/index.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from './BrassButton.js'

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
    <header className="header-bar">
      <div className="header-bar-inner">
        {/* Brand & Era Indicator */}
        <div className="header-brand">
          <button
            type="button"
            onClick={() => setActiveTab(AppTab.Title)}
            className="w-10 h-10 rounded-full flex items-center justify-center p-1 pointer transition-transform hover:scale-105"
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

          <div className="flex flex-col">
            <div className="flex items-baseline gap-2">
              <span className="header-title">TERESINA</span>
              <span className="chip-captain font-tabular text-xs">
                {year} · {eraLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-soft font-serif">
              <span className="capitalize">
                {seasonName} • {strings.common.day} {day}
              </span>
              <span>•</span>
              <span className="text-xs uppercase tracking-wider">Adriatico Settentrionale</span>
            </div>
          </div>
        </div>

        {/* Real-time HUD Status Stats */}
        <div className="header-resources hidden xl:flex">
          {/* Treasury */}
          <div className="chip-pouch font-tabular">
            <span className="material-symbols-outlined text-[16px]">monetization_on</span>
            <span>
              {game.cash} {strings.common.coins} ({lireAmount} L.)
            </span>
          </div>

          {/* Cambiali */}
          <div className="chip-notes font-tabular">
            <span className="material-symbols-outlined text-[16px]">history_edu</span>
            <span>
              {game.notes.length > 0
                ? `${game.notes.length} ${strings.common.cambiali}`
                : 'Senza Debiti'}
            </span>
          </div>

          {/* Morale */}
          <div className="chip-captain font-serif">
            <span className="material-symbols-outlined text-[16px]">family_restroom</span>
            <span>Morale: {game.reputation.fleet ?? 74}%</span>
          </div>
        </div>

        {/* Navigation tabs and system controls */}
        <div className="header-actions">
          <nav className="flex items-center gap-1">
            <BrassButton
              variant={
                activeTab === AppTab.SeaTable || activeTab === AppTab.Game
                  ? BrassButtonVariant.Primary
                  : BrassButtonVariant.Secondary
              }
              size={BrassButtonSize.Small}
              onClick={() => setActiveTab(AppTab.SeaTable)}
            >
              {strings.nav.seaTable}
            </BrassButton>

            <BrassButton
              variant={
                activeTab === AppTab.Harbor
                  ? BrassButtonVariant.Primary
                  : BrassButtonVariant.Secondary
              }
              size={BrassButtonSize.Small}
              onClick={() => setActiveTab(AppTab.Harbor)}
            >
              {strings.nav.harbor}
            </BrassButton>

            <BrassButton
              variant={
                activeTab === AppTab.Squero
                  ? BrassButtonVariant.Primary
                  : BrassButtonVariant.Secondary
              }
              size={BrassButtonSize.Small}
              onClick={() => setActiveTab(AppTab.Squero)}
            >
              {strings.nav.squero}
            </BrassButton>

            <BrassButton
              variant={
                activeTab === AppTab.SailEditor
                  ? BrassButtonVariant.Primary
                  : BrassButtonVariant.Secondary
              }
              size={BrassButtonSize.Small}
              onClick={() => setActiveTab(AppTab.SailEditor)}
            >
              {strings.nav.sailEditor}
            </BrassButton>

            <BrassButton
              variant={
                activeTab === AppTab.Prologue
                  ? BrassButtonVariant.Primary
                  : BrassButtonVariant.Secondary
              }
              size={BrassButtonSize.Small}
              onClick={() => setActiveTab(AppTab.Prologue)}
            >
              {strings.nav.prologue}
            </BrassButton>

            <BrassButton
              variant={
                activeTab === AppTab.Lab ? BrassButtonVariant.Primary : BrassButtonVariant.Secondary
              }
              size={BrassButtonSize.Small}
              onClick={() => setActiveTab(AppTab.Lab)}
            >
              {strings.nav.lab}
            </BrassButton>
          </nav>

          {/* Quick Action Drawer Buttons */}
          <div className="flex items-center gap-1.5 pl-2">
            <BrassButton
              variant={BrassButtonVariant.Wood}
              size={BrassButtonSize.Small}
              onClick={() => setLogbook(DrawerVisibility.Toggle)}
              title={strings.logbook.title}
            >
              📖 <span className="hidden md:inline">{strings.logbook.title}</span>
            </BrassButton>

            <BrassButton
              variant={BrassButtonVariant.Wood}
              size={BrassButtonSize.Small}
              onClick={() => setSaveModal(DrawerVisibility.Open)}
              title={strings.common.save}
            >
              💾
            </BrassButton>

            <SettingsToggles />
          </div>
        </div>
      </div>
    </header>
  )
}
