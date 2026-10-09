/**
 * The one top navigation shared by every screen (Stitch: fixed bar with
 * brand · KPI strip · tabs · settings).
 *
 *   Title            brand + settings only
 *   Prologue /       brand + KPIs + tabs shown but disabled (story flow)
 *   Settlement
 *   everything else  full bar, current tab highlighted
 */

import { useRef } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { Icon } from './kit.js'
import { SettingsMenu } from './SettingsMenu.js'
import { useNavHeight } from '../useNavHeight.js'

const LIRE_PER_COIN = 500
const DEFAULT_FLEET_SCORE = 74

enum NavMode {
  Minimal = 'minimal',
  Flow = 'flow',
  Full = 'full',
}

enum TopTab {
  SeaTable = 'seatable',
  Harbor = 'harbor',
  Squero = 'squero',
  Logbook = 'logbook',
}

/** Which top tab a screen belongs to; null when it belongs to none. */
const TAB_OF_SCREEN: Partial<Record<AppTab, TopTab>> = {
  [AppTab.Game]: TopTab.SeaTable,
  [AppTab.SeaTable]: TopTab.SeaTable,
  [AppTab.Harbor]: TopTab.Harbor,
  [AppTab.Squero]: TopTab.Squero,
  [AppTab.SailEditor]: TopTab.Squero,
  [AppTab.Lab]: TopTab.Squero,
  [AppTab.Logbook]: TopTab.Logbook,
}

const SCREEN_OF_TAB: Record<TopTab, AppTab> = {
  [TopTab.SeaTable]: AppTab.SeaTable,
  [TopTab.Harbor]: AppTab.Harbor,
  [TopTab.Squero]: AppTab.Squero,
  [TopTab.Logbook]: AppTab.Logbook,
}

function modeOf(tab: AppTab): NavMode {
  if (tab === AppTab.Title) {
    return NavMode.Minimal
  }

  if (tab === AppTab.Prologue || tab === AppTab.Settlement) {
    return NavMode.Flow
  }

  return NavMode.Full
}

const ERA_LABEL: Record<string, string> = {
  prologue: 'Prologo: 1948',
  e1: 'Era I: Vela',
  e2: 'Era II: Motoveliero',
  e3: 'Era III: Motopeschereccio',
  e4: 'Era IV: Turbosoffiante',
  epilogue: 'Epilogo: Il Museo',
}

function Kpi({
  icon,
  label,
  value,
  title,
}: {
  icon: string
  label: string
  value: string
  title?: string
}): JSX.Element {
  return (
    <div className="kpi" title={title}>
      <Icon name={icon} className="text-[17px] text-primary" />
      <div className="flex flex-col">
        <span className="kpi-label">{label}</span>
        <span className="kpi-value">{value}</span>
      </div>
    </div>
  )
}

export function TopNav(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const activeTab = useGameStore((s) => s.activeTab)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()
  const headerRef = useRef<HTMLElement>(null)
  useNavHeight(headerRef)

  const mode = modeOf(activeTab)
  const currentTab = TAB_OF_SCREEN[activeTab]
  const { year, season, day } = game.date
  const seasonName = strings.common.seasons[season] ?? season
  const eraLabel = ERA_LABEL[game.era] ?? game.era

  const tabLabels: Record<TopTab, string> = {
    [TopTab.SeaTable]: strings.nav.seaTable,
    [TopTab.Harbor]: strings.nav.harbor,
    [TopTab.Squero]: strings.nav.squero,
    [TopTab.Logbook]: strings.nav.logbook,
  }

  return (
    <header ref={headerRef} className="topnav">
      <div className="topnav-inner">
        <div className="topnav-brand">
          <button
            type="button"
            onClick={() => setActiveTab(AppTab.Title)}
            className="h-10 w-10 shrink-0 transition-transform hover:scale-105"
            title={strings.nav.returnTitle}
          >
            <img
              src="/assets/illustrations/logo_emblem.svg"
              alt="Teresina"
              className="h-full w-full object-contain drop-shadow-sm"
            />
          </button>

          <div className="flex flex-col justify-center">
            <div className="flex items-baseline gap-space-sm">
              <span className="topnav-title">TERESINA</span>
              {mode !== NavMode.Minimal && (
                <span className="chip-primary hidden sm:inline-flex">
                  {year} • {eraLabel}
                </span>
              )}
            </div>
            <div className="flex items-center gap-space-xs text-xs text-on-surface-variant">
              {mode !== NavMode.Minimal && (
                <>
                  <Icon name="water" className="text-[14px] text-tertiary" />
                  <span className="font-medium capitalize">
                    {seasonName} • {strings.common.day} {day}
                  </span>
                  <span className="hidden text-outline-variant sm:inline">•</span>
                </>
              )}
              <span className="hidden font-grotesk text-[11px] font-semibold uppercase tracking-wider text-outline sm:inline">
                Adriatico Settentrionale
              </span>
            </div>
          </div>
        </div>

        {mode !== NavMode.Minimal && (
          <div className="topnav-kpis">
            <Kpi
              icon="payments"
              label={strings.nav.treasury}
              value={`${game.cash} ${strings.common.coins} • ${(game.cash * LIRE_PER_COIN).toLocaleString()} L.`}
              title={strings.nav.cashTooltip}
            />
            <Kpi
              icon="history_edu"
              label={strings.common.cambiali}
              value={game.notes.length > 0 ? String(game.notes.length) : strings.nav.noDebts}
              title={strings.nav.notesTooltip}
            />
            <Kpi icon="favorite" label={strings.nav.morale} value={`${game.family.morale}%`} />
            <Kpi
              icon="sailing"
              label={strings.nav.fleet}
              value={String(game.reputation.fleet ?? DEFAULT_FLEET_SCORE)}
            />
          </div>
        )}

        {mode !== NavMode.Minimal && (
          <nav className="topnav-tabs" aria-label="Main">
            {Object.values(TopTab).map((tab) => (
              <button
                key={tab}
                type="button"
                className="topnav-tab"
                aria-current={currentTab === tab ? 'page' : undefined}
                disabled={mode === NavMode.Flow}
                onClick={() => setActiveTab(SCREEN_OF_TAB[tab])}
              >
                {tabLabels[tab]}
              </button>
            ))}
          </nav>
        )}

        <SettingsMenu />
      </div>
    </header>
  )
}
