/**
 * Rules content validation — part of `npm run content:check`.
 *
 * §13.6 makes content validation a build-time gate. The art half lives in
 * tools/art/validate.ts; this is the rules half. It reads two kinds of file and
 * they are deliberately different:
 *
 *   content/rules/*.json   IDENTITY — which cards and species exist
 *   balance.json           COEFFICIENTS — how they behave, per §14.4
 *
 * Every check here exists because getting it wrong is silent. A season deck
 * that sums to 29 instead of 30 does not throw: it just makes that season 3%
 * gentler forever, and the §14.4 targets are then measured against a deck
 * nobody remembers changing. The same is true of an ascending band table, which
 * silently applies the wrong rule to every value in it.
 *
 *   npx tsx tools/rules/validate-rules.ts
 *   npx tsx tools/rules/validate-rules.ts --strict
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { ERA_TABLES, ERA_TARGETS } from './targets.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

const errors: string[] = []
const warnings: string[] = []
const strict = process.argv.includes('--strict')

const fail = (m: string): void => void errors.push(m)
const warn = (m: string): void => void warnings.push(m)

function read<T>(...parts: string[]): T {
  return JSON.parse(readFileSync(join(ROOT, ...parts), 'utf8')) as T
}
function readRules<T>(name: string): T {
  return read<T>('content', 'rules', name)
}

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const
type Season = (typeof SEASONS)[number]
const ERAS = ['prologue', 'e1', 'e2', 'e3', 'e4', 'epilogue'] as const
const COMPONENTS = ['hull', 'rigging', 'sails', 'paint', 'gear', 'engine'] as const
const WINDS = ['maestrale', 'scirocco', 'bora', 'garbino', 'calm'] as const

// ---------------------------------------------------------------------------

interface WeatherFile {
  cards: Record<
    string,
    { wind: string | null; strength: number | null; tension: number; [k: string]: unknown }
  >
  seasonDecks: Record<Season, Record<string, number>>
}

interface SpeciesFile {
  species: Record<
    string,
    {
      zones: string[]
      eras: string[]
      bank: string
      baseValue: number
      weight: Record<string, number>
      bestSeasons: Season[]
    }
  >
}

interface ZonesFile {
  zones: Record<
    string,
    { distance: number; drawPerHaul: number; banks: string[]; bed?: boolean; era?: string }
  >
}

interface BalanceFile {
  season: { daysPerSeason: number; winterDays: number; seasons: string[]; epochYear: number }
  eras: {
    order: string[]
    [era: string]:
      | { label: string; startYear: number; years: number; chapterYears?: number[]; next?: string }
      | string[]
  }
  era2: { prejudice: { fleetRepCap: number; seasonsAtCapToLift: number; promise: string } }
  day: {
    blocksPerDay: number
    dayDeckSize: number
    forecastTop: number
    forecastRevealed: number
    tensionFloor: number
  }
  storm: {
    triggerTension: number
    squallTension: number
    postStormTension: number
    damageBase: number
    damagePerStrength: number
    scarThreshold: number
    profiles: Record<string, Record<string, number | string>>
  }
  travel: {
    calmProgress: number
    out: Record<string, number>
    back: Record<string, number>
    sailsPenalty: Array<{ minCondition: number; perUnits: number }>
    canSailMinCondition: number
  }
  catch: {
    seasonWeight: { inSeason: number; outOfSeason: number }
    seasonPrice: { inSeason: number; outOfSeason: number }
    healthFloor: number
    sizeTables: Array<Record<string, number>>
    sizeValueMultiplier: Record<string, number>
    specialCards: Record<string, { chance: number; eras?: string[] }>
    lowHealthBonus: number
    lowHealthThreshold: number
    gearDrawPenalty: Array<{ minCondition: number; delta: number }>
  }
  zones: {
    holdCapacity: Record<string, { fish: number; dredge: number }>
    hullHoldPenalty: Array<{ minCondition: number; hold: number; leakChance: number }>
    pair: { sharedHold: number; valueShare: number; stormDamageMultiplier: number }
    weightByDistance: Record<string, number>
  }
  stamina: { poolBase: number; poolPerCrew: number }
  fleet: {
    size: Record<string, number>
    thresholdMin: number
    thresholdMax: number
    supplyClamp: { min: number; max: number }
  }
  bank: { fleetPressure: Record<string, number> }
  boat: { hiWeights: Record<string, number> }
  market: {
    demand: Record<string, Record<string, number>>
    freshness: Record<string, Record<string, number>>
  }
  economy: { livingPerSeason: Record<string, number> }
  tourism: {
    fareCoins: Record<string, number>
    ridesPerDay: number
    slateStride: number
    ridesToLearnTales: number
  }
  era1: {
    cash: number
    notes: { count: number; amount: number; creditor: string; firstDue: string }
  }
  targets: {
    sortieLength: {
      blocksMin: number
      blocksMax: number
      haulsMin: number
      haulsMax: number
      minRate: number
      scope: string[]
    }
    era1?: Record<string, { min?: number; max?: number }>
    era2?: Record<string, { min?: number; max?: number }>
    era3?: Record<string, { min?: number; max?: number }>
  }
  limits: { maxSeaBlocks: number }
  squero: { repairToThreshold: number; replaceThreshold: number }
}

const weather = readRules<WeatherFile>('weather.json')
const speciesFile = readRules<SpeciesFile>('species.json')
const zonesFile = readRules<ZonesFile>('zones.json')
const knowledgeFile = readRules<{ cards: Record<string, unknown> }>('knowledge.json')
const passengersFile = readRules<{ passengers: Record<string, unknown> }>('passengers.json')
const logbookFile = readRules<{ templates: Record<string, unknown> }>('logbook.json')
const bal = read<BalanceFile>('balance.json')

/**
 * Assert a banded table descends. Every "condition X means Y" table in the
 * guide is read by scanning for the first row the value clears, so an ascending
 * table applies the wrong rule to every value and nothing complains.
 */
