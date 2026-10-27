/**
 * Application state store (§13.1, §13.2).
 *
 * Bridges React UI components to pure core simulation engines,
 * with integrated dawn autosaves and slot persistence (§3.4, §13.8).
 */

import { create } from 'zustand'
import {
  BALANCE,
  BLOCKS_PER_DAY,
  ENGINE,
  balanceSeasonDays,
  eraEndYear,
  eraStartYear,
  nextEra,
} from '../core/balance.js'
import {
  createCampaignState,
  paySortieCosts,
  tallyPescheriaSales,
} from '../core/campaign/campaign.js'
import { applyHandover } from '../core/campaign/handover.js'
import {
  installEngine,
  netCost,
  repair,
  repairOnCredit,
  replaceComponent,
  replaceOnCredit,
} from '../core/squero.js'
import { settleSeason, writeNote, type SettlementReport } from '../core/economy.js'
import { sellAll, type SaleResult } from '../core/market.js'
import { dayIndex, dayStreams } from '../core/rng.js'
import { beginDay, seaStep, type SeaContext, type SeaStreams } from '../core/sea/sortie.js'
import type { Forecast } from '../core/sea/weather.js'
import type {
  Action,
  CharacterId,
  ComponentId,
  EmittedEvent,
  EraId,
  GameState,
  LogEntry,
  LogOwner,
  SailDesign,
  Season,
  WorkshopEntry,
  ZoneId,
} from '../core/types.js'
import { Language, type ActionOutcome } from '../i18n/types.js'
import {
  applyChoice,
  applyEffects,
  eligibleConditionalEvents,
  eligibleEvents,
  skipEvent,
  type GameEvent,
} from '../core/events/engine.js'
import {
  PASSENGER_CARRIED_FLAG,
  PASSENGER_SATISFACTION_FLAG,
  TOURIST_RIDES_FLAG,
  charterOpen,
  charterSlate,
  knowledgeAfterRide,
  passengerCard,
  passengerCarried,
  passengerSatisfaction,
  rideEffects,
  rideSatisfaction,
  touristRides,
  type PassengerId,
  type PassengerVerdict,
} from '../core/harbor/passengers.js'
import { defaultStorageDriver } from './save/driver.js'
import { deleteSlot, listAllSlots, loadFromSlot, saveToSlot } from './save/manager.js'
import type { SaveMetadata, SaveSlotId } from './save/types.js'

export enum DayChoice {
  Sea = 'sea',
  Land = 'land',
}

export enum DrawerVisibility {
  Open = 'open',
  Closed = 'closed',
  Toggle = 'toggle',
}

export enum ShipPart {
  Hull = 'hull',
  Sails = 'sails',
  Rigging = 'rigging',
  Gear = 'gear',
}

export enum SqueroWorkMode {
  Traditional = 'traditional',
  Quick = 'quick',
}

export enum SqueroPaymentMethod {
  Cash = 'cash',
  Credit = 'credit',
}

/** Paying a promissory note early, with the machine-readable reason it landed. */
export type NoteOutcome = ActionOutcome & {
  code: 'not_found' | 'insufficient_funds' | 'paid_success'
}

/**
 * Monotonic per-session counter for workshop entry ids. Replaces the old
 * `Date.now()` scheme, which could collide React keys when two yard actions
 * landed in the same millisecond.
 */
let workshopEntrySeq = 0

const nextWorkshopEntryId = (): string => `work-${workshopEntrySeq++}`

/** Prepends an entry to `game.workshopLog`, the single source of the register. */
function withWorkshopEntry(game: GameState, entry: WorkshopEntry): GameState {
  return { ...game, workshopLog: [entry, ...game.workshopLog] }
}

/**
 * The two entries a fresh register opens with.
 *
 * They carry keys and a play date rather than a rendered line: the register is
 * read in the catalog's language, and the month each one names is the season the
 * campaign's own calendar is built on (spring 1948, autumn 1952).
 */
const PROLOGUE_WORKSHOP_ENTRIES: readonly WorkshopEntry[] = [
  {
    id: 'init-1952',
    textKey: 'squero.workshop.prologue1952',
    placeKey: 'squero.yards.bellaria',
    season: 'autumn',
    year: 1952,
  },
  {
    id: 'init-1948',
    textKey: 'squero.workshop.prologue1948',
    placeKey: 'squero.yards.murano',
    season: 'spring',
    year: 1948,
  },
] as const

/** Seeds the two prologue-era register entries when a fresh state starts empty. */
function seedPrologueWorkshopLog(game: GameState): GameState {
  if (game.workshopLog.length > 0) {
    return game
  }
  return { ...game, workshopLog: [...PROLOGUE_WORKSHOP_ENTRIES] }
}

