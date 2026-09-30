/**
 * Main game screen router and shell (§12.1).
 *
 * Coordinates daily phase transitions:
 *   Dawn/Forecast ──► Prep ──► Sea Table ──► Market ──► Night ──► Dawn
 *         │
 *         └────────► Land Day ───────────────────────► Night ──► Dawn
 */

import { useGameStore } from '../../app/store.js'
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

export function GameShell(): JSX.Element {
  const phase = useGameStore((s) => s.game.phase)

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
    <div className="game-shell">
      <HeaderBar />
      <main className="main-content">{renderActiveScreen()}</main>
      <LogbookDrawer />
      <SaveModal />
    </div>
  )
}
