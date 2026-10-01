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
      <div
        className="flex"
        style={{
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div className="flex" style={{ alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 'var(--text-xl)',
                fontFamily: 'var(--font-title)',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                background: 'linear-gradient(180deg, #ffffff 30%, #fde68a 70%, #d97706 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {strings.nav.title}
            </h1>
            <span
              className="chip"
              style={{
                fontSize: 'var(--text-xs)',
                letterSpacing: '0.06em',
                marginTop: '0.2rem',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                background: 'rgba(56, 189, 248, 0.08)',
                color: '#38bdf8',
              }}
            >
              {activeEra} · {year} · {seasonName} {strings.common.day.toLowerCase()} {day}
            </span>
          </div>

          <div className="flex" style={{ gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <span
              title={strings.nav.cashTooltip}
              className="chip"
              style={{
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.75rem',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                background: 'rgba(245, 158, 11, 0.1)',
                color: '#fef08a',
                boxShadow: '0 0 12px rgba(245, 158, 11, 0.12)',
              }}
            >
              <Coins size={15} color="var(--ochre)" aria-hidden="true" />
              <strong>{game.cash}</strong> {strings.common.coins}
            </span>

            <span
              title={strings.nav.notesTooltip}
              className="chip"
              style={{
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.75rem',
                border: '1px solid rgba(244, 63, 94, 0.35)',
                background: 'rgba(244, 63, 94, 0.1)',
                color: '#fecdd3',
                boxShadow: '0 0 12px rgba(244, 63, 94, 0.12)',
              }}
            >
              <Compass size={15} color="var(--terracotta)" aria-hidden="true" />
              <strong>{game.notes.length}</strong> {strings.common.cambiali}
            </span>

            <span
              title={strings.nav.boatTooltip}
              className="chip"
              style={{
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.75rem',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                background: 'rgba(16, 185, 129, 0.1)',
                color: '#a7f3d0',
                boxShadow: '0 0 12px rgba(16, 185, 129, 0.12)',
              }}
            >
              <LifeBuoy size={15} color="var(--sea-green)" aria-hidden="true" />
              <strong>{conditionAverage}%</strong> {strings.common.boat}
            </span>
          </div>
        </div>

        <div className="flex" style={{ alignItems: 'center', gap: '0.75rem' }}>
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
            Lab
          </button>

          <SettingsToggles />
        </div>
      </div>
    </header>
  )
}