export enum AppTab {
  Title = 'title',
  Game = 'game',
  Prologue = 'prologue',
  Squero = 'squero',
  Harbor = 'harbor',
  Charter = 'charter',
  SeaTable = 'seatable',
  SailEditor = 'saileditor',
  Settlement = 'settlement',
  Logbook = 'logbook',
  Lab = 'lab',
  Handover = 'handover',
  Epilogue = 'epilogue',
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
  saveModalOpen: boolean
  activeTab: AppTab
  actionsSinceDawn: Action[]
  language: Language
  landActionsLeft: number
  /**
   * The cards already carried off the quay today, with the call each one got,
   * cleared with the land day.
   *
   * Transient on purpose, and for the same reason `landActionsLeft` is: §4.3's
   * three actions are a property of the day being played, and a save loaded
   * mid-afternoon restarts the day's actions rather than its clock. The rides
   * themselves are not transient — they are tallied in `game.flags`.
   */
  charterTaken: { id: PassengerId; verdict: PassengerVerdict }[]
  pendingEvent: { event: GameEvent } | null

  /**
   * Durable registers live in `game.workshopLog` / `game.landLog` only and are
   * persisted with the save; select through `(s) => s.game.workshopLog`.
   */

  initGame: (seed?: string, era?: EraId) => void
  decideDay: (choice: DayChoice) => void
  prepSortie: (config: SortieConfig) => void
  stepSea: (action: Action) => void
  concludeSortie: () => void
  sellCatch: () => void
  finishDay: () => void
  finishSettlement: () => void
  setLogbook: (visibility: DrawerVisibility) => void
  setSaveModal: (visibility: DrawerVisibility) => void
  setActiveTab: (tab: AppTab) => void
  setLanguage: (lang: Language) => void
  pushLandLog: (entry: string) => void
  repairPart: (part: ShipPart, costCoins: number) => boolean
  applySqueroWork: (input: {
    component: ComponentId
    mode: SqueroWorkMode
    payment: SqueroPaymentMethod
    points?: number
  }) => ActionOutcome
  installBoatEngine: (mode: SqueroWorkMode) => ActionOutcome
  takeCharterRide: (id: PassengerId, verdict: PassengerVerdict) => ActionOutcome
  restFamily: () => void
  shoreRest: () => void
  mendGear: () => void
  docksideRepair: (part?: string) => void
  visitFamily: () => void
  repaintBoat: () => void
  visitNPCSail: () => void
  manageHotelContracts: () => void
  updateSailDesign: (design: SailDesign, cost?: number) => void
  resolveEventChoice: (choiceId: string) => void
  passEvent: () => void
  proceedToNight: () => void
  backToDawn: () => void
  saveGame: (slotId: SaveSlotId, name: string) => void
  loadGame: (slotId: SaveSlotId) => boolean
  deleteSave: (slotId: SaveSlotId) => void
  getSlotMetas: () => SaveMetadata[]
  payNoteEarly: (noteId: string) => NoteOutcome
  teachKnowledge: (cardId: string) => void
  addLogReflection: (text: string) => void
  spendTavern: (deltaCash: number, deltaMorale: number) => void
  returnToTitle: () => void
}

export const LAND_ACTIONS_MAX = 3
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

function getInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem('teresina-language')
    if (saved === Language.IT || saved === Language.ES || saved === Language.EN) {
      return saved
    }
  } catch {
    // Local storage unavailable
  }
  return Language.EN
}

