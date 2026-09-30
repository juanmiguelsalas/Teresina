import { SortieLab } from './ui/SortieLab'
import { SettingsToggles } from './ui/ThemeToggle'

/**
 * M1. The title screen is still here because §11.2 wants one, and because a
 * tool that opens straight into a sortie is a tool nobody recognises.
 */
export function App() {
  return (
    <div className="app">
      <SettingsToggles />
      <main className="title">
        <h1>Teresina</h1>
        <p className="tagline">
          Five owners. Fifty-five years. One boat that remembers all of them.
        </p>
        <p className="milestone">M1 — the sea table</p>
      </main>
      <SortieLab />
    </div>
  )
}
