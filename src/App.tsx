/**
 * Teresina main application shell and screen router.
 *
 * One layout for every screen:
 *
 *   ┌──────────── TopNav (shared) ────────────┐
 *   │ <main> active screen                    │
 *   └──────────── AppFooter ──────────────────┘
 */

import { useRef } from 'react'
import { AppTab, useGameStore } from './app/store.js'
import { useDocumentLang } from './i18n/index.js'
import { usePointerTilt } from './ui/usePointerTilt.js'
import { AppFooter } from './ui/components/AppFooter.js'
import { CartapestaBackdrop } from './ui/components/CartapestaBackdrop.js'
import { EventModal } from './ui/components/EventModal.js'
import { GameShell } from './ui/components/GameShell.js'
import { SaveModal } from './ui/components/SaveModal.js'
import { TopNav } from './ui/components/TopNav.js'
import { CharterScreen } from './ui/screens/CharterScreen.js'
import { HarborScreen } from './ui/screens/HarborScreen.js'
import { LogbookScreen } from './ui/screens/LogbookScreen.js'
import { HandoverScreen } from './ui/screens/HandoverScreen.js'
import { EpilogueScreen } from './ui/screens/EpilogueScreen.js'
import { PrologueScreen } from './ui/screens/PrologueScreen.js'
import { SettlementScreen } from './ui/screens/SettlementScreen.js'
import { SqueroScreen } from './ui/screens/SqueroScreen.js'
import { TitleScreen } from './ui/screens/TitleScreen.js'

function renderScreen(tab: AppTab): JSX.Element {
  switch (tab) {
    case AppTab.Title:
      return <TitleScreen />
    case AppTab.Prologue:
      return <PrologueScreen />
    case AppTab.Squero:
    case AppTab.SailEditor:
    case AppTab.Lab:
      return <SqueroScreen />
    case AppTab.Harbor:
      return <HarborScreen />
    case AppTab.Charter:
      return <CharterScreen />
    case AppTab.Logbook:
      return <LogbookScreen />
    case AppTab.Settlement:
      return <SettlementScreen />
    case AppTab.Handover:
      return <HandoverScreen />
    case AppTab.Epilogue:
      return <EpilogueScreen />
    case AppTab.SeaTable:
    case AppTab.Game:
    default:
      return <GameShell />
  }
}

export function App(): JSX.Element {
  const activeTab = useGameStore((s) => s.activeTab)
  const era = useGameStore((s) => s.game.era)
  const shellRef = useRef<HTMLDivElement>(null)
  useDocumentLang()
  usePointerTilt(shellRef)

  return (
    <div ref={shellRef} className="app-shell" data-era={era} data-cartapesta="true">
      <CartapestaBackdrop />
      <TopNav />
      <main className="page">{renderScreen(activeTab)}</main>
      <AppFooter />
      <SaveModal />
      <EventModal />
    </div>
  )
}