function checkBands<T extends { minCondition: number }>(label: string, table: T[]): void {
  for (let i = 1; i < table.length; i++) {
    if (table[i]!.minCondition >= table[i - 1]!.minCondition) {
      fail(
        `${label}: bands must descend, but ${table[i]!.minCondition} follows ${table[i - 1]!.minCondition}`,
      )
    }
  }
  if (table.length > 0 && table[0]!.minCondition !== 70 && label.includes('hullHoldPenalty')) {
    warn(`${label}: top band starts at ${table[0]!.minCondition}, §5.3.5 breaks at 70`)
  }
}

// --- weather identity (§5.2.1) ---------------------------------------------

for (const [id, card] of Object.entries(weather.cards)) {
  if (card.wind !== null) {
    if (!(WINDS as readonly string[]).includes(card.wind)) {
      fail(`weather card "${id}": unknown wind "${card.wind}"`)
    }
    if (card.strength === null) {
      fail(`weather card "${id}": has a wind but no strength`)
    } else if (card.strength < 0 || card.strength > 3) {
      fail(`weather card "${id}": strength ${card.strength} outside 0-3`)
    }
  } else if (card.strength !== null) {
    fail(`weather card "${id}": has a strength but no wind, so it cannot set the prevailing wind`)
  }
  if (!Number.isInteger(card.tension)) fail(`weather card "${id}": tension must be an integer`)
}

if (Object.keys(weather.cards).length !== 15) {
  fail(`weather: ${Object.keys(weather.cards).length} cards, §5.2.1 lists 15`)
}

// --- season decks (§5.2.2) -------------------------------------------------

const EXPECTED_TENSION: Record<Season, number> = {
  spring: 0.6,
  summer: 0.3,
  autumn: 1.17,
  winter: 1.3,
}

for (const season of SEASONS) {
  const deck = weather.seasonDecks[season]
  if (!deck) {
    fail(`season deck "${season}" is missing`)
    continue
  }
  const total = Object.values(deck).reduce((a, b) => a + b, 0)
  if (total !== 30) fail(`season deck "${season}": ${total} cards, §5.2.2 specifies 30`)

  for (const [id, count] of Object.entries(deck)) {
    if (!weather.cards[id]) fail(`season deck "${season}" references unknown card "${id}"`)
    if (!Number.isInteger(count) || count < 0) {
      fail(`season deck "${season}/${id}": count ${count} is not a non-negative integer`)
    }
  }

  // The guide quotes an expected tension per card. A drifted table still sums to
  // 30 and still passes every structural check, so this is the only thing
  // standing between a typo and three months of unexplained difficulty.
  let sum = 0
  for (const [id, count] of Object.entries(deck)) {
    sum += (weather.cards[id]?.tension ?? 0) * count
  }
  const actual = total > 0 ? sum / total : 0
  if (Math.abs(actual - EXPECTED_TENSION[season]) > 0.08) {
    fail(
      `season deck "${season}": mean tension ${actual.toFixed(3)}, §5.2.2 says ≈${EXPECTED_TENSION[season]}`,
    )
  }
}

// --- balance: storm (§5.2.4) -----------------------------------------------

