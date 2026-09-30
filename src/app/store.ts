/**
 * Application state store (§13.1, §13.2).
 *
 * Bridges React UI components to pure core simulation engines:
 *
 *   ┌────────────────────────────────┐
 *   │ React UI Screens (§12.1)       │
 *   └───────────────▲────────────────┘
 *                   │ useGameStore()
 *   ┌───────────────▼────────────────┐
 *   │ App Store (Zustand)            │
 *   └───────────────▲────────────────┘
 *                   │ Pure reductions
 *   ┌───────────────▼────────────────┐
 *   │ Core (sortie, market, economy) │
 *   └────────────────────────────────┘
 */

import { create } from 'zustand'
import { DAYS_PER_SEASON, WINTER_DAYS } from '../core/balance.js'
import { createCampaignState, tallyPescheriaSales } from '../core/campaign/campaign.js'
import { settleSeason, type SettlementReport } from '../core/economy.js'
import { sellAll, type SaleResult } from '../core/market.js'
import { dayIndex, dayStreams } from '../core/rng.js'
import { beginDay, seaStep, type SeaContext, type SeaStreams } from '../core/sea/sortie.js'
import type { Forecast } from '../core/sea/weather.js'
import type {
  Action,
  CharacterId,
  EmittedEvent,
  EraId,
  GameState,
  Season,
  ZoneId,
} from '../core/types.js'

export enum DayChoice {
  Sea = 'sea',
  Land = 'land',
}

export enum DrawerVisibility {
  Open = 'open',
  Closed = 'closed',
  Toggle = 'toggle',
}

export enum AppTab {
  Game = 'game',
  Lab = 'lab',
  Styleguide = 'styleguide',
}

export interface SortieConfig {
  zone: ZoneId
  crew: CharacterId[]
  paired: boolean
  provisions: 'standard' | 'short'
  fuel: number
}

export interface GameStoreState {
  game: GameState
  context: SeaContext | null
  streams: SeaStreams | null
  forecast: Forecast | null
  emitted: EmittedEvent[]
  saleResult: SaleResult | null
  settlementReport: SettlementReport | null
  logbookOpen: boolean
  activeTab: AppTab

  initGame: (seed?: string, era?: EraId) => void
  decideDay: (choice: DayChoice) => void
  prepSortie: (config: SortieConfig) => void
  stepSea: (action: Action) => void
  sellCatch: () => void
  finishDay: () => void
  finishSettlement: () => void
  setLogbook: (visibility: DrawerVisibility) => void
  setActiveTab: (tab: AppTab) => void
}

const DEFAULT_SEED = 'teresina-1948'
const DEFAULT_ERA: EraId = 'e1'

const NEXT_SEASON_MAP: Record<Season, Season> = {
  spring: 'summer',
  summer: 'autumn',
  autumn: 'winter',
  winter: 'spring',
}

/**
 * Initializes day weather streams and dawn forecast for the current date.
 */
function setupDawn(state: GameState): {
  streams: SeaStreams
  context: SeaContext
  forecast: Forecast
  emitted: EmittedEvent[]
} {
  const { year, season, day } = state.date
  const index = dayIndex(year, season, day)
  const streams = dayStreams(state.seed, index) as SeaStreams
  const setup = beginDay(state, streams)

  return {
    streams,
    context: setup.context,
    forecast: setup.forecast,
    emitted: setup.emitted,
  }
}

function daysInSeason(season: Season): number {
  return season === 'winter' ? WINTER_DAYS : DAYS_PER_SEASON
}

