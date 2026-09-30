/**
 * Ship's logbook overlay drawer (§10.6, §12.1).
 *
 * Tabbed archive documenting accounts, boat integrity, crew morale,
 * and village standing. Rendered using EB Garamond and handwriting tokens.
 */

import { useState } from 'react'
import { X } from 'lucide-react'
import { DrawerVisibility, useGameStore } from '../../app/store.js'

type LogbookTab = 'today' | 'accounts' | 'boat' | 'family' | 'reputation'

export function LogbookDrawer(): JSX.Element | null {
  const isOpen = useGameStore((s) => s.logbookOpen)
  const setLogbook = useGameStore((s) => s.setLogbook)
  const game = useGameStore((s) => s.game)
  const [activeTab, setActiveTab] = useState<LogbookTab>('today')

  if (!isOpen) {
    return null
  }

  const handleClose = (): void => {
    setLogbook(DrawerVisibility.Closed)
  }

  return (
    <aside
      className="panel"
      style={{
        position: 'fixed',
        top: '2rem',
        right: '2rem',
        bottom: '2rem',
        width: 'min(90vw, 36rem)',
        zIndex: 50,
        boxShadow: 'var(--shadow-float)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        className="flex"
        style={{
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--line)',
          paddingBottom: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>Il Giornale di Bordo</h2>
        <button
          type="button"
          className="btn"
          onClick={handleClose}
          aria-label="Close logbook"
          style={{ padding: '0.25rem 0.5rem' }}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <nav
        className="flex"
        style={{
          gap: '0.5rem',
          marginBottom: '1rem',
          borderBottom: '1px solid var(--line)',
          paddingBottom: '0.5rem',
        }}
      >
        {(['today', 'accounts', 'boat', 'family', 'reputation'] as LogbookTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            className={activeTab === tab ? 'chip' : 'btn'}
            style={{ textTransform: 'capitalize', fontSize: 'var(--text-xs)' }}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </nav>

      <div style={{ flex: 1, overflowY: 'auto', paddingRight: '0.5rem' }}>
        {activeTab === 'today' && (
          <div>
            <h3>Current Journey</h3>
            <p className="hint">
              {game.date.season.toUpperCase()} {game.date.year} — Day {game.date.day}
            </p>
            <p>
              Phase: <strong>{game.phase.toUpperCase()}</strong>
            </p>
            <p>Catch in store: {game.catchStore.length} crates</p>
            {game.sortie && (
              <div className="panel-surface" style={{ padding: '0.75rem', marginTop: '0.75rem' }}>
                <p style={{ margin: 0 }}>
                  Sortie to <strong>{game.sortie.zone}</strong> (block {game.sortie.block}/8)
                </p>
                <p style={{ margin: 0, marginTop: '0.25rem' }}>
                  Stamina: {game.sortie.stamina} · Hold: {game.sortie.hold.length}/{game.boat.hold}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'accounts' && (
          <div>
            <h3>Treasury & Notes</h3>
            <p>
              Cash on hand: <strong>{game.cash} coins</strong>
            </p>
            <h4>Promissory Notes ({game.notes.length})</h4>
            {game.notes.length === 0 ? (
              <p className="hint">No outstanding debts.</p>
            ) : (
              <div className="flex" style={{ flexDirection: 'column', gap: '0.5rem' }}>
                {game.notes.map((note) => (
                  <div
                    key={note.id}
                    className="panel-surface flex"
                    style={{ justifyContent: 'space-between', padding: '0.5rem 0.75rem' }}
                  >
                    <span>
                      <strong>{note.creditor}</strong>: {note.amount} coins
                    </span>
                    <span className="hint">
                      Strikes: {note.strikes} / 3 · Due: {note.due?.season ?? 'soon'}{' '}
                      {note.due?.year ?? ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'boat' && (
          <div>
            <h3>Vessel Condition</h3>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                Hull: <strong>{game.boat.condition.hull}%</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                Rigging: <strong>{game.boat.condition.rigging}%</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                Sails: <strong>{game.boat.condition.sails}%</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                Gear: <strong>{game.boat.condition.gear}%</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                Paint: <strong>{game.boat.condition.paint}%</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                Engine:{' '}
                <strong>{game.boat.hasEngine ? `${game.boat.condition.engine}%` : 'None'}</strong>
              </div>
            </div>

            <h4 style={{ marginTop: '1.25rem' }}>Historical Integrity (HI)</h4>
            <p className="hint">Original fabric surviving from 1948 Murano squero:</p>
            <div className="flex" style={{ gap: '1rem', flexWrap: 'wrap' }}>
              <span>Hull: {game.boat.hi.hull}%</span>
              <span>Rigging: {game.boat.hi.rigging}%</span>
              <span>Sails: {game.boat.hi.sails}%</span>
              <span>Paint: {game.boat.hi.paint}%</span>
            </div>
          </div>
        )}

        {activeTab === 'family' && (
          <div>
            <h3>Family & Crew</h3>
            <p>
              Household Morale: <strong>{game.family.morale}/100</strong>
            </p>
            <p>Active Crew Roster: {game.family.crew.join(', ')}</p>
            <p>
              Heir: <strong>{game.family.heir.id}</strong> (Sea Call: {game.family.heir.seaCall},
              Shore: {game.family.heir.shoreCall})
            </p>
          </div>
        )}

        {activeTab === 'reputation' && (
          <div>
            <h3>Village Standings</h3>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                Fleet: <strong>{game.reputation.fleet}</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                Squero: <strong>{game.reputation.squero}</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                Pescheria: <strong>{game.reputation.pescheria}</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                Village: <strong>{game.reputation.village}</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                Capitaneria: <strong>{game.reputation.capitaneria}</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                Hoteliers: <strong>{game.reputation.hoteliers}</strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
