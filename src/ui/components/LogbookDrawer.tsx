/**
 * Diegetic leather-bound logbook folio drawer (§12.1).
 *
 * Displays daily journey chronicles, debts/cambiali ledgers, vessel inspection sheets,
 * family lineage dossiers, and port authority reputation charts.
 */

import { useState } from 'react'
import { BookOpen, X } from 'lucide-react'
import { DrawerVisibility, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from './BrassButton.js'
import { ParchmentCard, ParchmentVariant } from './ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from './WaxSealBadge.js'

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

  const handleBackdrop = (e: React.MouseEvent<HTMLDivElement>): void => {
    if (e.target === e.currentTarget) {
      setLogbook(DrawerVisibility.Closed)
    }
  }

  return (
    <div className="logbook-backdrop" onClick={handleBackdrop}>
      <aside
        className="logbook-drawer parchment-card parchment-standard"
        role="dialog"
        aria-modal="true"
        aria-label={strings.logbook.title}
      >
        {/* Folio Leather Top Bar */}
        <div className="flex flex-between flex-center border-bottom-line padding-bottom-xs margin-bottom-sm">
          <div className="flex flex-center gap-xs">
            <BookOpen size={18} aria-hidden="true" />
            <h2 className="margin-none font-serif text-lg">{strings.logbook.title}</h2>
          </div>

          <BrassButton
            variant={BrassButtonVariant.Secondary}
            size={BrassButtonSize.Small}
            onClick={handleClose}
            title={strings.common.close}
          >
            <X size={14} aria-hidden="true" />
          </BrassButton>
        </div>

        {/* Brass Folio Index Tabs */}
        <nav className="logbook-tabs margin-bottom-sm border-bottom-line padding-bottom-xs flex gap-xs flex-wrap">
          {(['today', 'accounts', 'boat', 'family', 'reputation'] as LogbookTab[]).map((tab) => (
            <BrassButton
              key={tab}
              variant={
                activeTab === tab ? BrassButtonVariant.Primary : BrassButtonVariant.Secondary
              }
              size={BrassButtonSize.Small}
              onClick={() => setActiveTab(tab)}
            >
              {tabLabels[tab]}
            </BrassButton>
          ))}
        </nav>

        {/* Folio Parchment Page Content */}
        <div className="overflow-y-auto flex-1 padding-right-xs">
          {activeTab === 'today' && (
            <div>
              <div className="flex flex-between flex-center margin-bottom-xs">
                <h3 className="font-serif margin-none">{strings.logbook.today.journeyTitle}</h3>
                <WaxSealBadge label={game.era} color={WaxSealColor.Gold} size={WaxSealSize.Small} />
              </div>

              <p className="hint text-xs">
                {seasonName.toUpperCase()} {game.date.year} — {strings.common.day} {game.date.day}
              </p>

              <div className="margin-top-sm font-cursive text-md">
                <p>
                  {strings.common.phase}: <strong>{phaseName}</strong>
                </p>
                <p>
                  {strings.logbook.today.catchInStore} {game.catchStore.length}{' '}
                  {strings.common.crates}
                </p>
              </div>

              {game.sortie && (
                <ParchmentCard variant={ParchmentVariant.Aged} className="margin-top-sm">
                  <p className="margin-none">
                    {strings.logbook.today.sortieTo}{' '}
                    <strong>
                      {strings.prep.zones[game.sortie.zone as keyof typeof strings.prep.zones]
                        ?.name ?? game.sortie.zone}
                    </strong>{' '}
                    ({strings.common.block} {game.sortie.block}/8)
                  </p>
                  <p className="margin-none margin-top-xs text-xs">
                    {strings.common.stamina}: {game.sortie.stamina} · {strings.common.hold}:{' '}
                    {game.sortie.hold.length}/{game.boat.hold}
                  </p>
                </ParchmentCard>
              )}
            </div>
          )}

          {activeTab === 'accounts' && (
            <div>
              <h3 className="font-serif">{strings.logbook.accounts.title}</h3>
              <p className="font-cursive text-md">
                {strings.logbook.accounts.cashOnHand}{' '}
                <strong>
                  {game.cash} {strings.common.coins}
                </strong>
              </p>

              <h4 className="margin-top-md font-serif">
                {strings.logbook.accounts.notesTitle} ({game.notes.length})
              </h4>

              {game.notes.length === 0 ? (
                <p className="hint text-xs">{strings.logbook.accounts.noDebts}</p>
              ) : (
                <div className="action-stack gap-xs">
                  {game.notes.map((note) => (
                    <ParchmentCard key={note.id} variant={ParchmentVariant.Dispatch}>
                      <div className="flex flex-between flex-center">
                        <strong>
                          {strings.logbook.creditors[
                            note.creditor as keyof typeof strings.logbook.creditors
                          ] ?? note.creditor}
                          : {note.amount} {strings.common.coins}
                        </strong>
                        <span className="hint text-xs">
                          {strings.logbook.accounts.strikes} {note.strikes} / 3 ·{' '}
                          {strings.logbook.accounts.due}{' '}
                          {note.due?.season
                            ? (strings.common.seasons[note.due.season] ?? note.due.season)
                            : strings.logbook.accounts.dueSoon}{' '}
                          {note.due?.year ?? ''}
                        </span>
                      </div>
                    </ParchmentCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'boat' && (
            <div>
              <h3 className="font-serif">{strings.logbook.boat.conditionTitle}</h3>
              <div className="card-grid-2col gap-xs">
                <ParchmentCard variant={ParchmentVariant.Aged} className="padding-xs">
                  {strings.logbook.boat.hull} <strong>{game.boat.condition.hull}%</strong>
                </ParchmentCard>
                <ParchmentCard variant={ParchmentVariant.Aged} className="padding-xs">
                  {strings.logbook.boat.rigging} <strong>{game.boat.condition.rigging}%</strong>
                </ParchmentCard>
                <ParchmentCard variant={ParchmentVariant.Aged} className="padding-xs">
                  {strings.logbook.boat.sails} <strong>{game.boat.condition.sails}%</strong>
                </ParchmentCard>
                <ParchmentCard variant={ParchmentVariant.Aged} className="padding-xs">
                  {strings.logbook.boat.gear} <strong>{game.boat.condition.gear}%</strong>
                </ParchmentCard>
                <ParchmentCard variant={ParchmentVariant.Aged} className="padding-xs">
                  {strings.logbook.boat.paint} <strong>{game.boat.condition.paint}%</strong>
                </ParchmentCard>
                <ParchmentCard variant={ParchmentVariant.Aged} className="padding-xs">
                  {strings.logbook.boat.engine}{' '}
                  <strong>
                    {game.boat.hasEngine
                      ? `${game.boat.condition.engine}%`
                      : strings.logbook.boat.engineNone}
                  </strong>
                </ParchmentCard>
              </div>

              <h4 className="margin-top-md font-serif">{strings.logbook.boat.hiTitle}</h4>
              <p className="hint text-xs">{strings.logbook.boat.hiHint}</p>
              <div className="flex gap-md flex-wrap text-xs">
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
              <h3 className="font-serif">{strings.logbook.family.title}</h3>
              <div className="font-cursive text-md">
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
              </div>

              <h4 className="margin-top-md font-serif">{strings.logbook.family.knowledgeTitle}</h4>

              {(!game.knowledge || game.knowledge.owner.length === 0) && (
                <p className="hint text-xs">{strings.logbook.family.noKnowledge}</p>
              )}

              {game.knowledge && game.knowledge.owner.length > 0 && (
                <div className="action-stack gap-xs">
                  {game.knowledge.owner.map((cardId) => {
                    const card = strings.knowledge[cardId]
                    if (!card) {
                      return null
                    }

                    return (
                      <ParchmentCard key={cardId} variant={ParchmentVariant.Aged}>
                        <p className="margin-none font-serif">
                          <strong>{card.name}</strong>
                        </p>
                        <p className="hint margin-top-xs text-xs">{card.desc}</p>
                        <p className="margin-top-xs text-xs text-sea-green">{card.effect}</p>
                      </ParchmentCard>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'reputation' && (
            <div>
              <h3 className="font-serif">{strings.logbook.reputation.title}</h3>
              <div className="card-grid-2col gap-xs">
                <ParchmentCard variant={ParchmentVariant.Aged} className="padding-xs">
                  {strings.logbook.reputation.fleet} <strong>{game.reputation.fleet}</strong>
                </ParchmentCard>
                <ParchmentCard variant={ParchmentVariant.Aged} className="padding-xs">
                  {strings.logbook.reputation.squero} <strong>{game.reputation.squero}</strong>
                </ParchmentCard>
                <ParchmentCard variant={ParchmentVariant.Aged} className="padding-xs">
                  {strings.logbook.reputation.pescheria}{' '}
                  <strong>{game.reputation.pescheria}</strong>
                </ParchmentCard>
                <ParchmentCard variant={ParchmentVariant.Aged} className="padding-xs">
                  {strings.logbook.reputation.village} <strong>{game.reputation.village}</strong>
                </ParchmentCard>
                <ParchmentCard variant={ParchmentVariant.Aged} className="padding-xs">
                  {strings.logbook.reputation.capitaneria}{' '}
                  <strong>{game.reputation.capitaneria}</strong>
                </ParchmentCard>
                <ParchmentCard variant={ParchmentVariant.Aged} className="padding-xs">
                  {strings.logbook.reputation.hoteliers}{' '}
                  <strong>{game.reputation.hoteliers}</strong>
                </ParchmentCard>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