for (const [wind, profile] of Object.entries(bal.storm.profiles)) {
  const resolved = Object.values(profile).reduce<number>(
    (sum, share) => sum + (typeof share === 'number' ? share : share === 'ifHauling' ? 0.3 : 0),
    0,
  )
  if (Math.abs(resolved - 1) > 1e-6) {
    fail(`storm profile "${wind}": shares sum to ${resolved.toFixed(3)}, not 1`)
  }
  for (const component of Object.keys(profile)) {
    if (!(COMPONENTS as readonly string[]).includes(component)) {
      fail(`storm profile "${wind}": unknown component "${component}"`)
    }
  }
  if (!(WINDS as readonly string[]).includes(wind)) {
    fail(`storm profile "${wind}": not a wind the travel table knows`)
  }
}

if (bal.storm.postStormTension >= bal.storm.triggerTension) {
  fail(
    `storm: post-storm tension ${bal.storm.postStormTension} is not below the trigger ${bal.storm.triggerTension}, so every storm repeats`,
  )
}
if (bal.storm.squallTension >= bal.storm.triggerTension) {
  fail(`storm: squall threshold ${bal.storm.squallTension} >= trigger ${bal.storm.triggerTension}`)
}
if (bal.storm.scarThreshold <= 0) fail('storm: scarThreshold must be positive')

// --- balance: travel (§5.3.3) ----------------------------------------------

for (const direction of ['out', 'back'] as const) {
  const table = bal.travel[direction]
  for (const wind of WINDS) {
    if (typeof table[wind] !== 'number') fail(`travel ${direction}: no cost for "${wind}"`)
    else if (table[wind]! < 1) {
      fail(`travel ${direction}/${wind}: ${table[wind]} blocks, minimum is 1`)
    }
  }
}
checkBands('travel.sailsPenalty', bal.travel.sailsPenalty)

/**
 * The M1 finding, written as a check. With 8 blocks a day and bora costing 2
 * blocks per unit outbound, a 3-unit zone is arithmetically impossible to
 * complete and come back from on any bora day. The zone distances are content,
 * so this compares them against the travel table and the day length rather than
 * hard-coding either.
 */
for (const [zid, zone] of Object.entries(zonesFile.zones)) {
  const worstOut = Math.max(...Object.values(bal.travel.out))
  const worstBack = Math.max(...Object.values(bal.travel.back))
  const roundTrip = zone.distance * (worstOut + worstBack)
  if (roundTrip > bal.day.blocksPerDay) {
    warn(
      `zone "${zid}": ${zone.distance} units at the worst wind needs ${roundTrip} blocks of a ${bal.day.blocksPerDay}-block day, so it cannot be completed on rough days`,
    )
  }
}

// --- balance: catch (§5.4) -------------------------------------------------

for (const [id, card] of Object.entries(bal.catch.specialCards)) {
  if (card.chance <= 0 || card.chance >= 1) {
    fail(`special card "${id}": chance ${card.chance}, must be strictly between 0 and 1`)
  }
  for (const era of card.eras ?? []) {
    if (!(ERAS as readonly string[]).includes(era))
      fail(`special card "${id}": unknown era "${era}"`)
  }
}

let previous = Infinity
for (const table of bal.catch.sizeTables) {
  if (table.minHealth! >= previous) {
    fail(`size table: bands must descend, ${table.minHealth} follows ${previous}`)
  }
  previous = table.minHealth!
  const sum = table.S! + table.M! + table.L!
  if (Math.abs(sum - 100) > 1e-6) fail(`size table at health ${table.minHealth}: S+M+L = ${sum}`)
}
if (previous !== 0) fail(`size table: lowest band starts at ${previous}, so health 0 has no row`)

for (const [size, mult] of Object.entries(bal.catch.sizeValueMultiplier)) {
  if (!['S', 'M', 'L'].includes(size)) fail(`size multiplier for unknown size "${size}"`)
  if (mult <= 0) fail(`size multiplier "${size}": ${mult} is not positive`)
}
checkBands('catch.gearDrawPenalty', bal.catch.gearDrawPenalty)

if (bal.catch.healthFloor <= 0) {
  fail('catch.healthFloor must be positive, or a collapsed bank vanishes entirely')
}

// --- balance: zones and stamina -------------------------------------------

for (const era of ERAS) {
  const cap = bal.zones.holdCapacity[era]
  if (!cap) fail(`hold capacity missing for era "${era}"`)
  else if (cap.fish < 1 || cap.dredge < 1) fail(`hold capacity for "${era}" is not positive`)
  if (!bal.fleet.size[era]) fail(`fleet size missing for era "${era}"`)
  if (!bal.bank.fleetPressure[era]) fail(`fleet pressure missing for era "${era}"`)
  if (!bal.economy.livingPerSeason[era]) fail(`living cost missing for era "${era}"`)
  if (bal.tourism.fareCoins[era] === undefined) {
    fail(`tourist ride fare missing for era "${era}"`)
  }
  if (!bal.market.demand[era]) fail(`market demand missing for era "${era}"`)
}

