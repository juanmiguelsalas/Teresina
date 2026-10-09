/**
 * The M1 sortie lab: a replay of one day, driven from the same code the game
 * plays.
 *
 * §15 calls M1 "Layer 1 — Sea table: weather, travel, hauls, catch, storms
 * (core + sim + **debug UI**)". The core and the sim existed; the third thing
 * did not, and until now the only way to see a sortie was to read a CSV. That
 * is the wrong instrument for a table: a CSV tells you a sortie was 9 blocks,
 * and not which of the nine was the one that put the boat at sea overnight.
 *
 * This module is the whole lab with no view attached. It is deliberately
 * DOM-free and React-free, for the reason `src/core` is (§13.1) and for the
 * reason the tests are `.ts` and run in node: the interesting part of a debug
 * tool is that it is reproducible, and a reproduction you can unit-test is
 * worth more than one you can only look at. The Dawn and Sea screens render
 * this and add nothing to the numbers.
 *
 * **It does not implement any rule.** Every block, every card and every coin
 * comes from `src/core`; the lab's own job is to hold the action list the core
 * emitted and to say which §-paragraph produced it. A debug tool that
 * re-implements the thing it is debugging is a second implementation, and the
 * bug you are chasing is in one of the two.
 */
import { BLOCKS_PER_DAY, BLOCK_HOURS, BLOCK_START_HOUR, eraStartYear } from '../core/balance.js'
import { createCampaignState, tallyPescheriaSales } from '../core/campaign/campaign.js'
import { settleSeason, type SettlementReport } from '../core/economy.js'
import { sellAll, type SaleResult } from '../core/market.js'
import { defaultPolicy, type Policy } from '../core/sea/policy.js'
import { beginDay, seaStep, type SeaContext, type SeaStreams } from '../core/sea/sortie.js'
import { cardOf, WEATHER_CARDS, type Forecast } from '../core/sea/weather.js'
import { dayIndex, dayStreams } from '../core/rng.js'
import { ZONES } from '../core/sea/catch.js'
import { STAMINA } from '../core/balance.js'
import type {
  Action,
  CharacterId,
  EmittedEvent,
  EraId,
  Faction,
  GameState,
  Season,
  Wind,
  WindDirection,
  ZoneId,
} from '../core/types.js'

export const LAB_ZONES: ZoneId[] = ['sotto_costa', 'mezzo', 'largo']
export const LAB_SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']

export interface LabConfig {
  seed: string
  era: EraId
  season: Season
  zone: ZoneId
  /** Family and hired hands. §5.3.5's pool is 4 + 2 a crew. */
  crew: CharacterId[]
  paired: boolean
  engine: boolean
  /** The engine's tank, in blocks. Fuel is §5.16's 1 coin a block. */
  fuel: number
}

/**
 * One thing that happened, with the rule that did it.
 *
 * The paragraph is the point. A debug tool that shows "TRAVEL 3 blocks" has
 * saved you one grep; one that shows "TRAVEL 3 blocks · §5.3.3" tells you which
 * table to go and change, which is the only reason anyone opens a debug tool.
 */
export interface LabStep {
  index: number
  /** The action the lab took, or `null` for the dawn. */
  action: Action | null
  /** `engineRunning`, `seaStep`, and `defaultPolicy`, so a misbehaviour has a home. */
  source: 'dawn' | 'engineRunning' | 'seaStep' | 'defaultPolicy'
  block: number
  /** §3.2's clock: "04:00" for B0, "06:00" for B1. "—" before the day starts. */
  clock: string
  events: EmittedEvent[]
  /**
   * Every weather card this block turned over.
   *
   * A list and not a single card, because a block can turn over several: a
   * crossing under a calm reveals one card per block it waits, and a haul
   * reveals one before it draws. The deck strip counts these, and a `card:
   * string` here silently under-reported every multi-card block in the day.
   */
  cards: string[]
  tension: number
  /** The prevailing wind §5.2.1 defines: direction and strength, 0-3. */
  wind: Wind
  phase: string
}

