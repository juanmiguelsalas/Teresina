import { useState } from 'react'
import { X } from 'lucide-react'
import { DrawerVisibility, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'

type LogbookTab = 'today' | 'accounts' | 'boat' | 'family' | 'reputation'

export function LogbookDrawer(): JSX.Element | null {
  const isOpen = useGameStore((s) => s.logbookOpen)
  const setLogbook = useGameStore((s) => s.setLogbook)
  const game = useGameStore((s) => s.game)
  const [activeTab, setActiveTab] = useState<LogbookTab>('today')
  const { strings } = useTranslation()

  if (!isOpen) {
    return null
  }

  const handleClose = (): void => {
    setLogbook(DrawerVisibility.Closed)
  }

  const tabLabels: Record<LogbookTab, string> = {
    today: strings.logbook.tabs.today,
    accounts: strings.logbook.tabs.accounts,
    boat: strings.logbook.tabs.boat,
    family: strings.logbook.tabs.family,
    reputation: strings.logbook.tabs.reputation,
  }

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season
  const phaseName = (
    strings.common.phases[game.phase as keyof typeof strings.common.phases] ?? game.phase
  ).toUpperCase()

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
        <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>{strings.logbook.title}</h2>
        <button
          type="button"
          className="btn"
          onClick={handleClose}
          aria-label={strings.common.close}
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
            {tabLabels[tab]}
          </button>
        ))}
      </nav>

      <div style={{ flex: 1, overflowY: 'auto', paddingRight: '0.5rem' }}>
        {activeTab === 'today' && (
          <div>
            <h3>{strings.logbook.today.journeyTitle}</h3>
            <p className="hint">
              {seasonName.toUpperCase()} {game.date.year} — {strings.common.day} {game.date.day}
            </p>
            <p>
              {strings.common.phase}: <strong>{phaseName}</strong>
            </p>
            <p>
              {strings.logbook.today.catchInStore} {game.catchStore.length} {strings.common.crates}
            </p>
            {game.sortie && (
              <div className="panel-surface" style={{ padding: '0.75rem', marginTop: '0.75rem' }}>
                <p style={{ margin: 0 }}>
                  {strings.logbook.today.sortieTo}{' '}
                  <strong>
                    {strings.prep.zones[game.sortie.zone as keyof typeof strings.prep.zones]
                      ?.name ?? game.sortie.zone}
                  </strong>{' '}
                  ({strings.common.block} {game.sortie.block}/8)
                </p>
                <p style={{ margin: 0, marginTop: '0.25rem' }}>
                  {strings.common.stamina}: {game.sortie.stamina} · {strings.common.hold}:{' '}
                  {game.sortie.hold.length}/{game.boat.hold}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'accounts' && (
          <div>
            <h3>{strings.logbook.accounts.title}</h3>
            <p>
              {strings.logbook.accounts.cashOnHand}{' '}
              <strong>
                {game.cash} {strings.common.coins}
              </strong>
            </p>
            <h4>
              {strings.logbook.accounts.notesTitle} ({game.notes.length})
            </h4>
            {game.notes.length === 0 ? (
              <p className="hint">{strings.logbook.accounts.noDebts}</p>
            ) : (
              <div className="flex" style={{ flexDirection: 'column', gap: '0.5rem' }}>
                {game.notes.map((note) => (
                  <div
                    key={note.id}
                    className="panel-surface flex"
                    style={{ justifyContent: 'space-between', padding: '0.5rem 0.75rem' }}
                  >
                    <span>
                      <strong>{note.creditor}</strong>: {note.amount} {strings.common.coins}
                    </span>
                    <span className="hint">
                      {strings.logbook.accounts.strikes} {note.strikes} / 3 ·{' '}
                      {strings.logbook.accounts.due}{' '}
                      {note.due?.season
                        ? (strings.common.seasons[note.due.season] ?? note.due.season)
                        : 'soon'}{' '}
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
            <h3>{strings.logbook.boat.conditionTitle}</h3>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                {strings.logbook.boat.hull} <strong>{game.boat.condition.hull}%</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                {strings.logbook.boat.rigging} <strong>{game.boat.condition.rigging}%</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                {strings.logbook.boat.sails} <strong>{game.boat.condition.sails}%</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                {strings.logbook.boat.gear} <strong>{game.boat.condition.gear}%</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                {strings.logbook.boat.paint} <strong>{game.boat.condition.paint}%</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                {strings.logbook.boat.engine}{' '}
                <strong>
                  {game.boat.hasEngine
                    ? `${game.boat.condition.engine}%`
                    : strings.logbook.boat.engineNone}
                </strong>
              </div>
            </div>

            <h4 style={{ marginTop: '1.25rem' }}>{strings.logbook.boat.hiTitle}</h4>
            <p className="hint">{strings.logbook.boat.hiHint}</p>
            <div className="flex" style={{ gap: '1rem', flexWrap: 'wrap' }}>
              <span>
                {strings.logbook.boat.hull} {game.boat.hi.hull}%
              </span>
              <span>
                {strings.logbook.boat.rigging} {game.boat.hi.rigging}%
              </span>
              <span>
                {strings.logbook.boat.sails} {game.boat.hi.sails}%
              </span>
              <span>
                {strings.logbook.boat.paint} {game.boat.hi.paint}%
              </span>
            </div>
          </div>
        )}

        {activeTab === 'family' && (
          <div>
            <h3>{strings.logbook.family.title}</h3>
            <p>
              {strings.logbook.family.morale} <strong>{game.family.morale}/100</strong>
            </p>
            <p>
              {strings.logbook.family.roster} {game.family.crew.join(', ')}
            </p>
            <p>
              {strings.logbook.family.heir} <strong>{game.family.heir.id}</strong> (
              {strings.logbook.family.seaCall} {game.family.heir.seaCall},{' '}
              {strings.logbook.family.shoreCall} {game.family.heir.shoreCall})
            </p>

            {/* Display active traditions and lore in chosen language */}
            <h4 style={{ marginTop: '1.25rem' }}>{strings.logbook.family.knowledgeTitle}</h4>

            {(!game.knowledge || game.knowledge.owner.length === 0) && (
              <p className="hint">{strings.logbook.family.noKnowledge}</p>
            )}

            {game.knowledge && game.knowledge.owner.length > 0 && (
              <div className="flex" style={{ flexDirection: 'column', gap: '0.5rem' }}>
                {game.knowledge.owner.map((cardId) => {
                  const card = strings.knowledge[cardId]
                  if (!card) {
                    return null
                  }

                  return (
                    <div
                      key={cardId}
                      className="panel-surface"
                      style={{ padding: '0.5rem 0.75rem' }}
                    >
                      <p style={{ margin: 0 }}>
                        <strong>{card.name}</strong>
                      </p>
                      <p className="hint" style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem' }}>
                        {card.desc}
                      </p>
                      <p
                        style={{
                          margin: '0.25rem 0 0 0',
                          fontSize: '0.85rem',
                          color: 'var(--color-sea-accent, #3b82f6)',
                        }}
                      >
                        {card.effect}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'reputation' && (
          <div>
            <h3>{strings.logbook.reputation.title}</h3>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                {strings.logbook.reputation.fleet} <strong>{game.reputation.fleet}</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                {strings.logbook.reputation.squero} <strong>{game.reputation.squero}</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                {strings.logbook.reputation.pescheria} <strong>{game.reputation.pescheria}</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                {strings.logbook.reputation.village} <strong>{game.reputation.village}</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                {strings.logbook.reputation.capitaneria}{' '}
                <strong>{game.reputation.capitaneria}</strong>
              </div>
              <div className="panel-surface" style={{ padding: '0.5rem' }}>
                {strings.logbook.reputation.hoteliers} <strong>{game.reputation.hoteliers}</strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
