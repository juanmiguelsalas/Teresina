const MILESTONE = 'M0 — pre-production'

export function App() {
  return (
    <main className="title">
      <h1>Teresina</h1>
      <p className="tagline">Five owners. Fifty-five years. One boat that remembers all of them.</p>
      <p className="milestone">{MILESTONE}</p>
      <p className="note">
        The boat is the protagonist. Nothing to play yet — the sea table is being built in M1.
      </p>
    </main>
  )
}
