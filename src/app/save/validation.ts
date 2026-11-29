/**
 * Save validation — guards against corrupted or malicious save data.
 *
 * Runs after migration, before the loaded state is applied to the store.
 * Validates required fields, type invariants, and sanity bounds.
 */

import type {
  GameState,
  EraId,
  Season,
  ComponentId,
  Cambiale,
  Scar,
  LogEntry,
  WorkshopEntry,
  Faction,
  CharacterId,
  SpeciesId,
  ZoneId,
  GameDate,
  HiComponent,
  BoatState,
  FamilyState,
  KnowledgeState,
  HotelContract,
  StoredCrate,
  SortieState,
  GameFlags,
  CatchSize,
  WindDirection,
  SailTrim,
  TackHeading,
  ScarSeverity,
  ScarCause,
  ScarRepair,
  HeirType,
  Phase,
  RngStreams,
  RngStreamId,
  SailDesign,
} from '../../core/types.js'

const REQUIRED_GAME_STATE_FIELDS: (keyof GameState)[] = [
  'version',
  'seed',
  'era',
  'date',
  'phase',
  'cash',
  'notes',
  'boat',
  'sail',
  'recognition',
  'family',
  'reputation',
  'banks',
  'knowledge',
  'contracts',
  'catchStore',
  // 'sortie' is optional in GameState
  'flags',
  'promises',
  'log',
  'scars',
  'rng',
  'workshopLog',
  'landLog',
]

const VALID_ERAS: EraId[] = ['prologue', 'e1', 'e2', 'e3', 'e4', 'epilogue']
const VALID_SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
const VALID_PHASES: Phase[] = [
  'dawn',
  'forecast',
  'decide',
  'prep',
  'sea',
  'market',
  'land',
  'evening',
  'night',
  'settlement',
  'interlude',
  'handover',
  'epilogue',
]
const VALID_COMPONENTS: ComponentId[] = ['hull', 'rigging', 'sails', 'paint', 'gear', 'engine']
const VALID_FACTIONS: Faction[] = [
  'fleet',
  'squero',
  'pescheria',
  'village',
  'capitaneria',
  'hoteliers',
]
const VALID_CHARACTERS: CharacterId[] = [
  'bepi',
  'lucia',
  'nina',
  'ivo',
  'nonno_checco',
  'remo',
  'tonino',
  'gianna',
  'dario',
  'franco',
  'mirko',
  'walter',
  'sante',
  'adela',
  'ines',
  'don_aldo',
  'aldrovandi',
  'serra',
  'adelmo',
  'marta',
]
const VALID_SPECIES: SpeciesId[] = [
  'mixed_fish',
  'anchovy',
  'sardine',
  'cuttlefish',
  'mantis_shrimp',
  'red_mullet',
  'hake',
  'musky_octopus',
  'squid',
  'prawn',
  'sole',
  'turbot',
  'striped_venus',
  'smooth_clam',
]
const VALID_ZONES: ZoneId[] = [
  'sotto_costa',
  'mezzo',
  'largo',
  'bed_uso',
  'bed_cagnona',
  'bed_torre',
  'bed_fondo',
]
const VALID_CATCH_SIZES: CatchSize[] = ['S', 'M', 'L']
const VALID_WINDS: WindDirection[] = ['maestrale', 'scirocco', 'bora', 'garbino', 'calm']
const VALID_SAIL_TRIMS: SailTrim[] = ['reefed', 'balanced', 'full']
const VALID_TACK_HEADINGS: TackHeading[] = ['bow', 'beam', 'quarter']
const VALID_SORTIE_PHASES = ['outbound', 'fishing', 'return', 'arrived', 'stranded', 'sunk']
const VALID_SCARS_SEVERITY: ScarSeverity[] = ['minor', 'major', 'grave']
const VALID_SCARS_CAUSE: ScarCause[] = [
  'storm',
  'debris',
  'leak',
  'collision',
  'event',
  'sinking',
  'age',
]
const VALID_SCARS_REPAIR: ScarRepair[] = ['none', 'traditional', 'quick', 'replaced']
const VALID_HEIR_TYPES: HeirType[] = ['born_to_sea', 'dutiful', 'reluctant']
const VALID_LOG_OWNERS = ['bepi', 'nina', 'ivo', 'marta', 'system']

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message)
}