export interface LabState {
  config: LabConfig
  game: GameState
  context: SeaContext
  streams: SeaStreams
  forecast: Forecast
  steps: LabStep[]
  /** Card ids in the order the deck will give them, with the drawn ones ticked. */
  deck: DeckSlot[]
  /**
   * The day dealt past the end of the deck and §5.2.3 reshuffled it.
   *
   * True means `deck` is no longer the order the rules are dealing in, and the
   * panel says so rather than letting the ticks imply otherwise.
   */
  deckWrapped: boolean
  /** How many steps `defaultPolicy` has proposed and the lab has run. */
  cursor: number
  done: boolean
  /** The reason the lab stopped, for the view to print. */
  stop: string | null
  /**
   * §5.12.3's settlement, once `settleLab` has run it on a copy of the game,
   * with §5.14's six opinions read off the report. `null` until then.
   */
  settlement: LabSettlement | null
}

/** One faction's row of the settlement summary. */
export interface FactionView {
  faction: Faction
  /** The opinion the season opened with, before step 7 touched it. */
  before: number
  /** The opinion step 7 left, drift included. */
  after: number
  /** What the season itself earned, drift not included. */
  standing: number
  /** The standing's own words, straight from the report. */
  reason: string
  /** The § paragraphs the faction's writers live in, `EVENT_RULES` style. */
  rule: string
}

export interface LabSettlement {
  /** The full report, for anything the rows do not carry. */
  report: SettlementReport
  rows: FactionView[]
  /**
   * The sale that opened the settlement, exactly as `sellAll` returned it —
   * the same call the campaign makes after a landing. `null` when the store
   * had nothing unsold, which is what a land day's dawn settles from.
   */
  sale: SaleResult | null
}

/** The six report fields that carry a faction's season verdict. */
type StandingKey = Extract<
  keyof SettlementReport,
  'fleet' | 'squero' | 'pescheria' | 'village' | 'capitaneria' | 'hoteliers'
>

/**
 * The § paragraphs behind each faction's writers, for the summary's column.
 * A lookup and not a rule, for the same reason `EVENT_RULES` is.
 */
export const FACTION_RULES: Array<{
  faction: Faction
  standing: StandingKey
  rule: string
}> = [
  { faction: 'fleet', standing: 'fleet', rule: '§5.2.4.3, §5.5.3, §5.9.3' },
  { faction: 'squero', standing: 'squero', rule: '§5.8, §5.12.4' },
  { faction: 'pescheria', standing: 'pescheria', rule: '§5.6, §5.12.4' },
  { faction: 'village', standing: 'village', rule: '§5.6.5, §5.7.3' },
  { faction: 'capitaneria', standing: 'capitaneria', rule: '§5.14, §5.12.4' },
  { faction: 'hoteliers', standing: 'hoteliers', rule: '§5.18' },
]

/**
 * A deep copy of the game, so the settlement can run on a private board.
 *
 * The game state is a save-shaped object of plain data — dates, numbers,
 * arrays — and nothing in it is live: the streams live outside it. A JSON
 * round trip is enough, and dropping `undefined`-valued flag keys is what
 * the flag bag already treats a missing key as.
 */
function cloneGame(game: GameState): GameState {
  return JSON.parse(JSON.stringify(game)) as GameState
}

/**
 * Run §5.12.3's nine steps on a copy of the lab's game and read §5.14's six
 * opinions off the report the core returns.
 *
 * The season settled is the one the lab is configured for, which is the
 * settlement the campaign would run after sailing its days — the lab simply
 * has not sailed them. Everything the numbers come from is the core's: the
 * lab implements no step of it, for the same reason it implements no rule of
 * the sortie.
 *
 * The copy is the point. The settlement *mutates* the game it runs on (the
 * sale pays in, notes strike, wear lands), and the lab's whole contract is
 * that every step returns a new state rather than a chewed-on old one — a
 * promise React's development double-invocation of state updaters holds the
 * code to. Settling on a copy makes `settleLab` idempotent by construction:
 * two invocations see the same pristine game and return the same numbers.
 */
