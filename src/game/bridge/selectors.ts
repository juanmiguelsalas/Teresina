/**
 * Selectors: game state in, view model out.
 *
 * These are pure functions. They read the store's state and build the flat
 * objects the scenes draw from. They never write, and they never reach into
 * the rules core for anything the state does not already carry.
 */

import speciesData from '../../../content/rules/species.json' with { type: 'json' }
import zonesData from '../../../content/rules/zones.json' with { type: 'json' }
import { BLOCKS_PER_DAY } from '../../core/balance.js'
import type {
  CatchCard,
  EraId,
  GameState,
  HauledCard,
  SpeciesId,
  ZoneId,
} from '../../core/types.js'
import type { GameStoreState } from '../../app/store.js'
import type {
  CatchCardView,
  DateStamp,
  DawnView,
  EpilogueView,
  HarborView,
  LandView,
  MarketView,
  NightView,
  PrepView,
  SeaView,
  SettlementView,
  SqueroView,
  TitleView,
  ZoneOption,
} from './views.js'

interface ZoneRule {
  name: string
  text: string
  distance: number
  tier: string
}

interface SpeciesRule {
  nameEn: string
  nameIt: string
}

const ZONES = zonesData.zones as Record<ZoneId, ZoneRule>
const SPECIES = speciesData.species as Record<SpeciesId, SpeciesRule>

/** The three grounds a boat can fish, in the order the map shows them. */
export const FISHING_ZONES: ZoneId[] = ['sotto_costa', 'mezzo', 'largo']

/** Colours used to tell species apart in the hold and on the crates. */
const SPECIES_COLORS: Record<SpeciesId, number> = {
  mixed_fish: 0x9aa39a,
  anchovy: 0x8fa6b8,
  sardine: 0xa9b7c4,
  cuttlefish: 0xb08a7a,
  mantis_shrimp: 0xc2703f,
  red_mullet: 0xb8452f,
  hake: 0x8d9c86,
  musky_octopus: 0x7b6b8f,
  squid: 0xb6a7bd,
  prawn: 0xd0744f,
  sole: 0xc0a878,
  turbot: 0xb5986a,
  striped_venus: 0xc9b0a2,
  smooth_clam: 0xa89b8d,
}

export function speciesName(id: SpeciesId): string {
  return SPECIES[id]?.nameEn ?? id
}

export function speciesNameIt(id: SpeciesId): string {
  return SPECIES[id]?.nameIt ?? id
}

export function speciesColor(id: SpeciesId): number {
  return SPECIES_COLORS[id] ?? 0x9aa39a
}

export function zoneName(id: ZoneId): string {
  return ZONES[id]?.name ?? id
}

/** How far the zone lies from the port, in distance units. */
export function zoneDistance(id: ZoneId): number {
  return ZONES[id]?.distance ?? 1
}

export function dateStamp(game: GameState): DateStamp {
  return {
    year: game.date.year,
    season: game.date.season,
    day: game.date.day,
    era: game.era,
  }
}

/** The boat's worst component, 0–100. */
export function boatHealth(game: GameState): number {
  const condition = game.boat.condition
  const values = [
    condition.hull ?? 100,
    condition.rigging ?? 100,
    condition.sails ?? 100,
    condition.paint ?? 100,
    condition.gear ?? 100,
    condition.engine ?? 100,
  ]
  return Math.min(...values)
}

function catchCardView(hauled: HauledCard): CatchCardView {
  const card: CatchCard = hauled.card
  if (card.kind === 'fish') {
    return {
      cardId: hauled.cardId,
      species: speciesName(card.id),
      speciesIt: speciesNameIt(card.id),
      size: card.size,
      value: 0,
      color: speciesColor(card.id),
    }
  }
  return {
    cardId: hauled.cardId,
    species: card.id,
    speciesIt: card.id,
    size: 'S',
    value: 0,
    color: 0x9c8f7a,
  }
}

export function titleView(state: GameStoreState): TitleView {
  const latest = state.getSlotMetas()[0]
  return {
    stamp: dateStamp(state.game),
    hasSave: Boolean(latest),
    saveLabel: latest ? latest.name : null,
  }
}

export function dawnView(state: GameStoreState): DawnView {
  const forecast = state.forecast
  return {
    stamp: dateStamp(state.game),
    wind: state.context?.initialWind ?? { direction: 'calm', strength: 0 },
    forecastTop: forecast?.top3 ?? [],
    forecastRevealed: forecast?.revealed ?? [],
    cash: state.game.cash,
    morale: state.game.family.morale,
    fleetRatio: 0,
    boatHealth: boatHealth(state.game),
    hasEngine: state.game.boat.hasEngine,
  }
}

export function prepView(state: GameStoreState): PrepView {
  const zones: ZoneOption[] = FISHING_ZONES.map((id) => ({
    id,
    name: ZONES[id]?.name ?? id,
    text: ZONES[id]?.text ?? '',
    distance: ZONES[id]?.distance ?? 1,
    tier: ZONES[id]?.tier ?? 'coastal',
  }))

  return {
    stamp: dateStamp(state.game),
    cash: state.game.cash,
    zones,
    selectedZone: null,
    crewCount: state.game.sortie?.crew.length ?? 1,
    crewMax: 4,
    paired: false,
    provisions: 'standard',
    hasEngine: state.game.boat.hasEngine,
  }
}