// --- balance: the tourist quay (§5.17) -------------------------------------
//
// The desk's door is `fareCoins`: a row of 0 is an era nobody charters a boat
// in, so a missing row is not a cheap era but a silent fallback to 0 (or, worse,
// to a `?? e2` in the reader) and the coverage check above is what keeps the
// era table whole.
if (bal.tourism.ridesPerDay < 1) fail('tourism.ridesPerDay: a quay that offers nobody a ride')
if (bal.tourism.ridesToLearnTales < 1) {
  fail('tourism.ridesToLearnTales: Tourist Tales could never be earned')
}

const passengerCount = Object.keys(passengersFile.passengers).length
if (bal.tourism.ridesPerDay > passengerCount) {
  fail(
    `tourism.ridesPerDay: ${bal.tourism.ridesPerDay} rides a day from a deck of ${passengerCount} cards`,
  )
}
// The slate walks the deck with a fixed stride, so a stride that shares a
// factor with the deck size visits only part of it: with 10 cards, a stride of 2
// or 5 would meet 5 or 2 of them forever.
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
if (gcd(bal.tourism.slateStride, passengerCount) !== 1) {
  fail(
    `tourism.slateStride: ${bal.tourism.slateStride} shares a factor with ${passengerCount} cards, so the slate never reaches the whole deck`,
  )
}
checkBands('zones.hullHoldPenalty', bal.zones.hullHoldPenalty)

if (bal.stamina.poolBase <= 0) fail('stamina.poolBase must be positive')
if (bal.fleet.thresholdMax <= bal.fleet.thresholdMin) {
  fail('fleet: thresholdMax must exceed thresholdMin')
}
if (bal.fleet.supplyClamp.min >= bal.fleet.supplyClamp.max) {
  fail('fleet: supplyClamp min >= max')
}

// --- identity: zones (§5.3.2) ----------------------------------------------

for (const [id, zone] of Object.entries(zonesFile.zones)) {
  if (zone.distance < 1) fail(`zone "${id}": distance ${zone.distance}, minimum is 1`)
  if (zone.drawPerHaul < 1) fail(`zone "${id}": drawPerHaul ${zone.drawPerHaul}, minimum is 1`)
  if (zone.banks.length === 0) fail(`zone "${id}": no bank groups`)
  if (zone.bed && !zone.era) fail(`zone "${id}": a clam bed must name the era it opens in`)
  if (zone.era && !(ERAS as readonly string[]).includes(zone.era)) {
    fail(`zone "${id}": unknown era "${zone.era}"`)
  }
}

// --- identity: species (§5.4) ----------------------------------------------

const zoneIds = new Set(Object.keys(zonesFile.zones))
for (const [id, s] of Object.entries(speciesFile.species)) {
  if (s.zones.length === 0) fail(`species "${id}": no zones`)
  for (const z of s.zones) if (!zoneIds.has(z)) fail(`species "${id}": unknown zone "${z}"`)
  for (const era of s.eras) {
    if (!(ERAS as readonly string[]).includes(era)) fail(`species "${id}": unknown era "${era}"`)
  }
  if (s.eras.length === 0) fail(`species "${id}": appears in no era, so it is unreachable`)
  if (s.baseValue <= 0) fail(`species "${id}": base value ${s.baseValue} is not positive`)
  if (s.bestSeasons.length === 0)
    fail(`species "${id}": no best seasons, so season weighting never applies`)

  // The deck reads the weight by zone, so a species listed in `zones` but
  // absent from `weight` can never be drawn and the omission is invisible.
  for (const z of s.zones) {
    const w = s.weight[z]
    if (w === undefined) {
      fail(
        `species "${id}": listed in zone "${z}" but has no weight there, so it can never be drawn`,
      )
    } else if (w <= 0) {
      fail(`species "${id}": weight ${w} in zone "${z}" makes it undrawable`)
    }
  }
  for (const z of Object.keys(s.weight)) {
    if (!s.zones.includes(z)) {
      fail(`species "${id}": has a weight in zone "${z}" but is not listed there`)
    }
  }
}

for (const zid of Object.keys(zonesFile.zones)) {
  const available = Object.entries(speciesFile.species).filter(
    ([, s]) => s.zones.includes(zid) && (s.weight[zid] ?? 0) > 0,
  )
  if (available.length === 0) {
    fail(`zone "${zid}": no drawable species, so a haul there produces nothing`)
  }
}

// --- identity: knowledge (§9.3) --------------------------------------------

if (Object.keys(knowledgeFile.cards).length !== 24) {
  fail(`knowledge: ${Object.keys(knowledgeFile.cards).length} cards, §9.3 lists 24`)
}

