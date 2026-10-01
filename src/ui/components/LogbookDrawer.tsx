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

  // Closes drawer when clicking on the dimmed backdrop overlay
  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) {
      setLogbook(DrawerVisibility.Closed)
    }
  }

  return (
    <div className="logbook-backdrop" onClick={handleBackdropClick}>
      <aside
        className="panel logbook-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={strings.logbook.title}
      >
        <div className="flex flex-between flex-center border-bottom-line padding-bottom-xs margin-bottom-sm">
          <h2 className="margin-none text-lg">{strings.logbook.title}</h2>
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleClose}
            aria-label={strings.common.close}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

      <nav className="logbook-tabs margin-bottom-sm border-bottom-line padding-bottom-xs">
        {(['today', 'accounts', 'boat', 'family', 'reputation'] as LogbookTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            className={activeTab === tab ? 'chip chip-sm' : 'btn btn-sm'}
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
              <div className="panel-surface padding-sm margin-top-sm radius-panel border-line">
                <p className="margin-none">
                  {strings.logbook.today.sortieTo}{' '}
                  <strong>
                    {strings.prep.zones[game.sortie.zone as keyof typeof strings.prep.zones]
                      ?.name ?? game.sortie.zone}
                  </strong>{' '}
                  ({strings.common.block} {game.sortie.block}/8)
                </p>
                <p className="margin-none margin-top-xs">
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
              <div className="action-stack gap-xs">
                {game.notes.map((note) => (
                  <div key={note.id} className="panel-surface flex flex-between padding-xs radius-panel border-line">
                    <span>
                      <strong>
                        {strings.logbook.creditors[
                          note.creditor as keyof typeof strings.logbook.creditors
                        ] ?? note.creditor}
                      </strong>
                      : {note.amount} {strings.common.coins}
                    </span>
                    <span className="hint text-xs">
                      {strings.logbook.accounts.strikes} {note.strikes} / 3 ·{' '}
                      {strings.logbook.accounts.due}{' '}
                      {note.due?.season
                        ? (strings.common.seasons[note.due.season] ?? note.due.season)
                        : strings.logbook.accounts.dueSoon}{' '}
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
            <div className="card-grid-2col gap-xs">
              <div className="panel-surface padding-xs radius-panel border-line">
                {strings.logbook.boat.hull} <strong>{game.boat.condition.hull}%</strong>
              </div>
              <div className="panel-surface padding-xs radius-panel border-line">
                {strings.logbook.boat.rigging} <strong>{game.boat.condition.rigging}%</strong>
              </div>
              <div className="panel-surface padding-xs radius-panel border-line">
                {strings.logbook.boat.sails} <strong>{game.boat.condition.sails}%</strong>
              </div>
              <div className="panel-surface padding-xs radius-panel border-line">
                {strings.logbook.boat.gear} <strong>{game.boat.condition.gear}%</strong>
              </div>
              <div className="panel-surface padding-xs radius-panel border-line">
                {strings.logbook.boat.paint} <strong>{game.boat.condition.paint}%</strong>
              </div>
              <div className="panel-surface padding-xs radius-panel border-line">
                {strings.logbook.boat.engine}{' '}
                <strong>
                  {game.boat.hasEngine
                    ? `${game.boat.condition.engine}%`
                    : strings.logbook.boat.engineNone}
                </strong>
              </div>
            </div>

            <h4 className="margin-top-md">{strings.logbook.boat.hiTitle}</h4>
            <p className="hint">{strings.logbook.boat.hiHint}</p>
            <div className="flex gap-md flex-wrap">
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

            <h4 className="margin-top-md">{strings.logbook.family.knowledgeTitle}</h4>

            {(!game.knowledge || game.knowledge.owner.length === 0) && (
              <p className="hint">{strings.logbook.family.noKnowledge}</p>
            )}

            {game.knowledge && game.knowledge.owner.length > 0 && (
              <div className="action-stack gap-xs">
                {game.knowledge.owner.map((cardId) => {
                  const card = strings.knowledge[cardId]
                  if (!card) {
                    return null
                  }

                  return (
                    <div key={cardId} className="panel-surface padding-xs radius-panel border-line">
                      <p className="margin-none">
                        <strong>{card.name}</strong>
                      </p>
                      <p className="hint margin-top-xs text-xs">
                        {card.desc}
                      </p>
                      <p className="margin-top-xs text-xs text-info">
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
            <div className="card-grid-2col gap-xs">
              <div className="panel-surface padding-xs radius-panel border-line">
                {strings.logbook.reputation.fleet} <strong>{game.reputation.fleet}</strong>
              </div>
              <div className="panel-surface padding-xs radius-panel border-line">
                {strings.logbook.reputation.squero} <strong>{game.reputation.squero}</strong>
              </div>
              <div className="panel-surface padding-xs radius-panel border-line">
                {strings.logbook.reputation.pescheria} <strong>{game.reputation.pescheria}</strong>
              </div>
              <div className="panel-surface padding-xs radius-panel border-line">
                {strings.logbook.reputation.village} <strong>{game.reputation.village}</strong>
              </div>
              <div className="panel-surface padding-xs radius-panel border-line">
                {strings.logbook.reputation.capitaneria}{' '}
                <strong>{game.reputation.capitaneria}</strong>
              </div>
              <div className="panel-surface padding-xs radius-panel border-line">
                {strings.logbook.reputation.hoteliers} <strong>{game.reputation.hoteliers}</strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  </div>
  )
}
