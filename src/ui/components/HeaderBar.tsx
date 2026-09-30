/**
 * Top navigation and status bar (§12.1 HUD).
 *
 * Displays active game date, family treasury, vessel integrity,
 * and quick-access drawers (Logbook, Settings, and Lab mode toggle).
 */

import { BookOpen, Coins, Compass, FlaskConical, HardDrive, LifeBuoy } from 'lucide-react'
import { AppTab, DrawerVisibility, useGameStore } from '../../app/store.js'
import { SettingsToggles } from '../ThemeToggle.js'

export function HeaderBar(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const setLogbook = useGameStore((s) => s.setLogbook)
  const setSaveModal = useGameStore((s) => s.setSaveModal)
  const setActiveTab = useGameStore((s) => s.setActiveTab)

  const { year, season, day } = game.date
  const activeEra = game.era.toUpperCase()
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
        <div className="flex" style={{ alignItems: 'center', gap: '1rem' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'var(--text-xl)' }}>Teresina</h1>
            <span className="chip" style={{ fontSize: 'var(--text-xs)' }}>
              {activeEra} · {year} · {season} day {day}
            </span>
          </div>

          <div className="flex" style={{ gap: '1.25rem', alignItems: 'center' }}>
            <span
              title="Family cash in hand"
              className="flex"
              style={{ alignItems: 'center', gap: '0.35rem' }}
            >
              <Coins size={16} color="var(--ochre)" aria-hidden="true" />
              <strong>{game.cash}</strong> coins
            </span>

            <span
              title="Outstanding promissory notes"
              className="flex"
              style={{ alignItems: 'center', gap: '0.35rem' }}
            >
              <Compass size={16} color="var(--terracotta)" aria-hidden="true" />
              <strong>{game.notes.length}</strong> cambiali
            </span>

            <span
              title="Average vessel condition"
              className="flex"
              style={{ alignItems: 'center', gap: '0.35rem' }}
            >
              <LifeBuoy size={16} color="var(--sea-green)" aria-hidden="true" />
              <strong>{conditionAverage}%</strong> boat
            </span>
          </div>
        </div>

        <div className="flex" style={{ alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn"
            onClick={handleOpenSave}
            title="Save / Load slots"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <HardDrive size={15} aria-hidden="true" />
            Save
          </button>

          <button
            type="button"
            className="btn"
            onClick={handleOpenLogbook}
            title="Open ship logbook (L)"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <BookOpen size={15} aria-hidden="true" />
            Logbook
          </button>

          <button
            type="button"
            className="btn"
            onClick={handleOpenLab}
            title="Switch to M1 debug sortie lab"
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