// --- identity: passengers (§9.5) -------------------------------------------

if (Object.keys(passengersFile.passengers).length !== 10) {
  fail(`passengers: ${Object.keys(passengersFile.passengers).length} cards, §9.5 lists 10`)
}

// --- identity: logbook (§9.7) ----------------------------------------------

if (Object.keys(logbookFile.templates).length < 20) {
  fail(
    `logbook: ${Object.keys(logbookFile.templates).length} templates found, expected at least 20`,
  )
}

// --- targets (§14.3) -------------------------------------------------------

const t = bal.targets.sortieLength
if (t.blocksMin >= t.blocksMax) fail('targets.sortieLength: blocksMin >= blocksMax')
if (t.haulsMin >= t.haulsMax) fail('targets.sortieLength: haulsMin >= haulsMax')
// §14.3 gives this row no percentage, so the share of sorties that must land in
// band is a decision and lives in the file. It has to be a rate: a `minRate` of
// 90 means 90%, and a band written as 90 would be read as 9000% and would pass
// everything, which is the same unfalsifiable verdict the harness used to hard-
// code for this target.
if (typeof t.minRate !== 'number' || t.minRate < 0 || t.minRate > 1) {
  fail(`targets.sortieLength.minRate: ${t.minRate} is not a share between 0 and 1`)
}
if (bal.day.blocksPerDay < t.blocksMax) {
  fail(
    `targets.sortieLength: wants up to ${t.blocksMax} blocks but a day only has ${bal.day.blocksPerDay}`,
  )
}

// §14.3's band is a sortie to `sotto_costa` and nothing else — `mezzo`
// averages 0.70 hauls and `largo` 0.00, because §5.3.3 charges the crossing in
// blocks and a day is eight of them — so the target is scoped to the water it
// describes. A scope naming a zone that does not exist would silently measure
// nothing, and an empty one would silently measure everything, which is the
// failure the scope was added to stop.
if (!Array.isArray(t.scope) || t.scope.length === 0) {
  fail('targets.sortieLength.scope: names no water, so the band would be judged over all of it')
} else {
  for (const zone of t.scope) {
    if (!zoneIds.has(zone)) {
      fail(`targets.sortieLength.scope: "${zone}" is not a zone in content/rules/zones.json`)
    }
  }
  if (t.scope.includes('largo')) {
    warn(
      'targets.sortieLength.scope includes "largo", which returns 0.00 hauls in every season: ' +
        'the band cannot be met there whatever the share',
    )
  }
}
// The unit of a band is declared in the era's target list, not guessed. Three
// Era I targets are rates and one is a difference in HI points out of 100, and a
// check that assumed "rate" for all four rejected the HI target's `min: 40` as
// out of range the moment it was transcribed — which is the check being wrong,
// not the number. Era III adds a third: §5.5.2's bank health, 0-100. Era IV's
// income row adds a fourth: a ratio, whose ceiling is nothing at all.
for (const [era, specs] of Object.entries(ERA_TARGETS)) {
  const units = new Map(specs.map((t) => [t.key, t.unit]))
  // `era` is the era's id and the table is `era<N>`, so the name has to be
  // translated rather than indexed: looking up `bal.targets[era]` with an id
  // finds nothing and validates nothing, which reads as a clean check.
  const tableName = ERA_TABLES[era] ?? era
  const table =
    (bal.targets as unknown as Record<string, Record<string, { min?: number; max?: number }>>)[
      tableName
    ] ?? {}
  for (const [key, b] of Object.entries(table).filter(([k]) => !k.startsWith('$'))) {
    const unit = units.get(key)
    if (!unit) {
      fail(
        `targets.${tableName}.${key}: declared here but not in ${era}'s target list, so no sweep judges it`,
      )
    }
    if (b.min !== undefined && b.max !== undefined && b.min >= b.max) {
      fail(`targets.${tableName}.${key}: min ${b.min} >= max ${b.max}, so no run could pass`)
    }
    for (const edge of ['min', 'max'] as const) {
      const v = b[edge]
      if (v === undefined) continue
      if (unit === 'rate' && (v < 0 || v > 1)) {
        fail(`targets.${tableName}.${key}.${edge}: ${v} is not a rate between 0 and 1`)
      }
      if (unit === 'points' && v < 0) {
        fail(`targets.${tableName}.${key}.${edge}: ${v} is a negative number of points`)
      }
      // §5.5.2's health is 0-100, and 0 is a collapsed ground rather than an
      // impossible one, so the floor is 0 and the ceiling is the scale.
      if (unit === 'health' && (v < 0 || v > 100)) {
        fail(`targets.${tableName}.${key}.${edge}: ${v} is not a health between 0 and 100`)
      }
      // A ratio of two boats' incomes has a floor and no ceiling. §14.3 wrote
      // the row as a rate and the game measured it above 1, so a ceiling of 1
      // would have failed the row the measurement produced.
      if (unit === 'ratio' && v < 0) {
        fail(`targets.${tableName}.${key}.${edge}: ${v} is a negative ratio of two incomes`)
      }
    }
  }
}