function assertInRange(value: number, min: number, max: number, field: string): void {
  if (value < min || value > max)
    throw new Error(`${field} out of range [${min}, ${max}]: ${value}`)
}

function assertValidEnum<T extends string>(value: string, valid: T[], field: string): void {
  if (!valid.includes(value as T)) throw new Error(`${field} has invalid value: ${value}`)
}

function validateGameDate(date: GameDate, field: string): void {
  assert(date && typeof date === 'object', `${field} must be an object`)
  assert(
    typeof date.year === 'number' && date.year >= 1948 && date.year <= 2000,
    `${field}.year invalid`,
  )
  assertValidEnum(date.season, VALID_SEASONS, `${field}.season`)
  assert(typeof date.day === 'number' && date.day >= 1 && date.day <= 6, `${field}.day invalid`)
}

function validateBoatState(boat: BoatState, field: string): void {
  assert(boat && typeof boat === 'object', `${field} must be an object`)
  for (const comp of VALID_COMPONENTS) {
    const val = boat.condition[comp]
    assert(typeof val === 'number' && val >= 0 && val <= 100, `${field}.condition.${comp} invalid`)
  }
  for (const hiComp of ['hull', 'rigging', 'sails', 'paint'] as HiComponent[]) {
    const val = boat.hi[hiComp]
    assert(typeof val === 'number' && val >= 0 && val <= 100, `${field}.hi.${hiComp} invalid`)
  }
  assert(typeof boat.hold === 'number' && boat.hold >= 0, `${field}.hold invalid`)
  assert(typeof boat.hasEngine === 'boolean', `${field}.hasEngine must be boolean`)
  assert(typeof boat.hasIceBox === 'boolean', `${field}.hasIceBox must be boolean`)
  assert(typeof boat.hasRadio === 'boolean', `${field}.hasRadio must be boolean`)
  assertValidEnum(boat.gearType, ['net', 'dredge'], `${field}.gearType`)
  assert(typeof boat.fiberglass === 'boolean', `${field}.fiberglass must be boolean`)
  assert(typeof boat.syntheticSails === 'boolean', `${field}.syntheticSails must be boolean`)
}

function validateFamilyState(family: FamilyState, field: string): void {
  assert(family && typeof family === 'object', `${field} must be an object`)
  assertInRange(family.morale, 0, 100, `${field}.morale`)
  assert(family.heir && typeof family.heir === 'object', `${field}.heir must be object`)
  assertInRange(family.heir.seaCall, 0, 100, `${field}.heir.seaCall`)
  assertInRange(family.heir.shoreCall, 0, 100, `${field}.heir.shoreCall`)
  assertValidEnum(family.heir.id, VALID_CHARACTERS, `${field}.heir.id`)
  if (family.heirType) assertValidEnum(family.heirType, VALID_HEIR_TYPES, `${field}.heirType`)
  assert(Array.isArray(family.crew), `${field}.crew must be array`)
  for (const c of family.crew) assertValidEnum(c, VALID_CHARACTERS, `${field}.crew[]`)
}

function validateReputation(rep: Record<Faction, number>, field: string): void {
  assert(rep && typeof rep === 'object', `${field} must be an object`)
  for (const f of VALID_FACTIONS) {
    const val = rep[f]
    assert(typeof val === 'number' && val >= 0 && val <= 100, `${field}.${f} invalid`)
  }
}

function validateKnowledge(knowledge: KnowledgeState, field: string): void {
  assert(knowledge && typeof knowledge === 'object', `${field} must be an object`)
  assert(Array.isArray(knowledge.owner), `${field}.owner must be array`)
  assert(Array.isArray(knowledge.taughtToHeir), `${field}.taughtToHeir must be array`)
}

