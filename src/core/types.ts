/**
 * Core type definitions for Teresina.
 *
 * Transcribed from §13.3 of the design guide, plus the supporting
 * types the excerpt names but does not spell out (SpeciesId, Scar, Cambiale,
 * RngStreams, EmittedEvent, …) which are defined here from their own sections.
 *
 * This module is the contract between three consumers, and it must stay
 * dependency-free so all three can import it unchanged (§13.1):
 *   - the browser app   (src/app)
 *   - the rules core    (src/core/systems)
 *   - the Node sim harness (sim)
 *
 * No DOM, no Date.now(), no Math.random() (§13.1).
 */

export type EraId = 'prologue' | 'e1' | 'e2' | 'e3' | 'e4' | 'epilogue'
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type ComponentId = 'hull' | 'rigging' | 'sails' | 'paint' | 'gear' | 'engine'
export type Faction = 'fleet' | 'squero' | 'pescheria' | 'village' | 'capitaneria' | 'hoteliers'
export type ZoneId =
  'sotto_costa' | 'mezzo' | 'largo' | 'bed_uso' | 'bed_cagnona' | 'bed_torre' | 'bed_fondo'

/** Components that carry Historical Integrity. `gear` and `engine` do not (§5.7.1). */
export type HiComponent = 'hull' | 'rigging' | 'sails' | 'paint'

export interface GameDate {
  year: number
  season: Season
  day: number
  block?: number
}

export type Phase =
  | 'dawn'
  | 'forecast'
  | 'decide'
  | 'prep'
  | 'sea'
  | 'market'
  | 'land'
  | 'evening'
  | 'night'
  | 'settlement'
  | 'interlude'
  | 'handover'
  | 'epilogue'

// ---------------------------------------------------------------------------
// Money
// ---------------------------------------------------------------------------

/** A promissory note (§0.3 cambiale). The game's debt instrument. */
export interface Cambiale {
  id: string
  creditor: string
  amount: number
  issuedSeason: Season
  issuedYear: number
  /**
   * Seasons from issue to maturity, for a note the player takes out (§5.12.4).
   *
   * Ignored when `due` is set. Both exist because the guide has two kinds of
   * cambiale: one you borrow when short, which is a term, and the ten the boat
   * arrives carrying, which are a schedule — one coming due each season from
   * Summer 1948, so ten of them issued on the same day have ten different
   * maturities and no single term can say that.
   */
  dueInSeasons: number
  /** An explicit maturity, for a note that is part of a fixed schedule. */
  due?: { season: Season; year: number }
  /**
   * §5.16's "bank loan of 180 over 8 seasons": a note that is paid back a
   * season at a time rather than all at once.
   *
   * It exists because "over 8 seasons" is a term and a term that matures in
   * one payment is a cliff wearing a term's clothes. Paid whole, the engine
   * loan takes every coin the family has in the spring of 1959 and leaves it
   * unable to buy provisions: measured end to end, 3 of 66 days sailed. The
   * guide's shape is 8 seasons, so the note is 8 payments.
   */
  instalments?: { seasons: number; paid: number }
  /** Interest applied per season while overdue (§5.12.3 step 4). */
  interestPerSeason: number
  /** Missed payments with this creditor. 3 strikes triggers seizure (§5.12.4). */
  strikes: number
}

export interface HotelContract {
  id: string
  hotelId: string
  species: SpeciesId[]
  cratesPerWeek: number
  priceMod: number
  seasons: Season[]
  defaultRisk: number
}

// ---------------------------------------------------------------------------
// The boat (§5.7)
// ---------------------------------------------------------------------------

export interface BoatState {
  condition: Record<ComponentId, number>
  hi: Record<HiComponent, number>
  hold: number
  hasEngine: boolean
  hasIceBox: boolean
  hasRadio: boolean
  gearType: 'net' | 'dredge'
  fiberglass: boolean
  syntheticSails: boolean
}