export function settleLab(lab: LabState): LabState {
  if (lab.settlement) return lab
  const game = cloneGame(lab.game)
  const before = { ...game.reputation }
  // The campaign sells the day's catch on the day it lands, and the sale is
  // where the counter's tallies come from — settling without it would show a
  // pescheria row that never moves, which is the campaign's behaviour with
  // the sale cut out. So the store sells first, on the core's own terms: the
  // market-open flag is the one the core's ARRIVED event reported, and the
  // numbers land in the standing, not in a lab-side rule. The result is kept
  // whole for the sale panel: the view may not re-derive a coin the core
  // already counted.
  let sale: SaleResult | null = null
  if (game.catchStore.some((c) => !c.sold)) {
    const arrived = lab.steps
      .flatMap((s) => s.events)
      .find((e): e is Extract<EmittedEvent, { type: 'ARRIVED' }> => e.type === 'ARRIVED')
    sale = sellAll(game, {
      era: lab.config.era,
      season: lab.config.season,
      supply: lab.context.fleet.supply,
      iceBox: game.boat.hasIceBox,
      beforeMarket: arrived?.beforeMarket ?? false,
      villageRep: game.reputation.village,
      pescheriaRep: game.reputation.pescheria,
      rng: lab.streams.market,
    })
    // The campaign writes this after its sales; the summary is only honest
    // if the lab's sale is read by the same rule.
    tallyPescheriaSales(game, sale)
  }
  const report = settleSeason(game, {
    season: lab.config.season,
    year: game.date.year,
  })
  const rows = FACTION_RULES.map((f) => {
    const standing = report[f.standing]
    return {
      faction: f.faction,
      before: before[f.faction],
      after: game.reputation[f.faction],
      standing: standing.delta,
      reason: standing.reason,
      rule: f.rule,
    }
  })
  return { ...lab, game, settlement: { report, rows, sale } }
}

/** One faction's cell of the comparison matrix. */
export interface MatrixCell {
  faction: Faction
  /** What the season itself earned, drift not included — the writer's mark. */
  standing: number
  /** The standing's own words, for the cell's tooltip. */
  reason: string
}

/** One configuration's row of the comparison matrix. */
export interface MatrixRow {
  seed: string
  era: EraId
  zone: ZoneId
  season: Season
  /** Coins the settlement's sale landed, 0 when nothing was sold. */
  coins: number
  cells: MatrixCell[]
}

/**
 * The seed variants one matrix covers: the pasted seed and two of its kin,
 * so a single draw cannot pass for a pattern.
 */
export function matrixSeeds(base: string): string[] {
  return [base, `${base}·2`, `${base}·3`]
}

/**
 * Settle a grid of configurations and return what each faction's writers
 * did in each.
 *
 * Every cell is a real season: the lab sails the day (the sale is where the
 * counter's writers bite), settles §5.12.3 on a copy, and reads the standing
 * off the report the core returned — the same machinery the summary uses,
 * one row per configuration instead of one. Era and zone are part of the
 * grid because they are the two levers that decide *which* water and *which
 * decade* the writers are fed in: the far ground reaches beds a day at
 * `sotto_costa` never draws, and the lateness of an era is what the latent
 * books are waiting for. A cell that reads 0 is a writer that had nothing
 * to say in that configuration; the tooltip says so in the core's own
 * words, which is how a quiet cell tells itself apart from a broken one.
 */
export function settleMatrix(
  config: LabConfig,
  seeds: string[],
  seasons: Season[],
  eras: EraId[],
  zones: ZoneId[],
): MatrixRow[] {
  const rows: MatrixRow[] = []
  for (const era of eras) {
    for (const zone of zones) {
      for (const seed of seeds) {
        for (const season of seasons) {
          const settled = settleLab(playLab(createLab({ ...config, seed, season, era, zone })))
          const settlement = settled.settlement!
          rows.push({
            seed,
            era,
            zone,
            season,
            coins: settlement.sale?.coins ?? 0,
            cells: settlement.rows.map((r) => ({
              faction: r.faction,
              standing: r.standing,
              reason: r.reason,
            })),
          })
        }
      }
    }
  }
  return rows
}

/**
 * §3.2: "Blocks run roughly 04:00–20:00, 2 h each."
 *
 * The core counts blocks *spent*, so it starts at 1: the eight blocks of §5.1's
 * "B0–B7" are `block` 1 through 8, and block 9 is the first one outside the
 * day. Block 0 is the dawn — the sortie has not begun — and it shares B0's hour
 * because §5.1 puts the start of the sortie at 04:00.
 *
 * That off-by-one is the whole reason this function exists rather than an
 * inline `04:00 + block * 2`: a clock that showed the 8th block at 20:00 would
 * put the end of the working day two hours early and make every night at sea
 * look like an hour earlier than §5.1 says it is.
 */
export function blockClock(block: number): string {
  if (block < 0) return '—'
  const elapsed = block === 0 ? 0 : block - 1
  const hour = BLOCK_START_HOUR + elapsed * BLOCK_HOURS
  return `${String(hour % 24).padStart(2, '0')}:00`
}