function validateContracts(contracts: HotelContract[], field: string): void {
  assert(Array.isArray(contracts), `${field} must be array`)
  for (const c of contracts) {
    assert(c && typeof c === 'object', `${field}[] item must be object`)
    assert(typeof c.id === 'string', `${field}.id must be string`)
    assert(typeof c.hotelId === 'string', `${field}.hotelId must be string`)
    assert(Array.isArray(c.species), `${field}.species must be array`)
    for (const s of c.species) assertValidEnum(s, VALID_SPECIES, `${field}.species[]`)
    assert(typeof c.cratesPerWeek === 'number', `${field}.cratesPerWeek must be number`)
    assert(typeof c.priceMod === 'number', `${field}.priceMod must be number`)
    assert(Array.isArray(c.seasons), `${field}.seasons must be array`)
    for (const s of c.seasons) assertValidEnum(s, VALID_SEASONS, `${field}.seasons[]`)
    assert(typeof c.defaultRisk === 'number', `${field}.defaultRisk must be number`)
  }
}

function validateCatchStore(store: StoredCrate[], field: string): void {
  assert(Array.isArray(store), `${field} must be array`)
  for (const crate of store) {
    assert(crate && typeof crate === 'object', `${field}[] item must be object`)
    assert(typeof crate.cardId === 'string', `${field}.cardId must be string`)
    assertValidEnum(crate.species, VALID_SPECIES, `${field}.species`)
    assertValidEnum(crate.size, VALID_CATCH_SIZES, `${field}.size`)
    assert(typeof crate.value === 'number', `${field}.value must be number`)
    validateGameDate(crate.caughtOn, `${field}.caughtOn`)
    assert(typeof crate.freshness === 'number', `${field}.freshness must be number`)
    assert(typeof crate.sold === 'boolean', `${field}.sold must be boolean`)
    if (crate.clam) {
      assert(typeof crate.clam.bedId === 'string', `${field}.clam.bedId must be string`)
      assert(typeof crate.clam.sacks === 'number', `${field}.clam.sacks must be number`)
      assert(
        typeof crate.clam.pricePerSack === 'number',
        `${field}.clam.pricePerSack must be number`,
      )
    }
  }
}

function validateSortie(sortie: SortieState | undefined, field: string): void {
  if (!sortie) return
  assert(sortie && typeof sortie === 'object', `${field} must be object`)
  assertValidEnum(sortie.zone, VALID_ZONES, `${field}.zone`)
  assert(Array.isArray(sortie.crew), `${field}.crew must be array`)
  for (const c of sortie.crew) assertValidEnum(c, VALID_CHARACTERS, `${field}.crew[]`)
  assert(typeof sortie.paired === 'boolean', `${field}.paired must be boolean`)
  assert(Array.isArray(sortie.dayDeck), `${field}.dayDeck must be array`)
  assert(Array.isArray(sortie.revealed), `${field}.revealed must be array`)
  assert(typeof sortie.block === 'number' && sortie.block >= 0, `${field}.block invalid`)
  assert(typeof sortie.tension === 'number' && sortie.tension >= 0, `${field}.tension invalid`)
  // wind validation
  assert(
    sortie.prevailingWind && typeof sortie.prevailingWind === 'object',
    `${field}.prevailingWind must be object`,
  )
  assertValidEnum(sortie.prevailingWind.direction, VALID_WINDS, `${field}.prevailingWind.direction`)
  assert(
    typeof sortie.prevailingWind.strength === 'number' &&
      sortie.prevailingWind.strength >= 0 &&
      sortie.prevailingWind.strength <= 3,
    `${field}.prevailingWind.strength invalid`,
  )
  if (sortie.sailTrim) assertValidEnum(sortie.sailTrim, VALID_SAIL_TRIMS, `${field}.sailTrim`)
  if (sortie.tackHeading)
    assertValidEnum(sortie.tackHeading, VALID_TACK_HEADINGS, `${field}.tackHeading`)
  assert(typeof sortie.stamina === 'number' && sortie.stamina >= 0, `${field}.stamina invalid`)
  assert(Array.isArray(sortie.hold), `${field}.hold must be array`)
  for (const crate of sortie.hold) {
    assert(typeof crate.cardId === 'string', `${field}.hold[].cardId`)
    assertValidEnum(crate.species, VALID_SPECIES, `${field}.hold[].species`)
    assertValidEnum(crate.size, VALID_CATCH_SIZES, `${field}.hold[].size`)
    assert(typeof crate.value === 'number', `${field}.hold[].value`)
  }
  assertValidEnum(sortie.phase, VALID_SORTIE_PHASES, `${field}.phase`)
  assert(
    typeof sortie.distanceLeft === 'number' && sortie.distanceLeft >= 0,
    `${field}.distanceLeft invalid`,
  )
}