export type ScarSeverity = 'minor' | 'major' | 'grave'
export type ScarCause = 'storm' | 'debris' | 'leak' | 'collision' | 'event' | 'sinking' | 'age'
export type ScarRepair = 'none' | 'traditional' | 'quick' | 'replaced'
/** Region kinds map onto decal slots in the sprite layer stack (§10.4). */
export type ScarRegion = 'hull' | 'sail' | 'bow' | 'rudder'

/** A scar is never deleted (§5.7.5). A repair only changes its overlay. */
export interface Scar {
  id: string
  era: EraId
  date: GameDate
  component: ComponentId
  region: number
  cause: ScarCause
  severity: ScarSeverity
  repair: ScarRepair
  logRef: string
}

export type SqueroService =
  | 'traditional_repair'
  | 'quick_repair'
  | 'haul_out'
  | 'replace_component'
  | 'new_net'
  | 'repaint_sails'
  | 'repaint_bow_art'
  | 'engine_install'
  | 'dredge_conversion'

// ---------------------------------------------------------------------------
// The family sail (§5.9)
// ---------------------------------------------------------------------------

export type SailPattern =
  'none' | 'bands_2' | 'bands_3' | 'vertical_split' | 'diagonal' | 'quarters' | 'border'

export type SailSymbol =
  | 'cross'
  | 'star'
  | 'pentacle'
  | 'sun_wheel'
  | 'moon'
  | 'heart'
  | 'anchor'
  | 'oculus'
  | 'fish'
  | 'initials'

export type SailColorName =
  | 'ochre'
  | 'brick_red'
  | 'pitch_black'
  | 'salt_white'
  | 'adriatic_blue'
  | 'sail_blue'
  | 'synthetic_red'
  | 'synthetic_orange'
  | 'synthetic_green'

export interface SailDesign {
  baseColor: SailColorName
  pattern: SailPattern
  patternColor: SailColorName
  symbol: SailSymbol
  symbolColor: SailColorName
  symbolPosition: 'center' | 'upper' | 'lower'
  monogram?: string
  /** Optional foresail variant (§5.9.1: both sails share a design). */
  foresailVariant?: Partial<Omit<SailDesign, 'foresailVariant'>>
}

// ---------------------------------------------------------------------------
// Sea and weather (§5.2, §5.3)
// ---------------------------------------------------------------------------

export type WindDirection = 'maestrale' | 'scirocco' | 'bora' | 'garbino' | 'calm'

/** Convert a wind direction to radians for transitions. */
export function windDirectionToRadians(direction: WindDirection): number {
  switch (direction) {
    case 'maestrale':
      return -Math.PI / 2 // NW
    case 'scirocco':
      return Math.PI / 2 // SE
    case 'bora':
      return Math.PI // NE
    case 'garbino':
      return 0 // SW
    case 'calm':
    default:
      return 0
  }
}

export type SailTrim = 'reefed' | 'balanced' | 'full'
export type TackHeading = 'bow' | 'beam' | 'quarter'

export interface Wind {
  direction: WindDirection
  /** 0-3. Calm is 0. */
  strength: number
}

export type CatchSize = 'S' | 'M' | 'L'
export type SpeciesId =
  | 'mixed_fish'
  | 'anchovy'
  | 'sardine'
  | 'cuttlefish'
  | 'mantis_shrimp'
  | 'red_mullet'
  | 'hake'
  | 'musky_octopus'
  | 'squid'
  | 'prawn'
  | 'sole'
  | 'turbot'
  | 'striped_venus'
  | 'smooth_clam'

export type SpecialCardId =
  'weed' | 'debris' | 'torn_net' | 'war_relic' | 'gull_thief' | 'lost_gear'

/** A drawn catch card: either a fish (occupies a hold slot) or a special. */
export type CatchCard =
  | { kind: 'fish'; id: SpeciesId; size: CatchSize; bank: BankGroup }
  | { kind: 'special'; id: SpecialCardId }