/**
 * Whether the boat is still inside the day.
 *
 * `block` is blocks *spent*, as the core counts them, so the eight blocks of
 * §5.1 are 1 through 8 and the first block outside the day is 9 — which is why
 * this is `>` and not `>=`. The core's own night rule (`sortie.ts:337`) uses
 * the same test, and the lab's whole value is that it cannot disagree with it.
 */
export const isNight = (block: number): boolean => block > BLOCKS_PER_DAY

/**
 * §5.3.5: "The pool is 4 + 2 a crew." A solo boat has 6 and a pair 10, and
 * that is the stamina a day runs out of rather than a number about the sea.
 */
export function staminaPool(crewCount: number): number {
  return STAMINA.poolBase + STAMINA.poolPerCrew * crewCount
}

export interface DeckSlot {
  id: string
  /** This copy of the card has been turned over at some point in the day. */
  drawn: boolean
  /** This copy is one of the two §5.2.3 put face up at dawn. */
  faceUp: boolean
}

/**
 * Mark which copies of a card the day has actually turned over.
 *
 * §5.2.3 step 1 deals fourteen cards *with replacement*, so `bora_2` can be in
 * one day's deck three times and the rules turn them over one at a time.
 * Marking by id lights all three, and a strip of fourteen that has given up
 * nine cards on the first block is worse than one that shows nothing. So the
 * deck is marked by occurrence: the first `n` copies of an id are drawn, where
 * `n` is how many times the rules have shown that id.
 *
 * And when `n` outruns the copies the deck holds, the strip says so. §5.2.3
 * step 1's deck is not a hand: `drawNextCard` reshuffles what it has dealt
 * and keeps going, so a long day turns over the same card a third time and a
 * strip that quietly showed fourteen slots would be describing a deck that no
 * longer exists in that order. The lab reports the wrap rather than guessing
 * where the reshuffle put each card.
 *
 * The lab keeps card ids and not deck positions because that is what the core
 * emits; this is the one place where that is not quite enough, and the fix
 * costs a multiset rather than a second copy of the sea rules.
 */
function markDeck(
  ids: string[],
  shown: string[],
  forecastAt: number[],
  forecastTop: number,
): { slots: DeckSlot[]; wrapped: boolean } {
  const wanted = new Map<string, number>()
  for (const id of shown) wanted.set(id, (wanted.get(id) ?? 0) + 1)
  const left = new Map(wanted)
  const held = new Map<string, number>()
  for (const id of ids) held.set(id, (held.get(id) ?? 0) + 1)

  const slots = ids.map((id, i) => {
    const n = left.get(id) ?? 0
    const drawn = n > 0
    if (drawn) left.set(id, n - 1)
    // `forecastAt`, not `shown`: the forecast was fixed at dawn, and a card the
    // day draws in the afternoon did not turn up face up in the sky. And it is
    // positions, not ids, because the top three can hold the same card twice.
    return { id, drawn, faceUp: i < forecastTop && forecastAt.includes(i) }
  })

  let wrapped = false
  for (const [id, n] of wanted) {
    if (n > (held.get(id) ?? 0)) wrapped = true
  }
  return { slots, wrapped }
}

/** Set up the lab: dawn for one day, with the deck, the forecast and the fleet. */
export function createLab(config: LabConfig): LabState {
  // The lab is a cold start, not a handover. §15 wants the sea table, and the
  // sea table does not care how the boat got here — it only cares what year and
  // season it is, because that is what `dayIndex` draws the weather from. So the
  // lab builds an Era I state (`createCampaignState` seeds the §6.1 note schedule
  // and the opening debt only for `era === 'e1'`) and then mutates the era and
  // date onto the one the config asked for. This means a lab for Era II or later
  // does NOT carry the six §6.1 cambiali: it is a boat on the requested calendar
  // with no opening debt, which is what a debug surface of one day wants. Do not
  // read this as a faithful Era II opening position — that is a handover, and the
  // campaign loop is where handovers happen.
  const game = createCampaignState({ seed: config.seed, bot: 'cautious', years: 3 })
  game.era = config.era
  game.date = { year: eraStartYear(config.era), season: config.season, day: 1 }
  game.boat.hasEngine = config.engine
  game.family.crew = [...config.crew]
  game.knowledge.owner = [...game.knowledge.owner]

  const index = dayIndex(game.date.year, config.season, game.date.day)
  const streams = dayStreams(config.seed, index) as SeaStreams
  const { context, forecast } = beginDay(game, streams)

  const dawn = dawnStep(game, context)
  // The forecast's two face-up cards are *shown* to the player, not dealt:
  // they sit at the top of the deck and are paid for when a block reaches
  // them. The strip marks them `faceUp` — the forecast row's job — and does
  // not count them against the deck, which has not given them out yet.
  const marked = markDeck(context.dayDeck, [], forecast.revealedAt, forecast.top3.length)

  return {
    config,
    game,
    context,
    streams,
    forecast,
    steps: [dawn],
    deck: marked.slots,
    deckWrapped: marked.wrapped,
    cursor: 0,
    done: false,
    stop: null,
    settlement: null,
  }
}

