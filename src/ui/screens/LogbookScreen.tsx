/**
 * Logbook & Memories ("Giornale di Bordo & Archivio dei Ricordi").
 *
 * Orchestrator screen assembling:
 * - Today's journey
 * - Chronicle & logbook entries
 * - Accounts & debt promissory notes
 * - Vessel condition, scars & heirloom
 * - Family, crew & lineage
 * - Village standings & partnership
 * - Heritage & knowledge transmission
 */

import { useState } from 'react'
import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { Icon } from '../components/kit.js'
import { LogbookToday } from './logbook/LogbookToday.js'
import { LogbookChronicle } from './logbook/LogbookChronicle.js'
import { LogbookAccounts } from './logbook/LogbookAccounts.js'
import { LogbookBoat } from './logbook/LogbookBoat.js'
import { LogbookFamily } from './logbook/LogbookFamily.js'
import { LogbookReputation } from './logbook/LogbookReputation.js'
import { LogbookKnowledgeAside } from './logbook/LogbookKnowledgeAside.js'
import { LogbookFishCollection } from './logbook/LogbookFishCollection.js'

export enum LogbookTab {
  Today = 'today',
  Chronicle = 'chronicle',
  Accounts = 'accounts',
  Boat = 'boat',
  Family = 'family',
  Reputation = 'reputation',
  Species = 'species',
}

const TAB_ICONS: Record<LogbookTab, string> = {
  [LogbookTab.Today]: 'auto_stories',
  [LogbookTab.Chronicle]: 'history_edu',
  [LogbookTab.Accounts]: 'account_balance_wallet',
  [LogbookTab.Boat]: 'sailing',
  [LogbookTab.Family]: 'diversity_3',
  [LogbookTab.Reputation]: 'workspace_premium',
  [LogbookTab.Species]: 'set_meal',
}

export interface LogbookScreenProps {
  readonly initialTab?: LogbookTab
}

export function LogbookScreen({ initialTab = LogbookTab.Today }: LogbookScreenProps): JSX.Element {
  const game = useGameStore((s) => s.game)
  const payNoteEarly = useGameStore((s) => s.payNoteEarly)
  const teachKnowledge = useGameStore((s) => s.teachKnowledge)
  const addLogReflection = useGameStore((s) => s.addLogReflection)

  const [tab, setTab] = useState<LogbookTab>(initialTab)
  const { lang, strings } = useTranslation()
  const t = strings.logbook

  const tabLabels: Record<LogbookTab, string> = {
    [LogbookTab.Today]: t.tabs.today,
    [LogbookTab.Chronicle]: t.tabs.chronicle,
    [LogbookTab.Accounts]: t.tabs.accounts,
    [LogbookTab.Boat]: t.tabs.boat,
    [LogbookTab.Family]: t.tabs.family,
    [LogbookTab.Reputation]: t.tabs.reputation,
    [LogbookTab.Species]: t.tabs.species,
  }

  return (
    <div className="stack hud-drawer">
      {/* Top title and section navigation */}
      <div className="row flex-wrap">
        <h1 className="heading-2 flex items-center gap-space-sm text-primary">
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

      {/* Main layout with active section and knowledge sidebar */}
      <div className="page-grid">
        <div className="stack">
          {tab === LogbookTab.Today && <LogbookToday game={game} strings={strings} />}

          {tab === LogbookTab.Chronicle && (
            <LogbookChronicle
              game={game}
              strings={strings}
              lang={lang}
              onAddReflection={addLogReflection}
            />
          )}

          {tab === LogbookTab.Accounts && (
            <LogbookAccounts game={game} strings={strings} lang={lang} onPayNote={payNoteEarly} />
          )}

          {tab === LogbookTab.Boat && <LogbookBoat game={game} strings={strings} />}

          {tab === LogbookTab.Family && (
            <LogbookFamily game={game} strings={strings} onTeachKnowledge={teachKnowledge} />
          )}

          {tab === LogbookTab.Reputation && <LogbookReputation game={game} strings={strings} />}

          {tab === LogbookTab.Species && (
            <LogbookFishCollection game={game} strings={strings} language={lang} />
          )}
        </div>

        <LogbookKnowledgeAside game={game} strings={strings} onTeachKnowledge={teachKnowledge} />
      </div>
    </div>
  )
}