export type BankGroup = 'coastal' | 'pelagic' | 'offshore' | 'shellfish'

export type BuyerId = 'pescheria' | 'quay' | 'trattoria' | 'hotel' | 'wholesaler'

/** A crate in the hold (fish) or a sack (dredge). */
export interface SortieCrate {
  cardId: string
  species: SpeciesId
  size: CatchSize
  value: number
}

/** A crate waiting on land. Freshness decays per §5.6.4. */
export interface StoredCrate extends SortieCrate {
  caughtOn: GameDate
  freshness: number
  sold: boolean
  /**
   * §5.19.5's sack, when the crate is a dredge haul rather than a fish.
   *
   * The clam price is `base × demand × clamSupply` per *sack*, with no size
   * multiplier and no season price, so it cannot be recovered from the fish
   * fields: `sacks` is the count and `clamSupply` is the year's fleet term,
   * captured on landing because the fleet's size is a property of the date and
   * a sack in the store in 1989 was not dredged at 1983's price.
   */
  clam?: { bedId: string; sacks: number; pricePerSack: number }
}

/** Record of largest catch specimen caught by the family over the generations. */
export interface SpeciesRecord {
  maxWeightKg: number
  era: EraId
  year: number
}

/**
 * `stranded` is not in the guide. §5.3.5 sends an exhausted crew home, but it
 * does not say what happens to a crew that is exhausted and becalmed with no
 * engine: the boat cannot sail and cannot make port. The sea loop ends the
 * sortie there rather than inventing a sinking rule, and says so out loud.
 */
export type SortiePhase = 'outbound' | 'fishing' | 'return' | 'arrived' | 'stranded' | 'sunk'

/**
 * A storm that has triggered and is waiting on the §5.2.4 choices. The sortie
 * is suspended until the player answers, so this is part of the save: closing
 * the game on the "lighten the boat?" prompt must resume on that prompt.
 */
export interface PendingStorm {
  /** D = 10 + 5 x S, before the lighten and escort halvings (§5.2.4.1). */
  damage: number
  wind: Wind
  /** True when a haul block was interrupted, which moves 30% to gear. */
  duringHaul: boolean
  stormIndex: number
}

/**
 * A card drawn in the current haul, with the id the player refers to it by.
 *
 * The id has to exist from the moment the card is drawn: §5.3.4 step 3 is a
 * keep/release decision over the haul, so the player names cards that are not
 * in the hold yet. Assigning ids at unload time would make the choice
 * unaddressable.
 */
export interface HauledCard {
  cardId: string
  card: CatchCard
}

export interface SortieState {
  zone: ZoneId
  crew: string[]
  paired: boolean
  dayDeck: string[]
  revealed: string[]
  block: number
  tension: number
  prevailingWind: Wind
  sailTrim?: SailTrim
  tackHeading?: TackHeading
  stamina: number
  hold: SortieCrate[]
  currentHaul?: HauledCard[]
  /**
   * §5.19.3's dredge hold, in sacks, and the haul waiting on a sieve decision.
   *
   * A bed is not a card deck: a haul yields a number of sacks computed from the
   * bed's biomass, and the guide makes the sieve a choice made *on each haul*.
   * So the two live here rather than in `hold`/`currentHaul`, which are the
   * fish path's shapes, and the sortie suspends on the choice the same way it
   * suspends on a storm — a save taken at the sieve prompt has to resume there.
   */
  sacks?: number
  pendingSieve?: PendingSieve
  /**
   * §5.19.3's take, tallied per bed for the season and spent by the §5.19.4
   * settlement. Not the sacks landed: the loose sieve costs the bed half as much
   * again, and it is the ground's bill, not the hold's, that decides whether a
   * bed is still there in 1989.
   */
  bedTake?: Record<string, number>
  stormsThisSortie: number
  phase: SortiePhase
  distanceLeft: number

