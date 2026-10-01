/**
 * Top navigation and status bar (§12.1 HUD).
 *
 * Displays active game date, family treasury, vessel integrity,
 * and quick-access drawers (Logbook, Settings, and Lab mode toggle).
 */

import { BookOpen, Coins, Compass, FlaskConical, HardDrive, LifeBuoy } from 'lucide-react'
import { AppTab, DrawerVisibility, useGameStore } from '../../app/store.js'
import { SettingsToggles } from '../ThemeToggle.js'
import { useTranslation } from '../../i18n/index.js'

export function HeaderBar(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const setLogbook = useGameStore((s) => s.setLogbook)
  const setSaveModal = useGameStore((s) => s.setSaveModal)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()

  const { year, season, day } = game.date
  const activeEra = game.era.toUpperCase()
  const seasonName = strings.common.seasons[season] ?? season
  const conditionAverage = Math.round(
    (game.boat.condition.hull +
      game.boat.condition.rigging +
      game.boat.condition.sails +
      game.boat.condition.gear) /
      4,
  )

  const handleOpenLogbook = (): void => {
    setLogbook(DrawerVisibility.Toggle)
  }

  const handleOpenSave = (): void => {
    setSaveModal(DrawerVisibility.Open)
  }

  const handleOpenLab = (): void => {
    setActiveTab(AppTab.Lab)
  }

  return (
    <header className="header-bar panel" style={{ marginBottom: '1rem' }}>
      <div className="header-bar-inner">
        <div className="header-brand">
          <h1 className="header-title">{strings.nav.title}</h1>
          <span className="chip chip-date">
            {activeEra} · {year} · {seasonName} {strings.common.day.toLowerCase()} {day}
          </span>
        </div>

        <div className="header-resources">
          <span title={strings.nav.cashTooltip} className="chip chip-coins">
            <Coins size={15} color="var(--ochre)" aria-hidden="true" />
            <strong>{game.cash}</strong> {strings.common.coins}
          </span>

          <span title={strings.nav.notesTooltip} className="chip chip-notes">
            <Compass size={15} color="var(--terracotta)" aria-hidden="true" />
            <strong>{game.notes.length}</strong> {strings.common.cambiali}
          </span>

          <span title={strings.nav.boatTooltip} className="chip chip-boat">
            <LifeBuoy size={15} color="var(--sea-green)" aria-hidden="true" />
            <strong>{conditionAverage}%</strong> {strings.common.boat}
          </span>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn"
            onClick={handleOpenSave}
            title={strings.nav.openSave}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <HardDrive size={15} aria-hidden="true" />
            {strings.common.save}
          </button>

          <button
            type="button"
            className="btn"
            onClick={handleOpenLogbook}
            title={strings.nav.openLogbook}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <BookOpen size={15} aria-hidden="true" />
            {strings.logbook.title}
          </button>

          <button
            type="button"
            className="btn"
            onClick={handleOpenLab}
            title={strings.nav.switchLab}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <FlaskConical size={15} aria-hidden="true" />
            {strings.nav.labButton}
          </button>

          <SettingsToggles />
        </div>
      </div>
    </header>
  )
}
