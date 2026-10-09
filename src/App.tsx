/**
 * Teresina Main Application Shell & Screen Router.
 *
 * Provides unified Modern Maritime routing across:
 * - Title Screen (Lineage selector, new game)
 * - Prologue Screen (Murano 1948)
 * - The Squero & Boat (Shipyard, boat ribs, repairs)
 * - Harbor & Land (Borgo e Canale)
 * - Sail Heraldry Editor (Vele al Terzo)
 * - Naval Lab (Era comparator & weather simulator)
 * - Game Desk (Dawn, Prep, Sea Table, Market, Night, Settlement).
 */

import { AppTab, useGameStore } from './app/store.js'
import { HeaderBar } from './ui/components/HeaderBar.js'
import { LogbookDrawer } from './ui/components/LogbookDrawer.js'
import { SaveModal } from './ui/components/SaveModal.js'
import { GameShell } from './ui/components/GameShell.js'
import { TitleScreen } from './ui/screens/TitleScreen.js'
import { PrologueScreen } from './ui/screens/PrologueScreen.js'
import { SqueroScreen } from './ui/screens/SqueroScreen.js'
import { HarborScreen } from './ui/screens/HarborScreen.js'
import { SailEditorScreen } from './ui/screens/SailEditorScreen.js'
import { NavalLabScreen } from './ui/screens/NavalLabScreen.js'
import { SettlementScreen } from './ui/screens/SettlementScreen.js'

export function App(): JSX.Element {
  const activeTab = useGameStore((s) => s.activeTab)

  if (activeTab === AppTab.Title) {
    return (
      <div className="min-h-screen bg-background text-on-surface">
        <TitleScreen />
      </div>
    )
  }

  const renderTabContent = (): JSX.Element => {
    switch (activeTab) {
      case AppTab.Prologue:
        return <PrologueScreen />
      case AppTab.Squero:
        return <SqueroScreen />
      case AppTab.Harbor:
        return <HarborScreen />
      case AppTab.SailEditor:
        return <SailEditorScreen />
      case AppTab.Lab:
        return <NavalLabScreen />
      case AppTab.Settlement:
        return <SettlementScreen />
      case AppTab.SeaTable:
      case AppTab.Game:
      default:
        return <GameShell />
    }
  }

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col">
      <HeaderBar />
      <main className="flex-1 flex flex-col">{renderTabContent()}</main>
      <LogbookDrawer />
      <SaveModal />
    </div>
  )
}