  // --- Added by src/core/sea, needed to make a sortie resumable -----------
  // The fields above are the guide's §13.3 excerpt verbatim. These are the
  // rest of the state the rules in §5.3 actually touch. A save taken at sea
  // has to carry all of it or the resumed sortie diverges from the original.

  /** Stamina ceiling for this sortie: 4 + 2 x crew (§5.3.5). */
  staminaMax: number
  provisions: 'standard' | 'short'
  /** Fuel blocks bought for the sortie (§5.3.1, Era II+). */
  fuel: number
  /** Engine failure flips this and the rest of the sortie runs under sail. */
  engineFailed?: boolean
  /** Pending -1 draw penalty from a revealed `fog`, consumed by the next haul. */
  fogPenalty?: number
  pendingStorm?: PendingStorm
  /** §5.2.4.6: after a storm no more hauls are allowed until the boat returns. */
  noMoreHauls?: boolean
  /** Set once the night-at-sea tension has been applied, so it is not doubled. */
  nightAtSeaTensionApplied?: boolean
  /** Crates deliberately thrown overboard by the player, for the log entry. */
  jettisoned: number
  haulsThisSortie: number
  /** Distance already covered outbound, so travel is not restarted on resume. */
  distanceOut: number
  /**
   * How far the boat currently is from the port, in zone distance units.
   *
   * A storm interrupts whatever the boat was doing and orders it home (§5.2.4.6),
   * which means deciding the return leg from a position that may be mid-outbound.
   * `distanceLeft` only describes the current leg, so it cannot answer that.
   */
  distanceFromPort: number
  /**
   * Cards already dealt from the day deck, kept so that exhausting the 14
   * reshuffles the remaining 16 rather than continuing the sequence (§5.2.3).
   */
  consumed: string[]
  /** Units travelled under sail, for the worn-sail block accumulator (§5.3.3). */
  unitsUnderSail: number
  /** A running tally so crate ids are unique within a day. */
  cardCounter: number
}

// ---------------------------------------------------------------------------
// Family, crew, inheritance (§5.11, §5.13)
// ---------------------------------------------------------------------------

export type CharacterId =
  | 'bepi'
  | 'lucia'
  | 'nina'
  | 'ivo'
  | 'nonno_checco'
  | 'remo'
  | 'tonino'
  | 'gianna'
  | 'dario'
  | 'franco'
  | 'mirko'
  | 'walter'
  | 'sante'
  | 'adela'
  | 'ines'
  | 'don_aldo'
  | 'aldrovandi'
  | 'serra'
  | 'adelmo'
  | 'marta'

export interface HeirState {
  id: CharacterId
  seaCall: number
  shoreCall: number
}

export type HeirType = 'born_to_sea' | 'dutiful' | 'reluctant'

export interface FamilyState {
  morale: number
  heir: HeirState
  heirType?: HeirType
  crew: CharacterId[]
}

export interface KnowledgeState {
  owner: string[]
  taughtToHeir: string[]
}

export type HeirloomId = 'penelo' | 'bepi_knife' | 'saint_card' | 'ninas_ledger' | 'assunta_penelo'

/**
 * §5.12.4's seizure: "3 strikes with the same creditor -> the player chooses one
 * to lose: the heirloom, the gear (to 0), or a family festival next year
 * (morale -15)".
 *
 * The guide makes this a *choice* between three prices and the code took the
 * gear every time, which is the one price a family that cannot pay cannot
 * survive: gear 0 is "cannot haul" (§5.7.3), so a seized boat with an empty
 * pocket has no way back to the water and the campaign stops producing runs.
 * Measured over the 41-year chain, that was 23 of the last 24 years of a
 * greedy campaign spent in a permanent lockout rather than in play.
 */
export type SeizureLoss = 'heirloom' | 'gear' | 'festival'

// ---------------------------------------------------------------------------
// Logbook (§9.7)
// ---------------------------------------------------------------------------

export type LogOwner = 'bepi' | 'nina' | 'ivo' | 'marta' | 'system'