// §5.7.1's HI weights. §5.7.4 defines total HI as their weighted average, so
// they have to sum to 1 — and a set that summed to 1.1 or 0.9 would still
// produce a number that reads like a percentage.
const hiWeightSum = Object.values(bal.boat.hiWeights).reduce((a, c) => a + c, 0)
if (Math.abs(hiWeightSum - 1) > 1e-9) {
  fail(`boat.hiWeights sum to ${hiWeightSum}, not 1, so total HI is not out of 100`)
}

// --- the opening cambiali (§6.1) ------------------------------------------
//
// `targets.era1.cautiousPaysAllNotes` is a rate, and a rate needs a debt that a
// campaign can actually retire. Era I is 1948, 1952 and 1956 - three
// chapter-years, twelve settlements - and §6.1's notes fall one per season
// starting in Summer 1948. Past eleven, the last note comes due after the era
// ends and the rate is zero however hard the boat fishes, which is what a
// twelve-note sweep measured: 0% for all four bots. The target is not hard
// then, it is unreadable.
const ERA1_SEASONS = 12
const firstDueIndex = SEASONS.indexOf(bal.era1.notes.firstDue as (typeof SEASONS)[number])
if (firstDueIndex < 0) {
  fail(`era1.notes.firstDue: "${bal.era1.notes.firstDue}" is not a season`)
} else {
  const lastDue = firstDueIndex + bal.era1.notes.count - 1
  if (bal.era1.notes.count < 1) fail('era1.notes.count must be at least one cambiale')
  if (lastDue >= ERA1_SEASONS) {
    fail(
      `era1.notes: ${bal.era1.notes.count} notes from ${bal.era1.notes.firstDue} 1948 come due past ` +
        `settlement ${lastDue + 1} of ${ERA1_SEASONS}, so targets.era1.cautiousPaysAllNotes can never be met`,
    )
  }
}

// §6, the era table. `order` and `next` are two statements about the same
// crossing and they are checked against each other here, because a table where
// they disagree has two answers to "what comes after Era I" and a handover that
// picks the wrong one is a campaign in an era the guide never described.
//
// An era's calendar span is its chapter-years (§6.1: 1948, 1952, 1956) first to
// last, with the years between them auto-simulated (§4.6). Two eras whose spans
// overlap would mean the handover landed inside the era it was supposed to
// leave, and a chapter-year list that is not ascending, does not start at
// `startYear`, or is shorter than `years` is a list the loop cannot walk.
for (const era of bal.eras.order) {
  const row = bal.eras[era] as {
    label: string
    startYear: number
    years: number
    chapterYears?: number[]
    next?: string
  }
  if (typeof row !== 'object' || row === null) {
    fail(`eras.${era}: declared in eras.order but has no row`)
    continue
  }
  if (row.years < 1) fail(`eras.${era}.years: ${row.years} — an era a campaign cannot play`)
  if (row.startYear < bal.season.epochYear) {
    fail(`eras.${era}.startYear: ${row.startYear} is before the epoch year ${bal.season.epochYear}`)
  }
  const chapterYears = row.chapterYears ?? [row.startYear]
  if (chapterYears.length !== row.years) {
    fail(
      `eras.${era}.chapterYears: ${chapterYears.length} years for eras.${era}.years = ${row.years}; ` +
        `every chapter-year the era plays has to be named`,
    )
  }
  if (chapterYears[0] !== row.startYear) {
    fail(
      `eras.${era}.chapterYears: starts in ${chapterYears[0]} but eras.${era}.startYear is ` +
        `${row.startYear}; the era opens in its first chapter-year`,
    )
  }
  chapterYears.forEach((year, i) => {
    if (year < bal.season.epochYear) {
      fail(
        `eras.${era}.chapterYears[${i}]: ${year} is before the epoch year ${bal.season.epochYear}`,
      )
    }
    if (i > 0 && year <= chapterYears[i - 1]!) {
      fail(
        `eras.${era}.chapterYears: ${year} does not follow ${chapterYears[i - 1]!}; ` +
          `the list is the calendar's order and a year-scoped event reads it in that order`,
      )
    }
  })
  const at = bal.eras.order.indexOf(era)
  const following = bal.eras.order[at + 1]
  if (at === bal.eras.order.length - 1) {
    if (row.next !== undefined && bal.eras[row.next as string] === undefined) {
      fail(`eras.${era}.next: "${row.next}" has no row in the era table`)
    }
  } else if (row.next !== following) {
    fail(
      `eras.${era}.next: "${row.next}" but eras.order puts ${following} after ${era}; ` +
        `the handover would cross to an era the table does not reach`,
    )
  } else {
    const nextRow = bal.eras[following as string] as { startYear: number; years: number }
    const last = chapterYears[chapterYears.length - 1]!
    if (last >= nextRow.startYear) {
      fail(
        `eras.${era}: its last chapter-year is ${last}, which is inside ${following} ` +
          `(${nextRow.startYear}); the two eras overlap on the calendar`,
      )
    }
  }
}

