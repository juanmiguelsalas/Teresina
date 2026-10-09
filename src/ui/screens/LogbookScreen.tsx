/**
 * Logbook & Memories (Stitch: "Giornale di Bordo & Archivio dei Ricordi").
 *
 * Sub-sections: today's journey, accounts and cambiali, boat condition,
 * family and heritage, reputation. The knowledge hand sits in a side
 * column on every sub-section.
 */

import { useState } from 'react'
import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { BLOCKS_PER_DAY } from '../../core/balance.js'
import {
  Card,
  CardTone,
  Chip,
  ChipTone,
  Icon,
  MeterRow,
  MeterTone,
  SectionLabel,
} from '../components/kit.js'

enum LogbookTab {
  Today = 'today',
  Accounts = 'accounts',
  Boat = 'boat',
  Family = 'family',
  Reputation = 'reputation',
}

const TAB_ICONS: Record<LogbookTab, string> = {
  [LogbookTab.Today]: 'auto_stories',
  [LogbookTab.Accounts]: 'account_balance_wallet',
  [LogbookTab.Boat]: 'sailing',
  [LogbookTab.Family]: 'diversity_3',
  [LogbookTab.Reputation]: 'workspace_premium',
}

const MAX_NOTE_STRIKES = 3

export function LogbookScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const [tab, setTab] = useState<LogbookTab>(LogbookTab.Today)
  const { strings } = useTranslation()
  const t = strings.logbook

  const tabLabels: Record<LogbookTab, string> = {
    [LogbookTab.Today]: t.tabs.today,
    [LogbookTab.Accounts]: t.tabs.accounts,
    [LogbookTab.Boat]: t.tabs.boat,
    [LogbookTab.Family]: t.tabs.family,
    [LogbookTab.Reputation]: t.tabs.reputation,
  }

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season
  const phaseName = (
    strings.common.phases[game.phase as keyof typeof strings.common.phases] ?? game.phase
  ).toUpperCase()
  const condition = game.boat.condition
  const knowledge = game.knowledge?.owner ?? []

  return (
    <div className="stack">
      <div className="row flex-wrap">
        <h1 className="flex items-center gap-space-sm text-2xl font-bold uppercase tracking-wide text-primary">
          <Icon name="menu_book" className="text-[28px]" />
          {t.title}
        </h1>

        <nav className="topnav-tabs" aria-label="Logbook sections">
          {Object.values(LogbookTab).map((id) => (
            <button
              key={id}
              type="button"
              className="topnav-tab flex items-center gap-space-xs"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
            >
              <Icon name={TAB_ICONS[id]} className="text-[16px]" />
              {tabLabels[id]}
            </button>
          ))}
        </nav>
      </div>

      <div className="page-grid">
        <div className="stack">
          {tab === LogbookTab.Today && (
            <Card tone={CardTone.Raised}>
              <div className="row mb-space-md border-b border-outline-variant/60 pb-space-sm">
                <div>
                  <p className="kicker">
                    {seasonName.toUpperCase()} {game.date.year}
                  </p>
                  <h2 className="text-2xl font-bold">{t.today.journeyTitle}</h2>
                </div>
                <Chip tone={ChipTone.Teal}>{game.era}</Chip>
              </div>

              <div className="stat-grid">
                <div className="stat">
                  <span className="stat-label">{strings.common.day}</span>
                  <span className="stat-value">{game.date.day}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">{strings.common.phase}</span>
                  <span className="stat-value">{phaseName}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">{t.today.catchInStore}</span>
                  <span className="stat-value">
                    {game.catchStore.length} {strings.common.crates}
                  </span>
                </div>
              </div>

              {game.sortie && (
                <div className="card-inset mt-space-md">
                  <p>
                    {t.today.sortieTo}{' '}
                    <strong>
                      {strings.prep.zones[game.sortie.zone as keyof typeof strings.prep.zones]
                        ?.name ?? game.sortie.zone}
                    </strong>{' '}
                    ({strings.common.block} {game.sortie.block}/{BLOCKS_PER_DAY})
                  </p>
                  <p className="muted mt-space-xs">
                    {strings.common.stamina}: {game.sortie.stamina} · {strings.common.hold}:{' '}
                    {game.sortie.hold.length}/{game.boat.hold}
                  </p>
                </div>
              )}
            </Card>
          )}

          {tab === LogbookTab.Accounts && (
            <Card tone={CardTone.Raised}>
              <h2 className="section-heading">{t.accounts.title}</h2>
              <p className="mt-space-md text-lg">
                {t.accounts.cashOnHand}{' '}
                <strong className="num text-primary">
                  {game.cash} {strings.common.coins}
                </strong>
              </p>

              <h3 className="section-label mb-space-sm mt-space-lg">
                {t.accounts.notesTitle} ({game.notes.length})
              </h3>

              {game.notes.length === 0 ? (
                <p className="muted">{t.accounts.noDebts}</p>
              ) : (
                <div className="stack">
                  {game.notes.map((note) => (
                    <div key={note.id} className="card-inset row">
                      <strong>
                        {t.creditors[note.creditor as keyof typeof t.creditors] ?? note.creditor}:{' '}
                        {note.amount} {strings.common.coins}
                      </strong>
                      <span className="muted">
                        {t.accounts.strikes} {note.strikes} / {MAX_NOTE_STRIKES} · {t.accounts.due}{' '}
                        {note.due?.season
                          ? (strings.common.seasons[note.due.season] ?? note.due.season)
                          : t.accounts.dueSoon}{' '}
                        {note.due?.year ?? ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === LogbookTab.Boat && (
            <Card tone={CardTone.Raised}>
              <h2 className="section-heading">{t.boat.conditionTitle}</h2>
              <div className="grid-cards-2 mt-space-md">
                <MeterRow label={t.boat.hull} value={condition.hull} />
                <MeterRow label={t.boat.rigging} value={condition.rigging} />
                <MeterRow label={t.boat.sails} value={condition.sails} tone={MeterTone.Blue} />
                <MeterRow label={t.boat.gear} value={condition.gear} tone={MeterTone.Blue} />
                <MeterRow label={t.boat.paint} value={condition.paint} />
                {game.boat.hasEngine ? (
                  <MeterRow label={t.boat.engine} value={condition.engine} />
                ) : (
                  <div className="row text-xs">
                    <span className="font-medium">{t.boat.engine}</span>
                    <span className="muted">{t.boat.engineNone}</span>
                  </div>
                )}
              </div>

              <h3 className="section-label mb-space-xs mt-space-lg">{t.boat.hiTitle}</h3>
              <p className="muted mb-space-sm">{t.boat.hiHint}</p>
              <div className="grid-cards-2">
                <MeterRow label={t.boat.hull} value={game.boat.hi.hull} tone={MeterTone.Blue} />
                <MeterRow
                  label={t.boat.rigging}
                  value={game.boat.hi.rigging}
                  tone={MeterTone.Blue}
                />
                <MeterRow label={t.boat.sails} value={game.boat.hi.sails} tone={MeterTone.Blue} />
                <MeterRow label={t.boat.paint} value={game.boat.hi.paint} tone={MeterTone.Blue} />
              </div>
            </Card>
          )}

          {tab === LogbookTab.Family && (
            <Card tone={CardTone.Raised}>
              <h2 className="section-heading">{t.family.title}</h2>
              <div className="mt-space-md">
                <MeterRow label={t.family.morale} value={game.family.morale} />
              </div>
              <div className="stat-grid mt-space-md">
                <div className="stat">
                  <span className="stat-label">{t.family.roster}</span>
                  <span className="stat-value">{game.family.crew.join(', ')}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">{t.family.heir}</span>
                  <span className="stat-value">{game.family.heir.id}</span>
                  <span className="muted">
                    {t.family.seaCall} {game.family.heir.seaCall} · {t.family.shoreCall}{' '}
                    {game.family.heir.shoreCall}
                  </span>
                </div>
              </div>
            </Card>
          )}

          {tab === LogbookTab.Reputation && (
            <Card tone={CardTone.Raised}>
              <h2 className="section-heading">{t.reputation.title}</h2>
              <div className="grid-cards-2 mt-space-md">
                {(
                  [
                    ['fleet', t.reputation.fleet],
                    ['squero', t.reputation.squero],
                    ['pescheria', t.reputation.pescheria],
                    ['village', t.reputation.village],
                    ['capitaneria', t.reputation.capitaneria],
                    ['hoteliers', t.reputation.hoteliers],
                  ] as const
                ).map(([faction, label]) => (
                  <div key={faction} className="stat">
                    <span className="stat-label">{label}</span>
                    <span className="stat-value">{game.reputation[faction]}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        <aside className="stack">
          <Card>
            <SectionLabel
              icon="school"
              aside={<Chip tone={ChipTone.Solid}>{knowledge.length}</Chip>}
            >
              {t.family.knowledgeTitle}
            </SectionLabel>

            {knowledge.length === 0 && <p className="muted">{t.family.noKnowledge}</p>}

            <div className="stack">
              {knowledge.map((cardId) => {
                const card = strings.knowledge[cardId]
                if (!card) {
                  return null
                }

                return (
                  <div key={cardId} className="card-raised">
                    <p className="font-grotesk font-bold text-primary">{card.name}</p>
                    <p className="muted mt-space-xs">{card.desc}</p>
                    <p className="mt-space-xs text-sm text-tertiary">{card.effect}</p>
                  </div>
                )
              })}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  )
}
