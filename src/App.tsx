import { ArrowLeft } from 'lucide-react'
import { AppTab, useGameStore } from './app/store.js'
import { GameShell } from './ui/components/GameShell.js'
import { SortieLab } from './ui/SortieLab.js'
import { SettingsToggles } from './ui/ThemeToggle.js'

export function App(): JSX.Element {
  const activeTab = useGameStore((s) => s.activeTab)
  const setActiveTab = useGameStore((s) => s.setActiveTab)

  if (activeTab === AppTab.Lab) {
    return (
      <div className="app">
        <header
          className="flex"
          style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}
        >
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setActiveTab(AppTab.Game)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Return to Playable Game
          </button>
          <SettingsToggles />
        </header>

        <main className="title">
          <h1>Teresina — M1 Sortie Lab</h1>
          <p className="tagline">Deterministic simulation & replay harness</p>
        </main>
        <SortieLab />
      </div>
    )
  }

  return (
    <div className="app">
      <GameShell />
    </div>
  )
}