export const useGameStore = create<GameStoreState>((set, get) => {
  const initialGame = createCampaignState({
    seed: DEFAULT_SEED,
    eras: [DEFAULT_ERA],
    bot: 'cautious',
    years: 3,
  })
  const initialDawn = setupDawn(initialGame)

  return {
    game: initialGame,
    context: initialDawn.context,
    streams: initialDawn.streams,
    forecast: initialDawn.forecast,
    emitted: initialDawn.emitted,
    saleResult: null,
    settlementReport: null,
    logbookOpen: false,
    activeTab: AppTab.Game,

    initGame: (seed = DEFAULT_SEED, era = DEFAULT_ERA): void => {
      const game = createCampaignState({
        seed,
        eras: [era],
        bot: 'cautious',
        years: 3,
      })
      const dawn = setupDawn(game)

      set({
        game,
        context: dawn.context,
        streams: dawn.streams,
        forecast: dawn.forecast,
        emitted: dawn.emitted,
        saleResult: null,
        settlementReport: null,
      })
    },

    decideDay: (choice: DayChoice): void => {
      const { game } = get()

      if (choice === DayChoice.Sea) {
        set({
          game: { ...game, phase: 'prep' },
        })
        return
      }

      set({
        game: { ...game, phase: 'land' },
      })
    },

    prepSortie: (config: SortieConfig): void => {
      const { game, streams, context } = get()
      if (!streams || !context) {
        return
      }

      const prepAction: Action = {
        type: 'PREP_SORTIE',
        zone: config.zone,
        crew: config.crew,
        paired: config.paired,
        provisions: config.provisions,
        fuel: config.fuel,
      }

      const result = seaStep({ state: game, streams, context }, prepAction)

      set({
        game: { ...result.state, phase: 'sea' },
        emitted: result.emitted,
      })
    },

    stepSea: (action: Action): void => {
      const { game, streams, context, emitted } = get()
      if (!streams || !context) {
        return
      }

      const result = seaStep({ state: game, streams, context }, action)
      const nextEmitted = [...emitted, ...result.emitted]

      const sortie = result.state.sortie
      const arrivedAtPort = sortie?.phase === 'arrived'

      if (arrivedAtPort) {
        set({
          game: { ...result.state, phase: 'market' },
          emitted: nextEmitted,
        })
        return
      }

      set({
        game: result.state,
        emitted: nextEmitted,
      })
    },

    sellCatch: (): void => {
      const { game, streams, context } = get()
      if (!streams || !context) {
        return
      }

      const supply = context.fleet.supply
      const beforeMarket = (game.sortie?.block ?? 0) <= 8

      const result = sellAll(game, {
        era: game.era,
        season: game.date.season,
        supply,
        iceBox: game.boat.hasIceBox,
        beforeMarket,
        villageRep: game.reputation.village,
        pescheriaRep: game.reputation.pescheria,
        rng: streams.events,
      })

      tallyPescheriaSales(game, result)

      set({
        game: { ...game, phase: 'night' },
        saleResult: result,
      })
    },

    finishDay: (): void => {
      const { game } = get()
      const currentSeason = game.date.season
      const currentYear = game.date.year
      const currentDay = game.date.day
      const seasonLength = daysInSeason(currentSeason)

      // Within season: advance to next day.
      if (currentDay < seasonLength) {
        const nextGame: GameState = {
          ...game,
          date: { ...game.date, day: currentDay + 1 },
          phase: 'dawn',
          sortie: undefined,
        }
        const dawn = setupDawn(nextGame)

        set({
          game: nextGame,
          context: dawn.context,
          streams: dawn.streams,
          forecast: dawn.forecast,
          emitted: dawn.emitted,
          saleResult: null,
        })
        return
      }

      // End of season reached: execute quarterly settlement.
      const settlement = settleSeason(game, { season: currentSeason, year: currentYear })

      set({
        game: { ...game, phase: 'settlement', sortie: undefined },
        settlementReport: settlement,
        saleResult: null,
      })
    },

    finishSettlement: (): void => {
      const { game } = get()
      const currentSeason = game.date.season
      const currentYear = game.date.year
      const nextSeason = NEXT_SEASON_MAP[currentSeason]
      const nextYear = currentSeason === 'winter' ? currentYear + 1 : currentYear

      const nextGame: GameState = {
        ...game,
        date: { year: nextYear, season: nextSeason, day: 1 },
        phase: 'dawn',
        sortie: undefined,
      }
      const dawn = setupDawn(nextGame)

      set({
        game: nextGame,
        context: dawn.context,
        streams: dawn.streams,
        forecast: dawn.forecast,
        emitted: dawn.emitted,
        settlementReport: null,
      })
    },

    setLogbook: (visibility: DrawerVisibility): void => {
      const { logbookOpen } = get()

      if (visibility === DrawerVisibility.Toggle) {
        set({ logbookOpen: !logbookOpen })
        return
      }

      set({ logbookOpen: visibility === DrawerVisibility.Open })
    },

    setActiveTab: (tab: AppTab): void => {
      set({ activeTab: tab })
    },
  }
})