export interface LogEntry {
  id: string
  owner: LogOwner
  date: GameDate
  era: EraId
  templateKey: string
  vars: Record<string, string | number>
  /** Importance 3 entries surface as epilogue memories (§7.7). */
  importance: 1 | 2 | 3
}

// ---------------------------------------------------------------------------
// RNG (§13.5)
// ---------------------------------------------------------------------------

export const RNG_STREAMS = [
  'weather',
  'catch',
  'events',
  'market',
  'fleet',
  'interlude',
  'npcSails',
] as const

export type RngStreamId = (typeof RNG_STREAMS)[number]

/**
 * sfc32 carries four 32-bit words of state. One number per stream is not
 * enough to resume a generator exactly, and §3.4 requires that closing the
 * game mid-sortie resumes on the same card.
 */
export type RngState = readonly [number, number, number, number]

/** Live state of every stream, carried in the save file (§13.8). */
export type RngStreams = { [K in RngStreamId]: RngState }

// ---------------------------------------------------------------------------
// Events (§5.15.1)
// ---------------------------------------------------------------------------

/**
 * Scratch state that does not deserve a named field.
 *
 * The §13.3 excerpt types this as `Record<string, boolean | number>`, which is
 * too narrow for what the rules actually park here: a season's release/keep
 * tally, the forecast the player was shown, a per-bank net delta. Widening the
 * value type is better than casting at every call site, because a cast hides
 * exactly the kind of shape error that would then reach the save file.
 */
export interface GameFlags {
  [key: string]: boolean | number | string | string[] | Record<string, number> | undefined
}

/** A bag of resource deltas, e.g. a choice cost of `{ cash: 8, provisions: 1 }`. */
export type Resources = Record<string, number>

/**
 * A condition over GameState, evaluated as JSON logic (§5.15.1).
 * Kept as data so content authors never write code.
 */
export interface Condition {
  all?: Condition[]
  any?: Condition[]
  not?: Condition
  flag?: { key: string; equals: boolean | number }
  rep?: { faction: Faction; gte?: number; lte?: number }
  cash?: { gte?: number; lt?: number }
  partnership?: { gte?: number; lt?: number }
  component?: { id: ComponentId; lt?: number; gte?: number }
  knowledge?: string
  /**
   * §5.3.5's roster. `e1_remo_leaves` is the reason this exists: "Remo leaves
   * for a factory in the north; crew −1" is an event about a man who has to be
   * aboard for it to be about him at all, and a flag cannot say that.
   */
  crew?: { includes: CharacterId }
  /**
   * The other half of the roster: a hand who has left it. §9.4 has a hire and a
   * leaving for the same man, so "not aboard" is two different facts — a man
   * the family never took on, and a man who went off to a factory in the north.
   * Without the tombstone the spring after his leaving is a spring where he is
   * eligible to be hired again, and in 9% of campaigns he was.
   */
  crewLeft?: { id: CharacterId }
  promise?: { id: string; is: 'open' | 'kept' | 'failed' }
  /** Counts scars, optionally narrowed by any one field (§5.7.5). */
  scars?: {
    atLeast: number
    component?: ComponentId
    region?: ScarRegion
    severity?: ScarSeverity
    cause?: ScarCause
  }
}

export interface Choice {
  id: string
  textKey: string
  requires?: Condition
  cost?: Resources
  effects: Effect[]
  followUp?: string
  logKey?: string
}

export type GameEventKind = 'story' | 'calendar' | 'conditional' | 'random' | 'sea'

export interface GameEvent {
  id: string
  era: EraId | 'any'
  kind: GameEventKind
  trigger: {
    date?: {
      year?: number
      season?: Season
      day?: number
      month?: number
      dayOfMonth?: number
    }
    condition?: Condition
    phase: 'dawn' | 'land' | 'evening' | 'sea' | 'settlement' | 'handover'
  }
  weight?: number
  once: boolean
  cooldownSeasons?: number
  scene: { textKey: string; art?: string; speaker?: CharacterId }
  choices: Choice[]
}