/** The dawn is a step like any other, so the log has no unlabelled head. */
function dawnStep(game: GameState, context: SeaContext): LabStep {
  return {
    index: 0,
    action: null,
    source: 'dawn',
    block: 0,
    clock: blockClock(0),
    events: [],
    tension: 0,
    wind: context.initialWind,
    phase: 'dawn',
    // The dawn's only output is the forecast, and it is the reason a land day
    // pays the same weather cost as a sea day (§5.2.3).
    //
    // It is empty on purpose. The forecast is a *look* at the top of the deck
    // — it sets the day's initial wind and nothing else — and the cards in it
    // are paid for when the sortie reaches their position and a block turns
    // them over. Counting them here made the deck give a `clearing` twice out
    // of a deck holding one, which is either a rules bug or a strip bug
    // depending on which of the two you believe, and the second one was true.
    cards: [],
  }
}

/**
 * Run one action and record it.
 *
 * The order is the harness's order and not a choice: the sortie must be
 * *preparing* before a policy can be asked what to do, and `defaultPolicy`
 * returns `null` on a phase that has no next action. So the lab asks, and if
 * the policy has nothing it means the sortie is over, not that the lab is stuck.
 */
export function stepLab(lab: LabState, policy: Policy = defaultPolicy): LabState {
  if (lab.done) return lab

  const sortie = lab.game.sortie

  // The first step is the launch. `defaultPolicy` is not asked to make it,
  // because launching is a decision and the lab takes the configuration's.
  if (!sortie) return launch(lab)

  const action = policy(lab.game, lab.context)
  if (!action) return stop(lab, `defaultPolicy returned null in phase "${sortie.phase}"`)

  const before = sortie.block
  const { emitted } = seaStep(
    { state: lab.game, streams: lab.streams, context: lab.context },
    action,
  )
  return record(lab, action, 'seaStep', emitted, before)
}

/** Run the whole sortie, up to the same cap the campaign uses. */
export function playLab(lab: LabState, policy: Policy = defaultPolicy): LabState {
  let next = lab
  for (let i = 0; i < 64 && !next.done; i++) next = stepLab(next, policy)
  return next
}

function launch(lab: LabState): LabState {
  const { config } = lab
  const action: Action = {
    type: 'PREP_SORTIE',
    zone: config.zone,
    crew: [...config.crew],
    paired: config.paired,
    provisions: 'standard',
    fuel: config.fuel,
  }
  const before = 0
  const { emitted } = seaStep(
    { state: lab.game, streams: lab.streams, context: lab.context },
    action,
  )
  return record(lab, action, 'engineRunning', emitted, before)
}

function stop(lab: LabState, why: string): LabState {
  return { ...lab, done: true, stop: why }
}

function record(
  lab: LabState,
  action: Action,
  source: LabStep['source'],
  emitted: EmittedEvent[],
  blockBefore: number,
): LabState {
  const sortie = lab.game.sortie
  const revealed = emitted
    .filter((e) => e.type === 'CARD_REVEALED')
    .map((e) => (e as Extract<EmittedEvent, { type: 'CARD_REVEALED' }>).cardId)
  const block = sortie?.block ?? blockBefore
  const phase = sortie?.phase ?? 'ended'

  const step: LabStep = {
    index: lab.steps.length,
    action,
    source,
    block,
    clock: blockClock(block),
    events: emitted,
    cards: revealed,
    tension: sortie?.tension ?? 0,
    wind: sortie?.prevailingWind ?? lab.context.initialWind,
    phase,
  }

  // Every card the day has actually turned over. The dawn contributes none:
  // it looked at the top of the deck and dealt nothing (see `dawnStep`).
  const shown = [...lab.steps.flatMap((s) => s.cards), ...revealed]
  const marked = markDeck(
    lab.deck.map((c) => c.id),
    shown,
    lab.forecast.revealedAt,
    lab.forecast.top3.length,
  )

  return {
    ...lab,
    steps: [...lab.steps, step],
    deck: marked.slots,
    deckWrapped: marked.wrapped || lab.deckWrapped,
    cursor: lab.cursor + 1,
    done: phase === 'arrived' || phase === 'sunk' || phase === 'stranded',
    stop:
      phase === 'arrived'
        ? 'arrived'
        : phase === 'sunk'
          ? 'sunk'
          : phase === 'stranded'
            ? 'stranded'
            : null,
  }
}