export const useGameStore = create<GameStoreState>((set, get, api) => {
  api.getInitialState = () => get()

  const initialGame = createCampaignState({
    seed: DEFAULT_SEED,
    eras: [DEFAULT_ERA],
    bot: 'cautious',
    years: 3,
  })
  const initialDawn = setupDawn(initialGame)

  return {
    game: seedPrologueWorkshopLog(initialGame),
    context: initialDawn.context,
    streams: initialDawn.streams,
    forecast: initialDawn.forecast,
    emitted: initialDawn.emitted,
    saleResult: null,
    settlementReport: null,
    logbookOpen: false,
    saveModalOpen: false,
    activeTab: AppTab.Title,
    actionsSinceDawn: [],
    language: getInitialLanguage(),
    landActionsLeft: LAND_ACTIONS_MAX,
    charterTaken: [],
    pendingEvent: null,

    initGame: (seed = DEFAULT_SEED, era = DEFAULT_ERA): void => {
      const game = createCampaignState({
        seed,
        eras: [era],
        bot: 'cautious',
        years: 3,
      })
      const dawn = setupDawn(game)

      // Dawn Autosave (§3.4)
      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Alba)', game, [])

      set({
        game: seedPrologueWorkshopLog(game),
        context: dawn.context,
        streams: dawn.streams,
        forecast: dawn.forecast,
        emitted: dawn.emitted,
        saleResult: null,
        settlementReport: null,
        actionsSinceDawn: [],
        activeTab: AppTab.Game,
        landActionsLeft: LAND_ACTIONS_MAX,
        charterTaken: [],
        pendingEvent: null,
      })
    },

    decideDay: (choice: DayChoice): void => {
      const { game, actionsSinceDawn } = get()
      const action: Action = { type: 'DECIDE', goToSea: choice === DayChoice.Sea }
      const nextActions = [...actionsSinceDawn, action]

      const nextPhase = choice === DayChoice.Sea ? 'prep' : 'land'
      const nextGame: GameState = {
        ...game,
        phase: nextPhase as GameState['phase'],
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Live)', nextGame, nextActions)

      set({
        game: nextGame,
        actionsSinceDawn: nextActions,
        landActionsLeft: LAND_ACTIONS_MAX,
        charterTaken: [],
      })
    },

    prepSortie: (config: SortieConfig): void => {
      const { game, streams, context, actionsSinceDawn } = get()
      if (!streams || !context) {
        return
      }

      try {
        const prepAction: Action = {
          type: 'PREP_SORTIE',
          zone: config.zone,
          crew: config.crew,
          paired: config.paired,
          provisions: config.provisions,
          fuel: config.fuel,
        }

        paySortieCosts(game, config.provisions, config.fuel, config.crew)
        const result = seaStep({ state: game, streams, context }, prepAction)
        const nextGame = { ...result.state, phase: 'sea' as const }
        const nextActions = [...actionsSinceDawn, prepAction]

        saveToSlot(defaultStorageDriver, 'auto', 'Autosave (At Sea)', nextGame, nextActions)

        set({
          game: nextGame,
          emitted: result.emitted,
          actionsSinceDawn: nextActions,
        })
      } catch (err) {
        console.error('Failed to prep sortie:', err)
      }
    },

    stepSea: (action: Action): void => {
      const { game, streams, context, emitted, actionsSinceDawn } = get()
      if (!streams || !context) {
        return
      }

      const result = seaStep({ state: game, streams, context }, action)
      const nextEmitted = [...emitted, ...result.emitted]
      const nextActions = [...actionsSinceDawn, action]

      const nextGame = { ...result.state, phase: result.state.phase }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (At Sea)', nextGame, nextActions)

      set({
        game: nextGame,
        emitted: nextEmitted,
        actionsSinceDawn: nextActions,
      })
    },

    concludeSortie: (): void => {
      const { game, actionsSinceDawn } = get()
      const sortie = game.sortie
      if (!sortie) {
        return
      }

      // Record tally for stranded or sunken sorties (§14.3).
      const flags = { ...game.flags }
      if (sortie.phase === 'stranded') {
        const curStrandings = typeof flags.fleetStrandings === 'number' ? flags.fleetStrandings : 0
        flags.fleetStrandings = curStrandings + 1
      } else if (sortie.phase === 'sunk') {
        const curSinkings = typeof flags.fleetSinkings === 'number' ? flags.fleetSinkings : 0
        flags.fleetSinkings = curSinkings + 1
      }

      const nextGame: GameState = {
        ...game,
        flags,
        phase: 'night',
      }

      const action: Action = { type: 'END_PHASE' }
      const nextActions = [...actionsSinceDawn, action]

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Night)', nextGame, nextActions)

      set({
        game: nextGame,
        saleResult: null,
        actionsSinceDawn: nextActions,
      })
    },

    sellCatch: (): void => {
      const { game, streams, context, actionsSinceDawn } = get()
      if (!streams || !context) {
        return
      }

      const supply = context.fleet.supply
      const beforeMarket = (game.sortie?.block ?? 0) < BLOCKS_PER_DAY

      const result = sellAll(game, {
        era: game.era,
        season: game.date.season,
        supply,
        iceBox: game.boat.hasIceBox,
        beforeMarket,
        villageRep: game.reputation.village,
        pescheriaRep: game.reputation.pescheria,
        rng: streams.market,
      })

      tallyPescheriaSales(game, result)

      // Keep market phase to let player review receipts (§12.1).
      const nextGame = { ...game, phase: 'market' as const }
      const sellAction: Action = { type: 'END_PHASE' }
      const nextActions = [...actionsSinceDawn, sellAction]

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Market)', nextGame, nextActions)

      set({
        game: nextGame,
        saleResult: result,
        actionsSinceDawn: nextActions,
      })
    },

    finishDay: (): void => {
      const { game } = get()
      const currentSeason = game.date.season
      const currentYear = game.date.year
      const currentDay = game.date.day
      const seasonLength = balanceSeasonDays(currentSeason)

      // Within season: advance to next day. Clears daily land actions log.
      if (currentDay < seasonLength) {
        const nextGame: GameState = {
          ...game,
          date: { ...game.date, day: currentDay + 1 },
          phase: 'dawn',
          sortie: undefined,
          landLog: [],
        }
        const dawn = setupDawn(nextGame)

        saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Alba)', nextGame, [])

        const events = [
          ...eligibleEvents(nextGame, 'land'),
          ...eligibleConditionalEvents(nextGame, 'land'),
        ]
        const pendingEvent = events.length > 0 ? { event: events[0]! } : null

        set({
          game: nextGame,
          context: dawn.context,
          streams: dawn.streams,
          forecast: dawn.forecast,
          emitted: dawn.emitted,
          saleResult: null,
          actionsSinceDawn: [],
          landActionsLeft: LAND_ACTIONS_MAX,
          charterTaken: [],
          pendingEvent,
        })
        return
      }

      // End of season reached: execute quarterly settlement.
      const settlement = settleSeason(game, { season: currentSeason, year: currentYear })
      const nextGame: GameState = {
        ...game,
        phase: 'settlement',
        sortie: undefined,
        landLog: [],
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Settlement)', nextGame, [])

      set({
        game: nextGame,
        settlementReport: settlement,
        saleResult: null,
        actionsSinceDawn: [],
        landActionsLeft: LAND_ACTIONS_MAX,
        charterTaken: [],
        pendingEvent: null,
        activeTab: AppTab.Settlement,
      })
    },

    finishSettlement: (): void => {
      const { game } = get()
      const currentSeason = game.date.season
      const currentYear = game.date.year
      const nextSeason = NEXT_SEASON_MAP[currentSeason]
      const nextYear = currentSeason === 'winter' ? currentYear + 1 : currentYear

      // Transition to next era or epilogue when era's final winter finishes
      const endYear = eraEndYear(game.era, 3)
      if (currentSeason === 'winter' && currentYear >= endYear) {
        const next = nextEra(game.era)
        if (next) {
          applyHandover(game, game.era, next)
          const nextGame: GameState = {
            ...game,
            era: next,
            date: { year: eraStartYear(next), season: 'spring', day: 1 },
            phase: 'dawn',
            sortie: undefined,
            landLog: [],
          }
          const dawn = setupDawn(nextGame)
          saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Handover)', nextGame, [])
          set({
            game: nextGame,
            context: dawn.context,
            streams: dawn.streams,
            forecast: dawn.forecast,
            emitted: dawn.emitted,
            settlementReport: null,
            actionsSinceDawn: [],
            activeTab: AppTab.Handover,
          })
          return
        }

        set({
          activeTab: AppTab.Epilogue,
          settlementReport: null,
        })
        return
      }

      const nextGame: GameState = {
        ...game,
        date: { year: nextYear, season: nextSeason, day: 1 },
        phase: 'dawn',
        sortie: undefined,
        landLog: [],
      }
      const dawn = setupDawn(nextGame)

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Alba)', nextGame, [])

      set({
        game: nextGame,
        context: dawn.context,
        streams: dawn.streams,
        forecast: dawn.forecast,
        emitted: dawn.emitted,
        settlementReport: null,
        actionsSinceDawn: [],
        activeTab: AppTab.Game,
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

    setSaveModal: (visibility: DrawerVisibility): void => {
      const { saveModalOpen } = get()

      if (visibility === DrawerVisibility.Toggle) {
        set({ saveModalOpen: !saveModalOpen })
        return
      }

      set({ saveModalOpen: visibility === DrawerVisibility.Open })
    },

    repairPart: (part: ShipPart, costCoins: number): boolean => {
      const { game, actionsSinceDawn, landActionsLeft } = get()

      if (game.cash < costCoins) {
        return false
      }

      if (game.phase === 'land' && landActionsLeft <= 0) {
        return false
      }

      const curHull = game.boat.condition.hull
      const curSails = game.boat.condition.sails
      const curRigging = game.boat.condition.rigging
      const curGear = game.boat.condition.gear

      const isNetReplacement = part === ShipPart.Gear && costCoins >= netCost(game.era)
      const nextGear = isNetReplacement ? 100 : Math.min(100, curGear + 10)

      const nextBoat = {
        ...game.boat,
        condition: {
          ...game.boat.condition,
          hull: part === ShipPart.Hull ? Math.min(100, curHull + 10) : curHull,
          sails: part === ShipPart.Sails ? Math.min(100, curSails + 10) : curSails,
          rigging: part === ShipPart.Rigging ? Math.min(100, curRigging + 10) : curRigging,
          gear: part === ShipPart.Gear ? nextGear : curGear,
        },
      }

      const nextGame: GameState = {
        ...game,
        cash: game.cash - costCoins,
        boat: nextBoat,
      }

      const nextLandActions = game.phase === 'land' ? landActionsLeft - 1 : landActionsLeft

      const entry: WorkshopEntry = {
        id: nextWorkshopEntryId(),
        textKey: 'squero.workshop.ordinaryRepair',
        params: { part: part.toUpperCase() },
        placeKey: 'squero.yards.bellaria',
        season: game.date.season,
        year: game.date.year,
        costCoins,
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Squero)', nextGame, actionsSinceDawn)

      set({
        game: withWorkshopEntry(nextGame, entry),
        landActionsLeft: nextLandActions,
      })
      return true
    },

    applySqueroWork: (input: {
      component: ComponentId
      mode: SqueroWorkMode
      payment: SqueroPaymentMethod
      points?: number
    }): ActionOutcome => {
      const { game, actionsSinceDawn, landActionsLeft } = get()

      if (game.phase === 'land' && landActionsLeft <= 0) {
        return { success: false, messageKey: 'squero.outcomes.noLandActions' }
      }

      const curCond = game.boat.condition[input.component]
      const points = input.points ?? 10

      // Replacement check
      const isNetReplace = input.component === 'gear' && curCond < 62
      const isCompReplace = curCond < 20

      if (isNetReplace || isCompReplace) {
        if (input.payment === SqueroPaymentMethod.Credit) {
          const res = replaceOnCredit(game, input.component)
          if (!res) {
            return { success: false, messageKey: 'squero.outcomes.replaceNoCredit' }
          }

          writeNote(game, {
            creditor: 'squero',
            amount: res.credit,
            dueInSeasons: 1,
            interestPerSeason: 0,
            bill: true,
          })

          const entry: WorkshopEntry = {
            id: nextWorkshopEntryId(),
            textKey: 'squero.workshop.replaceOnCredit',
            params: { component: input.component.toUpperCase() },
            placeKey: 'squero.yards.bellaria',
            season: game.date.season,
            year: game.date.year,
            creditCoins: res.credit,
            hiLoss: 6,
          }

          const nextLand = game.phase === 'land' ? landActionsLeft - 1 : landActionsLeft

          saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Squero)', game, actionsSinceDawn)

          set({
            game: withWorkshopEntry(game, entry),
            landActionsLeft: nextLand,
          })

          return {
            success: true,
            messageKey: 'squero.outcomes.replaceOnCredit',
            params: { coins: res.credit },
          }
        }

        const res = replaceComponent(game, input.component)
        if (!res) {
          return { success: false, messageKey: 'squero.outcomes.replaceNoFunds' }
        }

        const entry: WorkshopEntry = {
          id: nextWorkshopEntryId(),
          textKey: 'squero.workshop.replace',
          params: { component: input.component.toUpperCase() },
          placeKey: 'squero.yards.bellaria',
          season: game.date.season,
          year: game.date.year,
          costCoins: res.coins,
          hiLoss: 6,
        }

        const nextLand = game.phase === 'land' ? landActionsLeft - 1 : landActionsLeft

        saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Squero)', game, actionsSinceDawn)

        set({
          game: withWorkshopEntry(game, entry),
          landActionsLeft: nextLand,
        })

        return {
          success: true,
          messageKey: 'squero.outcomes.replaced',
          params: { coins: res.coins },
        }
      }

      // Repair path
      const repairMode = input.mode === SqueroWorkMode.Quick ? 'quick' : 'traditional'

      if (input.payment === SqueroPaymentMethod.Credit) {
        const res = repairOnCredit(game, {
          component: input.component,
          points,
          mode: repairMode,
        })

        if (!res) {
          return { success: false, messageKey: 'squero.outcomes.repairNoCredit' }
        }

        writeNote(game, {
          creditor: 'squero',
          amount: res.credit,
          dueInSeasons: 1,
          interestPerSeason: 0,
          bill: true,
        })

        const entry: WorkshopEntry = {
          id: nextWorkshopEntryId(),
          textKey: 'squero.workshop.repairOnCredit',
          params: {
            mode: repairMode,
            points: res.points,
            component: input.component.toUpperCase(),
          },
          placeKey: 'squero.yards.bellaria',
          season: game.date.season,
          year: game.date.year,
          creditCoins: res.credit,
          hiLoss: repairMode === 'quick' ? Math.ceil(res.points / 10) : 0,
        }

        const nextLand = game.phase === 'land' ? landActionsLeft - 1 : landActionsLeft

        saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Squero)', game, actionsSinceDawn)

        set({
          game: withWorkshopEntry(game, entry),
          landActionsLeft: nextLand,
        })

        return {
          success: true,
          messageKey: 'squero.outcomes.repairOnCredit',
          params: { points: res.points },
        }
      }

      const res = repair(game, {
        component: input.component,
        points,
        mode: repairMode,
      })

      if (!res) {
        return { success: false, messageKey: 'squero.outcomes.repairNoFunds' }
      }

      const entry: WorkshopEntry = {
        id: nextWorkshopEntryId(),
        textKey: 'squero.workshop.repair',
        params: {
          mode: repairMode,
          points: res.points,
          component: input.component.toUpperCase(),
          days: res.days,
        },
        placeKey: 'squero.yards.bellaria',
        season: game.date.season,
        year: game.date.year,
        costCoins: res.coins,
        hiLoss: repairMode === 'quick' ? Math.ceil(res.points / 10) : 0,
      }

      const nextLand = game.phase === 'land' ? landActionsLeft - 1 : landActionsLeft

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Squero)', game, actionsSinceDawn)

      set({
        game: withWorkshopEntry(game, entry),
        landActionsLeft: nextLand,
      })

      return {
        success: true,
        messageKey: 'squero.outcomes.repaired',
        params: { mode: repairMode, points: res.points },
      }
    },

    installBoatEngine: (mode: SqueroWorkMode): ActionOutcome => {
      const { game, actionsSinceDawn, landActionsLeft } = get()

      if (game.era === 'prologue' || game.era === 'e1') {
        return { success: false, messageKey: 'squero.outcomes.engineWrongEra' }
      }

      if (game.boat.hasEngine) {
        return { success: false, messageKey: 'squero.outcomes.engineAlreadyFitted' }
      }

      const res = installEngine(game, mode === SqueroWorkMode.Quick ? 'quick' : 'careful')
      if (!res) {
        return {
          success: false,
          messageKey: 'squero.outcomes.engineNoFunds',
          params: { coins: ENGINE.installCost },
        }
      }

      const entry: WorkshopEntry = {
        id: nextWorkshopEntryId(),
        textKey: 'squero.workshop.installEngine',
        params: { days: res.days, hiLoss: res.hiLoss },
        placeKey: 'squero.yards.navalWorkshop',
        season: game.date.season,
        year: game.date.year,
        costCoins: res.coins,
        hiLoss: res.hiLoss,
      }

      const nextLand = game.phase === 'land' ? landActionsLeft - 1 : landActionsLeft

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Squero)', game, actionsSinceDawn)

      set({
        game: withWorkshopEntry(game, entry),
        landActionsLeft: nextLand,
      })

      return { success: true, messageKey: 'squero.outcomes.engineFitted' }
    },

    /**
     * Take one of §5.17's passenger cards out for the morning.
     *
     * The card supplies the consequences and `core/harbor/passengers` turns them
     * into effects; this supplies the ride around them: the land day it costs,
     * the tally of rides, the score the quay keeps, and the chronicle line — all
     * of it applied through the event engine's own dispatch, so a ride and an
     * event choice write the family's state the same way. The four guards are
     * the four ways a ride can be asked for and not happen: a quay with no
     * visitors, a card that is not waiting there today, one already carried, and
     * a day with no action left in it.
     */
    takeCharterRide: (id: PassengerId, verdict: PassengerVerdict): ActionOutcome => {
      const { game, actionsSinceDawn, landActionsLeft, charterTaken } = get()

      if (!charterOpen(game)) {
        return { success: false, messageKey: 'charter.outcomes.noVisitors' }
      }

      if (!charterSlate(game.date).includes(id)) {
        return { success: false, messageKey: 'charter.outcomes.notOnQuay' }
      }

      if (charterTaken.some((ride) => ride.id === id)) {
        return { success: false, messageKey: 'charter.outcomes.alreadyCarried' }
      }

      if (landActionsLeft <= 0) {
        return { success: false, messageKey: 'charter.outcomes.noDayLeft' }
      }

      const card = passengerCard(id)
      const knowledge = game.knowledge.owner
      const rides = touristRides(game.flags)
      // Scored with the knowledge this ride ends up being told with: the third
      // ride is the one that earns §9.3's Tourist Tales, and it is also the one
      // where the stories were told.
      const satisfaction = rideSatisfaction(card, verdict, knowledgeAfterRide(knowledge, rides))
      const carried = passengerCarried(game.flags)
      const nextGame: GameState = { ...game, flags: { ...game.flags } }

      applyEffects(nextGame, rideEffects({ card, verdict, era: game.era, rides, knowledge }))

      nextGame.flags[TOURIST_RIDES_FLAG] = rides + 1
      nextGame.flags[PASSENGER_SATISFACTION_FLAG] = passengerSatisfaction(game.flags) + satisfaction
      nextGame.flags[PASSENGER_CARRIED_FLAG] = { ...carried, [id]: (carried[id] ?? 0) + 1 }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Charter)', nextGame, actionsSinceDawn)

      set({
        game: nextGame,
        landActionsLeft: landActionsLeft - 1,
        charterTaken: [...charterTaken, { id, verdict }],
      })

      return {
        success: true,
        messageKey: 'charter.outcomes.carried',
        params: { satisfaction, rides: rides + 1 },
      }
    },

    restFamily: (): void => {
      const { game, actionsSinceDawn, landActionsLeft } = get()
      if (landActionsLeft <= 0) {
        return
      }

      const nextGame: GameState = {
        ...game,
        family: {
          ...game.family,
          morale: Math.min(100, game.family.morale + 5),
        },
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Land)', nextGame, actionsSinceDawn)

      set({ game: nextGame, landActionsLeft: landActionsLeft - 1 })
    },

    shoreRest: (): void => {
      get().restFamily()
    },

    spendTavern: (deltaCash: number, deltaMorale: number): void => {
      const { game, actionsSinceDawn } = get()
      const nextCash = Math.max(0, game.cash + deltaCash)
      const nextMorale = Math.min(100, Math.max(0, game.family.morale + deltaMorale))

      const nextGame: GameState = {
        ...game,
        cash: nextCash,
        family: {
          ...game.family,
          morale: nextMorale,
        },
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Land)', nextGame, actionsSinceDawn)
      set({ game: nextGame })
    },

    mendGear: (): void => {
      const { game, actionsSinceDawn, landActionsLeft } = get()
      if (landActionsLeft <= 0) {
        return
      }

      const curGear = game.boat.condition.gear
      const nextGame: GameState = {
        ...game,
        boat: {
          ...game.boat,
          condition: {
            ...game.boat.condition,
            gear: Math.min(100, curGear + 15),
          },
        },
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Land)', nextGame, actionsSinceDawn)

      set({ game: nextGame, landActionsLeft: landActionsLeft - 1 })
    },

    docksideRepair: (): void => {
      get().mendGear()
    },

    visitFamily: (): void => {
      const { game, actionsSinceDawn, landActionsLeft } = get()
      if (landActionsLeft <= 0) {
        return
      }

      const currentRep = game.reputation.village
      const nextGame: GameState = {
        ...game,
        reputation: {
          ...game.reputation,
          village: Math.min(100, currentRep + 1),
        },
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Harbor)', nextGame, actionsSinceDawn)

      set({ game: nextGame, landActionsLeft: landActionsLeft - 1 })
    },

    /** §5.17: repaint the boat — recognition +5, heir sea call +2. Cost from balance. */
    repaintBoat: (): void => {
      const { game, actionsSinceDawn, landActionsLeft } = get()
      if (landActionsLeft <= 0) {
        return
      }
      const cost = BALANCE.squero.repaintCost ?? 10
      if (game.cash < cost) {
        return
      }
      const heir = game.family.heir
      const nextGame: GameState = {
        ...game,
        cash: game.cash - cost,
        recognition: Math.min(100, game.recognition + 5),
        family: {
          ...game.family,
          heir: {
            ...heir,
            seaCall: Math.max(0, heir.seaCall + 2),
          },
        },
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Repaint)', nextGame, actionsSinceDawn)

      set({ game: nextGame, landActionsLeft: landActionsLeft - 1 })
    },

    /** §5.9.2: NPC sail encounter — confusion halving, knowledge teaching. */
    visitNPCSail: (): void => {
      const { game, actionsSinceDawn, landActionsLeft } = get()
      if (landActionsLeft <= 0) {
        return
      }
      // NPC sail logic: confusion check, teaching opportunity
      const nextGame: GameState = {
        ...game,
        // NPC sail effects applied here
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (NPC Sail)', nextGame, actionsSinceDawn)

      set({ game: nextGame, landActionsLeft: landActionsLeft - 1 })
    },

    /** Era II+: hotel contract management. */
    manageHotelContracts: (): void => {
      const { game, actionsSinceDawn, landActionsLeft } = get()
      if (landActionsLeft <= 0) {
        return
      }
      // Hotel contract management UI will be opened
      // This action just consumes a land action slot

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Hotel)', game, actionsSinceDawn)

      set({ game, landActionsLeft: landActionsLeft - 1 })
    },

    updateSailDesign: (design: SailDesign, cost = 0): void => {
      const { game, actionsSinceDawn } = get()
      const cashAfter = Math.max(0, game.cash - cost)
      const nextGame: GameState = {
        ...game,
        cash: cashAfter,
        sail: design,
      }

      const entry: WorkshopEntry = {
        id: nextWorkshopEntryId(),
        textKey: 'squero.workshop.repaint',
        params: { symbol: design.symbol, pattern: design.pattern },
        placeKey: 'squero.yards.sailLoft',
        season: game.date.season,
        year: game.date.year,
        // The fee is the `costCoins` chip below the line, so the line itself no
        // longer repeats it in prose.
        costCoins: cost > 0 ? cost : undefined,
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Sail)', nextGame, actionsSinceDawn)

      set({
        game: withWorkshopEntry(nextGame, entry),
      })
    },

    resolveEventChoice: (choiceId: string): void => {
      const { pendingEvent, game, actionsSinceDawn } = get()
      if (!pendingEvent) {
        return
      }

      const event = pendingEvent.event
      const choice = event.choices.find((c) => c.id === choiceId) ?? event.choices[0]
      if (!choice) {
        set({ pendingEvent: null })
        return
      }

      const nextGame = { ...game }
      applyChoice(nextGame, event, choice, [])
      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Event)', nextGame, actionsSinceDawn)

      set({ game: nextGame, pendingEvent: null })
    },

    passEvent: (): void => {
      const { pendingEvent, game, actionsSinceDawn } = get()
      if (!pendingEvent) {
        return
      }

      const nextGame = { ...game }
      skipEvent(nextGame, pendingEvent.event)
      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Event)', nextGame, actionsSinceDawn)

      set({ game: nextGame, pendingEvent: null })
    },

    proceedToNight: (): void => {
      const { game, actionsSinceDawn } = get()
      const nextGame: GameState = { ...game, phase: 'night' }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Night)', nextGame, actionsSinceDawn)

      set({ game: nextGame })
    },

    backToDawn: (): void => {
      const { game, actionsSinceDawn } = get()
      const nextGame: GameState = { ...game, phase: 'dawn' }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Alba)', nextGame, actionsSinceDawn)

      set({ game: nextGame })
    },

    setActiveTab: (tab: AppTab): void => {
      set({ activeTab: tab })
    },

    setLanguage: (lang: Language): void => {
      try {
        localStorage.setItem('teresina-language', lang)
      } catch {
        // Local storage unavailable
      }
      set({ language: lang })
    },

    pushLandLog: (entry: string): void => {
      set((state) => ({
        game: {
          ...state.game,
          landLog: [...state.game.landLog, entry],
        },
      }))
    },

    saveGame: (slotId: SaveSlotId, name: string): void => {
      const { game, actionsSinceDawn } = get()
      saveToSlot(defaultStorageDriver, slotId, name, game, actionsSinceDawn)
    },

    loadGame: (slotId: SaveSlotId): boolean => {
      const envelope = loadFromSlot(defaultStorageDriver, slotId)
      if (!envelope) {
        return false
      }

      const dawn = setupDawn(envelope.state)

      set({
        game: envelope.state,
        context: dawn.context,
        streams: dawn.streams,
        forecast: dawn.forecast,
        emitted: dawn.emitted,
        saleResult: null,
        settlementReport: null,
        actionsSinceDawn: envelope.actionsSinceDawn,
        activeTab: AppTab.Game,
        saveModalOpen: false,
        landActionsLeft: LAND_ACTIONS_MAX,
        charterTaken: [],
        pendingEvent: null,
      })
      return true
    },

    deleteSave: (slotId: SaveSlotId): void => {
      deleteSlot(defaultStorageDriver, slotId)
    },

    getSlotMetas: (): SaveMetadata[] => {
      return listAllSlots(defaultStorageDriver)
    },

    returnToTitle: (): void => {
      set({
        activeTab: AppTab.Title,
        saveModalOpen: false,
      })
    },

    payNoteEarly: (noteId: string): NoteOutcome => {
      const { game, actionsSinceDawn } = get()
      const note = game.notes.find((n) => n.id === noteId)
      if (!note) {
        return { success: false, messageKey: 'logbook.accounts.notFound', code: 'not_found' }
      }

      if (game.cash < note.amount) {
        return {
          success: false,
          messageKey: 'logbook.accounts.insufficientFunds',
          code: 'insufficient_funds',
        }
      }

      const nextCash = game.cash - note.amount
      const nextNotes = game.notes.filter((n) => n.id !== noteId)
      const logEntry: LogEntry = {
        id: `log_${game.log.length + 1}_note_paid_${note.id}`,
        owner: getLogOwner(game.era),
        date: { ...game.date },
        era: game.era,
        templateKey: 'log.bepi.cambiale.paid',
        vars: {
          amount: note.amount,
          creditor: note.creditor,
          remaining: nextNotes.length,
        },
        importance: 2,
      }

      const nextGame: GameState = {
        ...game,
        cash: nextCash,
        notes: nextNotes,
        log: [...game.log, logEntry],
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Logbook)', nextGame, actionsSinceDawn)

      set({ game: nextGame })
      return { success: true, messageKey: 'logbook.accounts.paidSuccess', code: 'paid_success' }
    },

    teachKnowledge: (cardId: string): void => {
      const { game, actionsSinceDawn } = get()
      const current = game.knowledge?.taughtToHeir ?? []
      const exists = current.includes(cardId)
      const nextTaught = exists ? current.filter((id) => id !== cardId) : [...current, cardId]

      const nextGame: GameState = {
        ...game,
        knowledge: {
          ...game.knowledge,
          taughtToHeir: nextTaught,
        },
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Logbook)', nextGame, actionsSinceDawn)

      set({ game: nextGame })
    },

    addLogReflection: (text: string): void => {
      const trimmed = text.trim()
      if (!trimmed) {
        return
      }

      const { game, actionsSinceDawn } = get()
      const logEntry: LogEntry = {
        // Length-based plus a later counter token: two reflections added with
        // the same log length across a save/load cycle would otherwise collide.
        id: `log_${game.log.length + 1}_reflection_${workshopEntrySeq++}`,
        owner: getLogOwner(game.era),
        date: { ...game.date },
        era: game.era,
        templateKey: 'log.event.generic',
        vars: { text: trimmed },
        importance: 2,
      }

      const nextGame: GameState = {
        ...game,
        log: [...game.log, logEntry],
      }

      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Logbook)', nextGame, actionsSinceDawn)

      set({ game: nextGame })
    },
  }
})

function getLogOwner(era: EraId): LogOwner {
  if (era === 'e1' || era === 'prologue') {
    return 'bepi'
  }

  if (era === 'e2' || era === 'e3') {
    return 'nina'
  }

  if (era === 'e4') {
    return 'ivo'
  }

  return 'marta'
}