// ---------------------------------------------------------------------------
// Actions and effects (§13.4)
// ---------------------------------------------------------------------------

export type Action =
  | { type: 'DECIDE'; goToSea: boolean }
  | {
      type: 'PREP_SORTIE'
      zone: ZoneId
      crew: string[]
      paired: boolean
      provisions: 'standard' | 'short'
      fuel: number
    }
  | { type: 'HAUL' }
  | { type: 'SET_SAIL_TRIM'; trim: SailTrim; heading: TackHeading }
  /**
   * §5.19.3's per-haul sieve: `strict` returns the undersized (75% of the
   * sacks, and the bed is charged only for those), `loose` keeps all of them
   * and the bed is charged 1.5x. Only meaningful on a bed haul, which is the
   * only place §5.19.3 draws a sieve.
   */
  | { type: 'SIEVE'; choice: 'strict' | 'loose' }
  | { type: 'SELECT_CATCH'; keep: string[] }
  | { type: 'MOVE_ZONE'; zone: ZoneId }
  | { type: 'RETURN' }
  | { type: 'STORM_CHOICE'; lighten: boolean }
  | { type: 'USE_KNOWLEDGE'; id: string }
  | { type: 'SELL'; allocations: { crateId: string; buyer: BuyerId }[] }
  | { type: 'LAND_ACTION'; slot: 0 | 1 | 2; location: string; action: string }
  | {
      type: 'SQUERO'
      service: SqueroService
      component?: ComponentId
      points?: number
      mode?: 'traditional' | 'quick'
    }
  | { type: 'EDIT_SAIL'; design: SailDesign }
  | { type: 'EVENT_CHOICE'; eventId: string; choiceId: string }
  | {
      type: 'HANDOVER'
      pass: string[]
      payNotes: string[]
      heirloom?: HeirloomId
      keepSail: boolean
    }
  | {
      type: 'EPILOGUE_ASSIGN'
      partId: string
      option: 'conserve' | 'traditional' | 'faithful' | 'modern'
    }
  | { type: 'EPILOGUE_FINAL'; sail: string; memories: [string, string, string]; honest: boolean }
  | { type: 'END_PHASE' }

export type Effect =
  | { kind: 'cash'; delta: number }
  | { kind: 'rep'; faction: Faction; delta: number }
  | { kind: 'morale'; delta: number }
  | { kind: 'call'; heir: CharacterId; sea?: number; shore?: number }
  | { kind: 'component'; id: ComponentId; delta: number }
  | { kind: 'hi'; id: HiComponent; delta: number }
  | { kind: 'scar'; component: ComponentId; severity: ScarSeverity; cause: ScarCause }
  | { kind: 'knowledge'; add?: string; remove?: string }
  | { kind: 'flag'; key: string; value: boolean | number }
  | { kind: 'partnership'; delta: number }
  | { kind: 'recognition'; delta: number }
  /**
   * A hand on the crew (§5.3.5: "Owner + 1–3 (family or hired)"), whether the
   * hand is paid, and whether he is leaving rather than joining.
   *
   * `hired` is what makes the wage bite: §9.4's Remo is "crew +1, 4/sortie", so
   * the crew grows and `paySortieCosts` charges `economy.hiredSailorPerSortie`
   * for him and not for Bepi or Nina. `mode: 'leave'` is the other end of the
   * same line — §9.4's `e1_remo_leaves`, "crew −1" — and it takes the hand off
   * the roster *and* off the payroll in the same apply, because a roster and a
   * payroll that can disagree is free labour or a wage for a ghost. It also
   * leaves a tombstone, so "not aboard" stops meaning "never aboard": §9.4
   * writes both a hire and a leaving for the same man.
   *
   * Not one of §13.4's transcribed kinds. The guide's union has no crew line
   * because its own catalog writes "crew +1" in prose, so the effect the line
   * implies is the one the union had to grow. Everything else in this union is
   * a transcription; this is the fill-in the transcription needed.
   */
  | { kind: 'crew'; id: CharacterId; mode?: 'join' | 'leave'; hired?: boolean }
  | { kind: 'note'; creditor: string; amount: number; dueInSeasons: number }
  | { kind: 'bank'; group: string; delta: number }
  | { kind: 'loseDays'; days: number }
  | { kind: 'log'; key: string; vars?: Record<string, string | number> }