// ---------------------------------------------------------------------------
// What the view needs to know, derived from the same state the rules used
// ---------------------------------------------------------------------------

export interface CardView {
  id: string
  wind: WindDirection | null
  strength: number
  tension: number
  /** §5.2.1's `text` column, which is what a player reads on the card. */
  text: string
  /** The booleans §5.2.1 gives a card, so the view can mark them. */
  keepsWind: boolean
  clears: boolean
  calmBlocksSailing: boolean
  strength3Travel: boolean
  pushedOffshore: boolean
  nextHaulDrawPenalty: boolean
  hidesNextForecast: boolean
  squall: boolean
  returnTension: number
}

export function cardView(id: string): CardView {
  const card = cardOf(id)
  return {
    id,
    wind: card.wind,
    strength: card.strength ?? 0,
    tension: card.tension,
    text: card.text,
    keepsWind: card.keepsWind === true,
    clears: card.clears === true,
    calmBlocksSailing: card.calmBlocksSailing === true,
    strength3Travel: card.strength3Travel === true,
    pushedOffshore: card.pushedOffshore === true,
    nextHaulDrawPenalty: (card.nextHaulDrawPenalty ?? 0) > 0,
    hidesNextForecast: card.hidesNextForecast === true,
    squall: card.squall === true,
    returnTension: card.returnTension ?? 0,
  }
}

/** §5.3.2's distance column. The lab shows it because it is the sortie's cost. */
export function zoneDistance(zone: ZoneId): number {
  return ZONES[zone]?.distance ?? 0
}

/** §5.3.2's base draw per haul, which is what a zone gives you for a block. */
export function zoneDraw(zone: ZoneId): number {
  return ZONES[zone]?.drawPerHaul ?? 0
}

/**
 * The §-paragraph behind each event, for the log column.
 *
 * This is a lookup table and not a rule: the rules ran already. Its job is to
 * answer "which table do I go and change", and a wrong entry sends a reader to
 * the wrong paragraph, which is worse than a blank.
 */
export const EVENT_RULES: Partial<Record<EmittedEvent['type'], string>> = {
  FORECAST_READY: '§5.2.3',
  TRAVEL: '§5.3.3',
  HAUL_DRAWN: '§5.3.4',
  HAUL_ABORTED: '§5.3.4',
  CARD_REVEALED: '§5.2.1',
  CARD_KEPT: '§5.4.3',
  CARD_RELEASED: '§5.4.3',
  CARD_DISCARDED: '§5.3.4',
  STORM: '§5.2.4',
  ESCORT_SAILING: '§5.2.4.3',
  TENSION_CHANGED: '§5.2.4',
  COMPONENT_DAMAGED: '§5.7.2',
  GEAR_WORN: '§5.7.2',
  SCAR_CREATED: '§5.7.5',
  LEAK: '§5.3.5',
  HOLD_FULL: '§5.3.4',
  NIGHT_AT_SEA: '§5.1',
  ARRIVED: '§5.12.5',
  FUEL_SPENT: '§5.16',
  BOAT_SUNK: '§5.7.6',
  FORCED_RETURN: '§5.3.5',
  BANK_SHIFT: '§5.5.2',
  EVENT_FIRED: '§9.4',
  MEMORY_UNLOCKED: '§7.7',
  HANDOVER_COMPLETE: '§5.13.4',
  PHASE_CHANGED: '§13.3',
}

/** Every card in the deck, for the strip. A missing id is a content bug. */
export function deckViews(deck: { id: string }[]): CardView[] {
  return deck.map((c) => cardView(c.id))
}

export const ALL_CARD_IDS = Object.keys(WEATHER_CARDS)