// §6.2's prejudice cap, and the promise it belongs to. A cap of 0 would clamp
// every family to nothing and a count of 0 seasons would lift it on the first
// settlement, which is the same as not having a cap: both are numbers that
// read as a rule and decide nothing.
if (bal.era2.prejudice.fleetRepCap < 1) {
  fail(
    `era2.prejudice.fleetRepCap: ${bal.era2.prejudice.fleetRepCap} clamps the fleet's opinion to nothing`,
  )
}
if (bal.era2.prejudice.seasonsAtCapToLift < 1) {
  fail(
    `era2.prejudice.seasonsAtCapToLift: ${bal.era2.prejudice.seasonsAtCapToLift} lifts the cap at the first settlement`,
  )
}
if (!bal.era2.prejudice.promise)
  fail('era2.prejudice.promise: §6.2 keeps the cap until this promise is kept')

// --- balance ranges (§14.4) ------------------------------------------------
//
// Every tunable that the guide marks [TUNE], or that a campaign proved is
// sensitive, gets a range here. A number outside its range is a mistake in the
// edit, not a design decision, and the mistake is one nobody notices until a
// hundred seeds have been spent on it.

const RANGES: Array<[string, number | undefined, number, number]> = [
  ['day.blocksPerDay', bal.day.blocksPerDay, 4, 16],
  ['day.forecastRevealed', bal.day.forecastRevealed, 1, bal.day.forecastTop],
  ['storm.triggerTension', bal.storm.triggerTension, 6, 16],
  ['storm.squallTension', bal.storm.squallTension, 3, bal.storm.triggerTension],
  ['storm.scarThreshold', bal.storm.scarThreshold, 1, 30],
  ['travel.canSailMinCondition', bal.travel.canSailMinCondition, 1, 90],
  ['stamina.poolBase', bal.stamina.poolBase, 0, 20],
  ['stamina.poolPerCrew', bal.stamina.poolPerCrew, 0, 10],
  ['fleet.thresholdMin', bal.fleet.thresholdMin, 0, 20],
  ['fleet.thresholdMax', bal.fleet.thresholdMax, bal.fleet.thresholdMin + 1, 30],
  ['bank.fleetPressure.prologue', bal.bank.fleetPressure.prologue, 0, 30],
  ['bank.fleetPressure.e1', bal.bank.fleetPressure.e1, 0, 30],
  ['zones.pair.sharedHold', bal.zones.pair.sharedHold, 10, 60],
  ['zones.pair.valueShare', bal.zones.pair.valueShare, 0.1, 1],
  ['zones.pair.stormDamageMultiplier', bal.zones.pair.stormDamageMultiplier, 0.1, 1],
  // The yard mends ONE component per visit back to this level, and it is the
  // whole of the repair output a season. It is also a knife edge: at 60 the
  // boat is too rotten and `cautiousPaysAllNotes` falls to 64.5% and greedy
  // sinks 63.5%; at 80 the boat is sound enough that greedy stops sinking
  // (10%) and both fail. 70 is the only value in the sweep where they pass, and
  // the band around it is 10 points wide because the number is that sensitive.
  // The golden test in campaign.test.ts catches the move; this catches the
  // attempt before anyone spends a 10,000-seed run on it.
  ['squero.repairToThreshold', bal.squero.repairToThreshold, 65, 75],
  ['squero.replaceThreshold', bal.squero.replaceThreshold, 1, 40],
]
for (const [name, value, min, max] of RANGES) {
  if (value === undefined) {
    fail(`balance ${name}: missing`)
  } else if (value < min || value > max) {
    fail(`balance ${name}: ${value} outside [${min}, ${max}]`)
  }
}

// A proportion has to be a proportion, and a share of a whole has to leave the
// whole intact. These are the two shapes a hand edit gets wrong most easily.
const shareOf = (name: string, v: number, hi = 1): void => {
  if (v < 0 || v > hi) fail(`balance ${name}: ${v} outside [0, ${hi}]`)
}
shareOf('zones.pair.valueShare', bal.zones.pair.valueShare)
shareOf('zones.pair.stormDamageMultiplier', bal.zones.pair.stormDamageMultiplier)
shareOf('catch.healthFloor', bal.catch.healthFloor, 1)