// ---------------------------------------------------------------------------
// Epilogue (§7)
// ---------------------------------------------------------------------------

export type PartId =
  | 'keel'
  | 'frames'
  | 'planking'
  | 'deck_hatches'
  | 'foremast'
  | 'mainmast'
  | 'rudder'
  | 'foresail'
  | 'mainsail'
  | 'bow_dove'
  | 'bow_angel'
  | 'name_board'
  | 'penelo'
  | 'engine_dredge'

export type PartOption = 'conserve' | 'traditional' | 'faithful' | 'modern'

export interface Memory {
  id: string
  era: EraId
  sourceType: 'scar' | 'handover' | 'event' | 'logbook' | 'sail'
  sourceId: string
  partIds: PartId[]
  importance: 1 | 2 | 3
  titleKey: string
  textKey: string
  art: string
}

// ---------------------------------------------------------------------------
// Game state (§13.3)
// ---------------------------------------------------------------------------

export interface ClamBed {
  biomass: number
  capacity: number
  closed: boolean
}

/**
 * A dredge haul waiting on §5.19.3's sieve choice.
 *
 * `full` is the yield the bed could give, which is not the same number as what
 * either choice stows: the strict sieve keeps 75% of it. The take is not stored
 * here because it differs per choice and is charged to the bed on the answer,
 * not on the draw.
 */
export interface PendingSieve {
  bedId: string
  species: SpeciesId
  full: number
}

export interface GameState {
  version: number
  seed: string
  era: EraId
  date: GameDate
  phase: Phase
  cash: number
  notes: Cambiale[]
  boat: BoatState
  sail: SailDesign
  recognition: number
  family: FamilyState
  reputation: Record<Faction, number>
  partnership?: number
  banks: Record<'coastal' | 'pelagic' | 'offshore', number>
  beds?: Record<string, ClamBed>
  knowledge: KnowledgeState
  heirloom?: HeirloomId
  contracts: HotelContract[]
  catchStore: StoredCrate[]
  speciesRecords?: Partial<Record<SpeciesId, SpeciesRecord>>
  sortie?: SortieState
  flags: GameFlags
  promises: Record<string, 'open' | 'kept' | 'failed'>
  log: LogEntry[]
  scars: Scar[]
  rng: RngStreams
  workshopLog: WorkshopEntry[]
  landLog: string[]
}

/**
 * A workshop register entry persisted with the save.
 *
 * The register holds no prose. `textKey`/`placeKey` are catalog keys resolved
 * when it is drawn, and `season`/`year` are the play date, so a campaign rereads
 * its own history in whichever language it is opened in rather than freezing the
 * one it was written in.
 *
 * Saves written before v3 stored the rendered Italian line instead. Migration
 * moves those fields into `legacy` untouched: they are history, and no key can
 * reproduce prose that was never stored as one.
 */
export interface WorkshopEntry {
  id: string
  /** Catalog key of the work line (`squero.workshop.*`). */
  textKey?: string
  /** Values for that key's `%{...}` placeholders. */
  params?: Record<string, string | number>
  /** Catalog key of the yard that signed the work (`squero.yards.*`). */
  placeKey?: string
  /** Play date of the work; the label is built from the catalog's seasons. */
  season?: Season
  year?: number
  /** Pre-v3 labels and prose, kept verbatim by `migrateV2ToV3`. */
  legacy?: WorkshopLegacyEntry
  costCoins?: number
  creditCoins?: number
  hiLoss?: number
}

