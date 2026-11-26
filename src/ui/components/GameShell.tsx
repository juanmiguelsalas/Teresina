/**
 * Main game phase screen router (§12.1).
 *
 * Coordinates daily phase transitions:
 *   Dawn/Forecast ──► Prep ──► Sea Table ──► Market ──► Night ──► Dawn
 *         │
 *         └────────► Land Day ───────────────────────► Night ──► Dawn
 */

import { useGameStore } from '../../app/store.js'
import { DawnScreen } from '../screens/DawnScreen.js'
import { SortiePrepScreen } from '../screens/SortiePrepScreen.js'
import { SeaTableScreen } from '../screens/SeaTableScreen.js'
import { MarketScreen } from '../screens/MarketScreen.js'
import { NightScreen } from '../screens/NightScreen.js'
import { LandScreen } from '../screens/LandScreen.js'
import { SettlementScreen } from '../screens/SettlementScreen.js'

export function GameShell(): JSX.Element {
  const phase = useGameStore((s) => s.game.phase)

  const screen = (() => {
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
  })()

  return (
    <div key={phase} className="phase-transition stagger">
      {screen}
    </div>
  )
}