// weightByDistance is a multiplier on a transcribed weight, so it can only ever
// scale a zone up. A value under 1 would quietly make the far ground worse
// than the transcription said, which is the inversion the campaign measured.
for (const [distance, weight] of Object.entries(bal.zones.weightByDistance)) {
  if (weight < 1) {
    fail(
      `balance zones.weightByDistance["${distance}"]: ${weight} < 1, which would make a further zone worth less than the transcription has it`,
    )
  }
  if (distance !== '1' && weight < (bal.zones.weightByDistance['1'] as number)) {
    fail(
      `balance zones.weightByDistance: distance ${distance} (${weight}) is worth less than distance 1, so the gradient points the wrong way`,
    )
  }
}

// §5.10's partner has to be worth more than a solo day's far water, or the rule
// is a tax. Measured at 0.5 it was a tie that cost twice the nights ashore.
if (bal.zones.pair.valueShare < 0.6) {
  warn(
    `zones.pair.valueShare: ${bal.zones.pair.valueShare} leaves a pair day close to break-even; §5.10 was measured as a net loss below 0.6`,
  )
}

// The shared hold only means something if it is bigger than a solo one.
for (const [era, caps] of Object.entries(bal.zones.holdCapacity)) {
  if (bal.zones.pair.sharedHold <= caps.fish) {
    warn(
      `zones.pair.sharedHold: ${bal.zones.pair.sharedHold} is not above the ${era} hold of ${caps.fish}`,
    )
  }
}

// --- report -----------------------------------------------------------------

console.log('rules check:')
console.log(
  `  content: ${Object.keys(weather.cards).length} weather cards, ` +
    `${Object.keys(speciesFile.species).length} species, ${Object.keys(zonesFile.zones).length} zones, ` +
    `${Object.keys(knowledgeFile.cards).length} knowledge cards, ${Object.keys(passengersFile.passengers).length} passenger cards`,
)
for (const season of SEASONS) {
  const deck = weather.seasonDecks[season]
  if (!deck) continue
  let sum = 0
  for (const [id, count] of Object.entries(deck)) {
    sum += (weather.cards[id]?.tension ?? 0) * count
  }
  const total = Object.values(deck).reduce((a, b) => a + b, 0)
  console.log(
    `    ${season.padEnd(7)} ${String(total).padStart(2)} cards, mean tension ${(sum / Math.max(total, 1)).toFixed(2)}`,
  )
}
console.log(
  `  balance: day deck ${bal.day.dayDeckSize}, ${bal.day.blocksPerDay} blocks, ` +
    `storm at tension ${bal.storm.triggerTension}, scar at ${bal.storm.scarThreshold} damage`,
)
console.log(
  `  target: sortie length ${t.blocksMin}-${t.blocksMax} blocks, ${t.haulsMin}-${t.haulsMax} hauls ` +
    `on ${t.scope.join(', ')} at ${t.minRate} (M1 exit criterion)`,
)
console.log(
  `  era I: opens on ${bal.era1.cash} coins and ${bal.era1.notes.count} cambiali of ` +
    `${bal.era1.notes.amount} (${bal.era1.notes.count * bal.era1.notes.amount} total), ` +
    `retired by settlement ${firstDueIndex + bal.era1.notes.count} of ${ERA1_SEASONS}`,
)
console.log(
  `  eras: ${bal.eras.order
    .map((e) => {
      const row = bal.eras[e] as {
        startYear: number
        years: number
        chapterYears?: number[]
        next?: string
      }
      const chapters = row.chapterYears ?? [row.startYear]
      const span = chapters[chapters.length - 1]! - chapters[0]! + 1
      return `${e} ${chapters.join('/')}${span === chapters.length ? '' : ` (${span}y)`}${row.next ? ` -> ${row.next}` : ''}`
    })
    .join(', ')}` +
    `   fleet cap ${bal.era2.prejudice.fleetRepCap} for ${bal.era2.prejudice.seasonsAtCapToLift} seasons`,
)

if (warnings.length) {
  console.log(`\n${warnings.length} warning(s):`)
  for (const w of warnings) console.log(`  ! ${w}`)
}

if (errors.length) {
  console.error(`\n${errors.length} error(s):`)
  for (const e of errors) console.error(`  x ${e}`)
  process.exitCode = 1
} else if (strict && warnings.length) {
  console.error('\n--strict: warnings treated as errors')
  process.exitCode = 1
} else {
  console.log('\nok')
}
