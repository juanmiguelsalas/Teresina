/**
 * View models.
 *
 * The rules core knows about game state; the scenes know about view models.
 * Nothing else crosses the line. A view model is a flat, plain object built
 * from the store, safe to hand to a scene and safe to compare in a test.
 */

import type {
  CatchCard,
  EraId,
  PendingSieve,
  PendingStorm,
  SailDesign,
  SailTrim,
  Season,
  SortieCrate,
  SortiePhase,
  TackHeading,
  Wind,
  ZoneId,
} from '../../core/types.js'

export interface DateStamp {
  year: number
  season: Season
  day: number
  era: EraId
}

export interface TitleView {
  stamp: DateStamp
  hasSave: boolean
  saveLabel: string | null
}

export interface DawnView {
  stamp: DateStamp
  wind: Wind
  forecastTop: string[]
  forecastRevealed: string[]
  cash: number
  morale: number
  fleetRatio: number
  boatHealth: number
  hasEngine: boolean
}

export interface ZoneOption {
  id: ZoneId
  name: string
  text: string
  distance: number
  tier: string
}

export interface PrepView {
  stamp: DateStamp
  cash: number
  zones: ZoneOption[]
  selectedZone: ZoneId | null
  crewCount: number
  crewMax: number
  paired: boolean
  provisions: 'standard' | 'short'
  hasEngine: boolean
}

export interface CatchCardView {
  cardId: string
  species: string
  speciesIt: string
  size: string
  value: number
  color: number
}

export interface SeaView {
  stamp: DateStamp
  phase: SortiePhase
  /** True when the sea is running hard enough for the storm plate. */
  stormy: boolean
  block: number
  blocksPerDay: number
  hour: number
  dayProgress: number
  zone: ZoneId
  zoneName: string
  wind: Wind
  tension: number
  tensionMax: number
  trim: SailTrim | null
  heading: TackHeading | null
  hold: SortieCrate[]
  holdCapacity: number
  currentHaul: CatchCardView[]
  pendingStorm: PendingStorm | null
  pendingSieve: PendingSieve | null
  stamina: number
  staminaMax: number
  crew: number
  paired: boolean
  hasEngine: boolean
  gearType: 'net' | 'dredge'
  sail: SailDesign
  distanceOut: number
  distanceLeft: number
  /** How far the boat is from the port, in distance units. */
  distanceFromPort: number
  /** The distance of the zone being fished, in the same units. */
  zoneDistance: number
  hauls: number
  jettisoned: number
}

export interface MarketLineView {
  species: string
  crates: number
  coins: number
}

export interface MarketView {
  stamp: DateStamp
  /** Which of the pescheria plates the scene should draw. */
  plateIndex: number
  coins: number
  lines: MarketLineView[]
  unsold: number
  spoiled: number
  catchStoreCount: number
  sold: boolean
}

export interface LandView {
  stamp: DateStamp
  actionsLeft: number
  actionsMax: number
  cash: number
  morale: number
  boatHealth: number
  log: string[]
}

export interface NightView {
  stamp: DateStamp
  cash: number
  log: string[]
  landed: boolean
}

export interface HarborView {
  stamp: DateStamp
  cash: number
  morale: number
  recognition: number
  fleetRep: number
  villageRep: number
  isNight: boolean
}

export interface SqueroView {
  stamp: DateStamp
  cash: number
  hull: number
  rigging: number
  sails: number
  paint: number
  gear: number
  hasEngine: boolean
  entries: number
}

export interface SettlementView {
  stamp: DateStamp
  net: number
  steps: number
  outstanding: number
  fleetRep: number
}

export interface EpilogueView {
  stamp: DateStamp
  year: number
}

export type AnyView =
  | TitleView
  | DawnView
  | PrepView
  | SeaView
  | MarketView
  | LandView
  | NightView
  | HarborView
  | SqueroView
  | SettlementView
  | EpilogueView

export type { CatchCard }
