/**
 * Diegetic leather strap header and navigation bar (§12.1).
 *
 * Renders the top leather band across the captain's desk with
 * coin pouch, chronometer readout, vessel integrity, and brass drawer buttons.
 */

import { BookOpen, Coins, Compass, FlaskConical, HardDrive, LifeBuoy } from 'lucide-react'
import { AppTab, DrawerVisibility, useGameStore } from '../../app/store.js'
import { SettingsToggles } from '../ThemeToggle.js'
import { useTranslation } from '../../i18n/index.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from './BrassButton.js'

export function HeaderBar(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const setLogbook = useGameStore((s) => s.setLogbook)
  const setSaveModal = useGameStore((s) => s.setSaveModal)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()

  const { year, season, day } = game.date
  const activeEra = game.era.toUpperCase()
  const seasonName = strings.common.seasons[season] ?? season
  const conditionAvg = Math.round(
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
    <header className="header-bar">
      <div className="header-bar-inner">
        {/* Title & Era Chronometer Tag */}
        <div className="header-brand">
          <h1 className="header-title">{strings.nav.title}</h1>
          <span className="chip-chronometer">
            <span className="font-serif">⚓ {activeEra}</span> · {year} · {seasonName}{' '}
            {strings.common.day.toLowerCase()} {day}
          </span>
        </div>

        {/* Resources: Coin Pouch, Notes, Boat Condition */}
        <div className="header-resources">
          <span title={strings.nav.cashTooltip} className="chip-pouch">
            <Coins size={14} aria-hidden="true" />
            <strong>{game.cash}</strong> {strings.common.coins}
          </span>

          <span title={strings.nav.notesTooltip} className="chip-captain">
            <Compass size={14} aria-hidden="true" />
            <strong>{game.notes.length}</strong> {strings.common.cambiali}
          </span>

          <span title={strings.nav.boatTooltip} className="chip-chronometer">
            <LifeBuoy size={14} aria-hidden="true" />
            <strong>{conditionAvg}%</strong> {strings.common.boat}
          </span>
        </div>

        {/* Diegetic Actions: Save Archive, Logbook Folio, Lab */}
        <div className="header-actions">
          <BrassButton
            variant={BrassButtonVariant.Secondary}
            size={BrassButtonSize.Small}
            icon={<HardDrive size={14} aria-hidden="true" />}
            onClick={handleOpenSave}
            title={strings.nav.openSave}
          >
            {strings.common.save}
          </BrassButton>

          <BrassButton
            variant={BrassButtonVariant.Secondary}
            size={BrassButtonSize.Small}
            icon={<BookOpen size={14} aria-hidden="true" />}
            onClick={handleOpenLogbook}
            title={strings.nav.openLogbook}
          >
            {strings.logbook.title}
          </BrassButton>

          <BrassButton
            variant={BrassButtonVariant.Wood}
            size={BrassButtonSize.Small}
            icon={<FlaskConical size={14} aria-hidden="true" />}
            onClick={handleOpenLab}
            title={strings.nav.switchLab}
          >
            {strings.nav.labButton}
          </BrassButton>

          <SettingsToggles />
        </div>
      </div>
    </header>
  )
}