export function seaView(state: GameStoreState): SeaView {
  const sortie = state.game.sortie
  const stamp = dateStamp(state.game)
  const block = sortie?.block ?? 0
  const wind = sortie?.prevailingWind ??
    state.context?.initialWind ?? { direction: 'calm', strength: 0 }

  return {
    stamp,
    phase: sortie?.phase ?? 'outbound',
    stormy: wind.strength >= 2 || Boolean(sortie?.pendingStorm),
    block,
    blocksPerDay: BLOCKS_PER_DAY,
    hour: 4 + block * 2,
    dayProgress: Math.min(1, block / Math.max(1, BLOCKS_PER_DAY - 1)),
    zone: sortie?.zone ?? 'sotto_costa',
    zoneName: zoneName(sortie?.zone ?? 'sotto_costa'),
    wind,
    tension: sortie?.tension ?? 0,
    tensionMax: 10,
    trim: sortie?.sailTrim ?? null,
    heading: sortie?.tackHeading ?? null,
    hold: sortie?.hold ?? [],
    holdCapacity: state.game.boat.hold,
    currentHaul: (sortie?.currentHaul ?? []).map(catchCardView),
    pendingStorm: sortie?.pendingStorm ?? null,
    pendingSieve: sortie?.pendingSieve ?? null,
    stamina: sortie?.stamina ?? 0,
    staminaMax: sortie?.staminaMax ?? 4,
    crew: sortie?.crew.length ?? 1,
    paired: sortie?.paired ?? false,
    hasEngine: state.game.boat.hasEngine,
    gearType: state.game.boat.gearType,
    sail: state.game.sail,
    distanceOut: sortie?.distanceOut ?? 0,
    distanceLeft: sortie?.distanceLeft ?? 0,
    distanceFromPort: sortie?.distanceFromPort ?? 0,
    zoneDistance: zoneDistance(sortie?.zone ?? 'sotto_costa'),
    hauls: sortie?.haulsThisSortie ?? 0,
    jettisoned: sortie?.jettisoned ?? 0,
  }
}

export function marketView(state: GameStoreState): MarketView {
  const sale = state.saleResult
  const lines: MarketView['lines'] = []
  for (const line of sale?.lines ?? []) {
    const species = line.species ?? 'mixed_fish'
    const existing = lines.find((entry) => entry.species === speciesName(species))
    if (existing) {
      existing.crates += 1
      existing.coins += line.coins
    } else {
      lines.push({ species: speciesName(species), crates: 1, coins: line.coins })
    }
  }

  return {
    stamp: dateStamp(state.game),
    plateIndex: Math.abs(state.game.date.day - 1) % 2,
    coins: sale?.coins ?? 0,
    lines,
    unsold: sale?.unsold.length ?? 0,
    spoiled: sale?.spoiled.length ?? 0,
    catchStoreCount: state.game.catchStore.filter((crate) => !crate.sold).length,
    sold: Boolean(sale),
  }
}

export function landView(state: GameStoreState): LandView {
  return {
    stamp: dateStamp(state.game),
    actionsLeft: state.landActionsLeft,
    actionsMax: 3,
    cash: state.game.cash,
    morale: state.game.family.morale,
    boatHealth: boatHealth(state.game),
    log: state.game.landLog,
  }
}

export function nightView(state: GameStoreState): NightView {
  return {
    stamp: dateStamp(state.game),
    cash: state.game.cash,
    log: state.game.log.slice(0, 6).map((entry) => entry.templateKey),
    landed: state.game.phase !== 'sea',
  }
}

export function harborView(state: GameStoreState): HarborView {
  const hour = 4 + (state.game.sortie?.block ?? 0) * 2
  return {
    stamp: dateStamp(state.game),
    cash: state.game.cash,
    morale: state.game.family.morale,
    recognition: state.game.recognition,
    fleetRep: state.game.reputation.fleet ?? 50,
    villageRep: state.game.reputation.village ?? 50,
    isNight: hour >= 18,
  }
}

export function squeroView(state: GameStoreState): SqueroView {
  const condition = state.game.boat.condition
  return {
    stamp: dateStamp(state.game),
    cash: state.game.cash,
    hull: condition.hull ?? 100,
    rigging: condition.rigging ?? 100,
    sails: condition.sails ?? 100,
    paint: condition.paint ?? 100,
    gear: condition.gear ?? 100,
    hasEngine: state.game.boat.hasEngine,
    entries: state.game.workshopLog.length,
  }
}

export function settlementView(state: GameStoreState): SettlementView {
  const report = state.settlementReport
  return {
    stamp: dateStamp(state.game),
    net: report?.net ?? 0,
    steps: report?.steps.length ?? 0,
    outstanding: report?.outstandingNotes ?? 0,
    fleetRep: report?.fleetRepAfter ?? state.game.reputation.fleet ?? 50,
  }
}

export function epilogueView(state: GameStoreState): EpilogueView {
  return {
    stamp: dateStamp(state.game),
    year: 1990,
  }
}

export const ERA_YEARS: Record<EraId, number> = {
  prologue: 1948,
  e1: 1948,
  e2: 1959,
  e3: 1972,
  e4: 1983,
  epilogue: 1990,
}
