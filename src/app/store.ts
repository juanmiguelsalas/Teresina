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
import {
  deleteSlot,
  listAllSlots,
  loadFromSlot,
  saveToSlot,
  saveToSlotSync,
} from './save/manager.js'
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

export type NoteOutcome = ActionOutcome & {
  code: 'not_found' | 'insufficient_funds' | 'paid_success'
}

// Workshop ids must stay unique across reloads. Deriving the next number from
// the existing log (instead of a module counter that resets on reload) keeps
// React keys and log identity stable after loading a save.
const nextWorkshopEntryId = (log: readonly WorkshopEntry[]): string => {
  let max = 0
  for (const entry of log) {
    const match = /^work-(\d+)$/.exec(entry.id)
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `work-${max + 1}`
}

function withWorkshopEntry(game: GameState, entry: WorkshopEntry): GameState {
  return { ...game, workshopLog: [entry, ...game.workshopLog] }
}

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
  charterTaken: { id: PassengerId; verdict: PassengerVerdict }[]
  pendingEvent: { event: GameEvent } | null
  stopMotionProps: boolean
  cameraResetTick: number
  selectedSeaZone: ZoneId | null

  toggleStopMotionProps: () => void
  requestCameraReset: () => void
  setSelectedSeaZone: (zone: ZoneId | null) => void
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
  docksideRepair: () => void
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

function getInitialStopMotion(): boolean {
  try {
    const saved = localStorage.getItem('teresina-stop-motion')
    if (saved === 'false') {
      return false
    }
  } catch {
    // Local storage unavailable
  }
  return true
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
    stopMotionProps: getInitialStopMotion(),
    cameraResetTick: 0,
    selectedSeaZone: null,

    toggleStopMotionProps: (): void => {
      const next = !get().stopMotionProps
      try {
        localStorage.setItem('teresina-stop-motion', String(next))
      } catch {
        // Local storage unavailable
      }
      set({ stopMotionProps: next })
    },

    requestCameraReset: (): void => {
      set((s) => ({ cameraResetTick: s.cameraResetTick + 1 }))
    },

    setSelectedSeaZone: (zone: ZoneId | null): void => {
      set({ selectedSeaZone: zone })
    },

    initGame: (seed = DEFAULT_SEED, era = DEFAULT_ERA): void => {
      const game = createCampaignState({
        seed,
        eras: [era],
        bot: 'cautious',
        years: 3,
      })
      const dawn = setupDawn(game)

      // Fire-and-forget debounced autosave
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

      // Fire-and-forget debounced autosave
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

        const draft = { ...game }
        paySortieCosts(draft, config.provisions, config.fuel, config.crew)
        const result = seaStep({ state: draft, streams, context }, prepAction)
        const nextGame = { ...result.state, phase: 'sea' as const }
        const nextActions = [...actionsSinceDawn, prepAction]

        // Fire-and-forget debounced autosave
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

      // Fire-and-forget debounced autosave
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

      // Fire-and-forget debounced autosave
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

      const nextGame = { ...game, phase: 'market' as const }
      const sellAction: Action = { type: 'END_PHASE' }
      const nextActions = [...actionsSinceDawn, sellAction]

      // Fire-and-forget debounced autosave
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

      if (currentDay < seasonLength) {
        const nextGame: GameState = {
          ...game,
          date: { ...game.date, day: currentDay + 1 },
          phase: 'dawn',
          sortie: undefined,
          landLog: [],
        }
        const dawn = setupDawn(nextGame)

        // Fire-and-forget debounced autosave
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

      const settlement = settleSeason(game, { season: currentSeason, year: currentYear })
      const nextGame: GameState = {
        ...game,
        phase: 'settlement',
        sortie: undefined,
        landLog: [],
      }

      // Fire-and-forget debounced autosave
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
          // Fire-and-forget debounced autosave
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

      // Fire-and-forget debounced autosave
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
        id: nextWorkshopEntryId(game.workshopLog),
        textKey: 'squero.workshop.ordinaryRepair',
        params: { part: part.toUpperCase() },
        placeKey: 'squero.yards.bellaria',
        season: game.date.season,
        year: game.date.year,
        costCoins,
      }

      // Fire-and-forget debounced autosave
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
            id: nextWorkshopEntryId(game.workshopLog),
            textKey: 'squero.workshop.replaceOnCredit',
            params: { component: input.component.toUpperCase() },
            placeKey: 'squero.yards.bellaria',
            season: game.date.season,
            year: game.date.year,
            creditCoins: res.credit,
            hiLoss: 6,
          }

          const nextLand = game.phase === 'land' ? landActionsLeft - 1 : landActionsLeft

          // Fire-and-forget debounced autosave
          // Fire-and-forget debounced autosave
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
          id: nextWorkshopEntryId(game.workshopLog),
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
          id: nextWorkshopEntryId(game.workshopLog),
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

        // Fire-and-forget debounced autosave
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
        id: nextWorkshopEntryId(game.workshopLog),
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

      // Fire-and-forget debounced autosave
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
        id: nextWorkshopEntryId(game.workshopLog),
        textKey: 'squero.workshop.installEngine',
        params: { days: res.days, hiLoss: res.hiLoss },
        placeKey: 'squero.yards.navalWorkshop',
        season: game.date.season,
        year: game.date.year,
        costCoins: res.coins,
        hiLoss: res.hiLoss,
      }

      const nextLand = game.phase === 'land' ? landActionsLeft - 1 : landActionsLeft

      // Fire-and-forget debounced autosave
      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Squero)', game, actionsSinceDawn)

      set({
        game: withWorkshopEntry(game, entry),
        landActionsLeft: nextLand,
      })

      return { success: true, messageKey: 'squero.outcomes.engineFitted' }
    },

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
      const satisfaction = rideSatisfaction(card, verdict, knowledgeAfterRide(knowledge, rides))
      const carried = passengerCarried(game.flags)
      const nextGame: GameState = { ...game, flags: { ...game.flags } }

      applyEffects(nextGame, rideEffects({ card, verdict, era: game.era, rides, knowledge }))

      nextGame.flags[TOURIST_RIDES_FLAG] = rides + 1
      nextGame.flags[PASSENGER_SATISFACTION_FLAG] = passengerSatisfaction(game.flags) + satisfaction
      nextGame.flags[PASSENGER_CARRIED_FLAG] = { ...carried, [id]: (carried[id] ?? 0) + 1 }

      // Fire-and-forget debounced autosave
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

      // Fire-and-forget debounced autosave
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

      // Fire-and-forget debounced autosave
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

      // Fire-and-forget debounced autosave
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

      // Fire-and-forget debounced autosave
      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Harbor)', nextGame, actionsSinceDawn)

      set({ game: nextGame, landActionsLeft: landActionsLeft - 1 })
    },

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

      // Fire-and-forget debounced autosave
      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Repaint)', nextGame, actionsSinceDawn)

      set({ game: nextGame, landActionsLeft: landActionsLeft - 1 })
    },

    visitNPCSail: (): void => {
      const { game, actionsSinceDawn, landActionsLeft } = get()
      if (landActionsLeft <= 0) {
        return
      }
      const nextGame: GameState = {
        ...game,
      }

      // Fire-and-forget debounced autosave
      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (NPC Sail)', nextGame, actionsSinceDawn)

      set({ game: nextGame, landActionsLeft: landActionsLeft - 1 })
    },

    manageHotelContracts: (): void => {
      const { game, actionsSinceDawn, landActionsLeft } = get()
      if (landActionsLeft <= 0) {
        return
      }

      // Fire-and-forget debounced autosave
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
        id: nextWorkshopEntryId(game.workshopLog),
        textKey: 'squero.workshop.repaint',
        params: { symbol: design.symbol, pattern: design.pattern },
        placeKey: 'squero.yards.sailLoft',
        season: game.date.season,
        year: game.date.year,
        costCoins: cost > 0 ? cost : undefined,
      }

      // Fire-and-forget debounced autosave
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
      // Fire-and-forget debounced autosave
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
      // Fire-and-forget debounced autosave
      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Event)', nextGame, actionsSinceDawn)

      set({ game: nextGame, pendingEvent: null })
    },

    proceedToNight: (): void => {
      const { game, actionsSinceDawn } = get()
      const nextGame: GameState = { ...game, phase: 'night' }

      // Fire-and-forget debounced autosave
      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Night)', nextGame, actionsSinceDawn)

      set({ game: nextGame })
    },

    backToDawn: (): void => {
      const { game, actionsSinceDawn } = get()
      const nextGame: GameState = { ...game, phase: 'dawn' }

      // Fire-and-forget debounced autosave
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
      // Explicit user save: synchronous, no debounce
      saveToSlotSync(defaultStorageDriver, slotId, name, game, actionsSinceDawn)
    },

    loadGame: (slotId: SaveSlotId): boolean => {
      const result = loadFromSlot(defaultStorageDriver, slotId)
      if (!result.envelope) {
        // result.error will be 'corrupt' or 'validation_failed' if there was an issue
        return false
      }

      const dawn = setupDawn(result.envelope.state)

      set({
        game: result.envelope.state,
        context: dawn.context,
        streams: dawn.streams,
        forecast: dawn.forecast,
        emitted: dawn.emitted,
        saleResult: null,
        settlementReport: null,
        actionsSinceDawn: result.envelope.actionsSinceDawn,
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

      // Fire-and-forget debounced autosave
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

      // Fire-and-forget debounced autosave
      saveToSlot(defaultStorageDriver, 'auto', 'Autosave (Logbook)', nextGame, actionsSinceDawn)

      set({ game: nextGame })
    },

    addLogReflection: (text: string): void => {
      const trimmed = text.trim()
      if (!trimmed) {
        return
      }

      const { game, actionsSinceDawn } = get()
      const reflectionCount = game.log.filter((e) => e.id.includes('_reflection_')).length
      const logEntry: LogEntry = {
        id: `log_${game.log.length + 1}_reflection_${reflectionCount + 1}`,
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

      // Fire-and-forget debounced autosave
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