function validateFlags(flags: GameFlags, field: string): void {
  assert(flags && typeof flags === 'object', `${field} must be object`)
  // Allow any keys, just ensure it's a plain object
}

function validatePromises(
  promises: Record<string, 'open' | 'kept' | 'failed'>,
  field: string,
): void {
  assert(promises && typeof promises === 'object', `${field} must be object`)
  for (const v of Object.values(promises)) {
    assert(
      v === 'open' || v === 'kept' || v === 'failed',
      `${field} values must be open|kept|failed`,
    )
  }
}

function validateLog(log: LogEntry[], field: string): void {
  assert(Array.isArray(log), `${field} must be array`)
  for (const entry of log) {
    assert(entry && typeof entry === 'object', `${field}[] item must be object`)
    assert(typeof entry.id === 'string', `${field}.id`)
    assertValidEnum(entry.owner, VALID_LOG_OWNERS, `${field}.owner`)
    validateGameDate(entry.date, `${field}.date`)
    assertValidEnum(entry.era, VALID_ERAS, `${field}.era`)
    assert(typeof entry.templateKey === 'string', `${field}.templateKey`)
    assert(entry.vars && typeof entry.vars === 'object', `${field}.vars`)
    assert(
      entry.importance === 1 || entry.importance === 2 || entry.importance === 3,
      `${field}.importance`,
    )
  }
}

function validateScars(scars: Scar[], field: string): void {
  assert(Array.isArray(scars), `${field} must be array`)
  for (const scar of scars) {
    assert(scar && typeof scar === 'object', `${field}[] item must be object`)
    assert(typeof scar.id === 'string', `${field}.id`)
    assertValidEnum(scar.era, VALID_ERAS, `${field}.era`)
    validateGameDate(scar.date, `${field}.date`)
    assertValidEnum(scar.component, VALID_COMPONENTS, `${field}.component`)
    assert(typeof scar.region === 'number', `${field}.region`)
    assertValidEnum(scar.cause, VALID_SCARS_CAUSE, `${field}.cause`)
    assertValidEnum(scar.severity, VALID_SCARS_SEVERITY, `${field}.severity`)
    assertValidEnum(scar.repair, VALID_SCARS_REPAIR, `${field}.repair`)
    assert(typeof scar.logRef === 'string', `${field}.logRef`)
  }
}

function validateRng(rng: RngStreams, field: string): void {
  assert(rng && typeof rng === 'object', `${field} must be object`)
  for (const stream of [
    'weather',
    'catch',
    'events',
    'market',
    'fleet',
    'interlude',
    'npcSails',
  ] as RngStreamId[]) {
    const state = rng[stream]
    assert(Array.isArray(state) && state.length === 4, `${field}.${stream} must be 4-tuple`)
    for (const n of state) assert(typeof n === 'number', `${field}.${stream}[] must be numbers`)
  }
}

function validateWorkshopLog(log: WorkshopEntry[], field: string): void {
  assert(Array.isArray(log), `${field} must be array`)
  for (const entry of log) {
    assert(entry && typeof entry === 'object', `${field}[] item must be object`)
    assert(typeof entry.id === 'string', `${field}.id`)
    if (entry.textKey) assert(typeof entry.textKey === 'string', `${field}.textKey`)
    if (entry.placeKey) assert(typeof entry.placeKey === 'string', `${field}.placeKey`)
    if (entry.season) assertValidEnum(entry.season, VALID_SEASONS, `${field}.season`)
    if (entry.year) assert(typeof entry.year === 'number', `${field}.year`)
    if (entry.costCoins !== undefined)
      assert(typeof entry.costCoins === 'number', `${field}.costCoins`)
    if (entry.creditCoins !== undefined)
      assert(typeof entry.creditCoins === 'number', `${field}.creditCoins`)
    if (entry.hiLoss !== undefined) assert(typeof entry.hiLoss === 'number', `${field}.hiLoss`)
  }
}

