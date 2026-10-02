/**
 * Main game screen router and diegetic desk shell (§12.1).
 *
 * Coordinates daily phase transitions atop the captain's oak desk:
 *   Dawn/Forecast ──► Prep ──► Sea Table ──► Market ──► Night ──► Dawn
 *         │
 *         └────────► Land Day ───────────────────────► Night ──► Dawn
 */

import { BookOpen, FlaskConical, HardDrive } from 'lucide-react'
import { AppTab, DrawerVisibility, useGameStore } from '../../app/store.js'
import { HeaderBar } from './HeaderBar.js'
import { LogbookDrawer } from './LogbookDrawer.js'
import { SaveModal } from './SaveModal.js'
import { DawnScreen } from '../screens/DawnScreen.js'
import { SortiePrepScreen } from '../screens/SortiePrepScreen.js'
import { SeaTableScreen } from '../screens/SeaTableScreen.js'
import { MarketScreen } from '../screens/MarketScreen.js'
import { NightScreen } from '../screens/NightScreen.js'
import { LandScreen } from '../screens/LandScreen.js'
import { SettlementScreen } from '../screens/SettlementScreen.js'
import { useTranslation } from '../../i18n/index.js'

export function GameShell(): JSX.Element {
  const phase = useGameStore((s) => s.game.phase)
  const setLogbook = useGameStore((s) => s.setLogbook)
  const setSaveModal = useGameStore((s) => s.setSaveModal)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()

  const renderActiveScreen = (): JSX.Element => {
    switch (phase) {
      case 'dawn':
      case 'forecast':
      case 'decide':
        return <DawnScreen />
      case 'prep':
        return <SortiePrepScreen />
      case 'sea':
        return <SeaTableScreen />
      case 'market':
        return <MarketScreen />
      case 'night':
        return <NightScreen />
      case 'land':
        return <LandScreen />
      case 'settlement':
        return <SettlementScreen />
      default:
        return <DawnScreen />
    }
  }

  return (
    <div className="game-shell desk-viewport">
      <HeaderBar />
      <main className="main-content">{renderActiveScreen()}</main>

      {/* Bottom Brass Rail with Drawer Pull Tabs */}
      <nav className="bottom-brass-rail" aria-label="Desk Drawers">
        <button
          type="button"
          className="drawer-pull-tab"
          onClick={() => setLogbook(DrawerVisibility.Toggle)}
        >
          <BookOpen size={12} className="margin-right-xs" aria-hidden="true" />
          {strings.logbook.title}
        </button>

        <button
          type="button"
          className="drawer-pull-tab"
          onClick={() => setSaveModal(DrawerVisibility.Open)}
        >
          <HardDrive size={12} className="margin-right-xs" aria-hidden="true" />
          {strings.common.save}
        </button>

        <button
          type="button"
          className="drawer-pull-tab"
          onClick={() => setActiveTab(AppTab.Lab)}
        >
          <FlaskConical size={12} className="margin-right-xs" aria-hidden="true" />
          {strings.nav.labButton}
        </button>
      </nav>

      <LogbookDrawer />
      <SaveModal />
    </div>
  )
}