/** The label and line of a register entry written before the catalog carried it. */
export interface WorkshopLegacyEntry {
  date: string
  place: string
  text: string
}

/**
 * Events emitted by `step` purely for presentation. The reducer stays pure and
 * the UI drives animations from this list (e.g. CARD_REVEALED, STORM) —
 * §13.4. Nothing in here may affect game state.
 */
export type EmittedEvent =
  | { type: 'CARD_REVEALED'; cardId: string; block: number }
  | { type: 'TENSION_CHANGED'; tension: number; delta: number }
  | { type: 'STORM'; damage: number; wind: Wind }
  // §5.2.4.3's escort, said out loud. The roll used to live and die inside
  // `stormChoice`, so nothing outside the sea loop could know a fleet boat had
  // sailed with this one - not the campaign, not the simulation harness, and
  // not the debug UI. §5.14 makes the fleet's opinion of you depend on escorts,
  // so the escort has to be an event like the damage it prevents.
  | {
      type: 'ESCORT_SAILING'
      /** Whether a fleet boat actually sailed with this one. */
      escorted: boolean
      fleetRep: number
      recognition: number
      paired: boolean
    }
  | { type: 'SCAR_CREATED'; scar: Scar }
  | { type: 'BOAT_SUNK' }
  | { type: 'CARD_KEPT'; cardId: string }
  | { type: 'CARD_RELEASED'; cardId: string }
  | { type: 'EVENT_FIRED'; eventId: string }
  | { type: 'PHASE_CHANGED'; phase: Phase }
  | { type: 'MEMORY_UNLOCKED'; memoryId: string }
  | { type: 'HANDOVER_COMPLETE'; era: EraId }
  // --- Added by src/core/sea so the sortie is legible from the outside -----
  // A headless loop that only mutates state is unauditable: the simulation
  // harness needs to know what happened, and the UI needs to animate it.
  | { type: 'FORECAST_READY'; top3: string[]; revealed: string[]; signal: FleetSignal }
  // `blocks` is what *this leg* cost, not how many blocks into the day it ran.
  | {
      type: 'TRAVEL'
      direction: 'out' | 'back'
      blocks: number
      wind: Wind
    }
  | { type: 'HAUL_DRAWN'; cards: CatchCard[]; block: number; sacks?: number }
  /**
   * §5.19.3's sieve, answered. `sacks` is what was stowed and `take` is what
   * the bed was charged, and they are reported separately because the gap
   * between them *is* the choice: on a loose sieve the bed pays half as much
   * again as the hold gained.
   */
  | { type: 'SIEVE_CHOSEN'; bedId: string; choice: 'strict' | 'loose'; sacks: number; take: number }
  /** §5.19.4's bed moving: a collapse crossing, or a season settlement. */
  | { type: 'BED_SHIFT'; bedId: string; biomass: number; collapsed: boolean }
  | { type: 'HAUL_ABORTED'; reason: string }
  | { type: 'CARD_DISCARDED'; cardId: string; reason: string }
  | { type: 'COMPONENT_DAMAGED'; component: ComponentId; amount: number }
  | { type: 'GEAR_WORN'; gear: number }
  | { type: 'LEAK'; stamina: number }
  | { type: 'HOLD_FULL'; capacity: number }
  | { type: 'NIGHT_AT_SEA'; block: number }
  | { type: 'ARRIVED'; crates: number; beforeMarket: boolean }
  | { type: 'FORCED_RETURN'; reason: string }
  | { type: 'ENGINE_FAILED' }
  | { type: 'FUEL_SPENT'; coins: number; fuel: number; block: number }
  | { type: 'BANK_SHIFT'; group: string; delta: number; health: number }
  | { type: 'SAIL_TRIMMED'; trim: SailTrim; heading: TackHeading }

/** §5.6.3 step 2: the fleet signal shown at dawn, in the player's words. */
export interface FleetSignal {
  ratio: number
  text: string
}

export interface StepResult {
  state: GameState
  emitted: EmittedEvent[]
}