function validateLandLog(log: string[], field: string): void {
  assert(Array.isArray(log), `${field} must be array`)
  for (const entry of log) assert(typeof entry === 'string', `${field}[] must be strings`)
}

function validateNotes(notes: Cambiale[], field: string): void {
  assert(Array.isArray(notes), `${field} must be array`)
  for (const note of notes) {
    assert(note && typeof note === 'object', `${field}[] item must be object`)
    assert(typeof note.id === 'string', `${field}.id`)
    assert(typeof note.creditor === 'string', `${field}.creditor`)
    assert(typeof note.amount === 'number' && note.amount >= 0, `${field}.amount`)
    assertValidEnum(note.issuedSeason, VALID_SEASONS, `${field}.issuedSeason`)
    assert(typeof note.issuedYear === 'number', `${field}.issuedYear`)
    assert(typeof note.dueInSeasons === 'number' && note.dueInSeasons >= 0, `${field}.dueInSeasons`)
    if (note.due) {
      assertValidEnum(note.due.season, VALID_SEASONS, `${field}.due.season`)
      assert(typeof note.due.year === 'number', `${field}.due.year`)
    }
    if (note.instalments) {
      assert(typeof note.instalments.seasons === 'number', `${field}.instalments.seasons`)
      assert(typeof note.instalments.paid === 'number', `${field}.instalments.paid`)
    }
    assert(typeof note.interestPerSeason === 'number', `${field}.interestPerSeason`)
    assert(typeof note.strikes === 'number' && note.strikes >= 0, `${field}.strikes`)
  }
}

function validateSailDesign(sail: SailDesign, field: string): void {
  assert(sail && typeof sail === 'object', `${field} must be object`)
  // Basic validation - full validation would need the full type definitions
}

function validateBanks(
  banks: Record<'coastal' | 'pelagic' | 'offshore', number>,
  field: string,
): void {
  assert(banks && typeof banks === 'object', `${field} must be object`)
  for (const b of ['coastal', 'pelagic', 'offshore'] as const) {
    const val = banks[b]
    assert(typeof val === 'number' && val >= 0 && val <= 100, `${field}.${b} invalid`)
  }
}

export function validateGameState(state: unknown): asserts state is GameState {
  if (!state || typeof state !== 'object') throw new Error('GameState is not an object')

  for (const field of REQUIRED_GAME_STATE_FIELDS) {
    if (!(field in state)) throw new Error(`GameState missing required field: ${field}`)
  }

  const s = state as GameState

  assert(typeof s.version === 'number', 'version must be number')
  assert(typeof s.seed === 'string', 'seed must be string')
  assertValidEnum(s.era, VALID_ERAS, 'era')
  validateGameDate(s.date, 'date')
  assertValidEnum(s.phase, VALID_PHASES, 'phase')
  assert(typeof s.cash === 'number' && s.cash >= 0, 'cash invalid')
  validateNotes(s.notes, 'notes')
  validateBoatState(s.boat, 'boat')
  validateSailDesign(s.sail, 'sail')
  assert(typeof s.recognition === 'number' && s.recognition >= 0, 'recognition invalid')
  validateFamilyState(s.family, 'family')
  validateReputation(s.reputation, 'reputation')
  if (s.partnership !== undefined)
    assert(
      typeof s.partnership === 'number' && s.partnership >= 0 && s.partnership <= 100,
      'partnership invalid',
    )
  validateBanks(s.banks, 'banks')
  validateKnowledge(s.knowledge, 'knowledge')
  validateContracts(s.contracts, 'contracts')
  validateCatchStore(s.catchStore, 'catchStore')
  validateSortie(s.sortie, 'sortie')
  validateFlags(s.flags, 'flags')
  validatePromises(s.promises, 'promises')
  validateLog(s.log, 'log')
  validateScars(s.scars, 'scars')
  validateRng(s.rng, 'rng')
  validateWorkshopLog(s.workshopLog, 'workshopLog')
  validateLandLog(s.landLog, 'landLog')

  // Sanity checks
  assert(s.cash <= 100000, 'cash unreasonably high')
  assert(s.recognition <= 10000, 'recognition unreasonably high')
}
