/**
 * The fleet (§5.6.3).
 *
 * Owns the `fleet` stream. The fleet is the other boats in the canal: it is
 * what makes a calm day cheap and a rough day lucrative, and it is the moral
 * counterweight of §5.5.3 — the player's catch is one boat's catch, and prices
 * are set by forty.
 *
 * The fleet is simulated as N boats with a risk threshold spread between 2 and
 * 7. That population is a function of the era and nothing else, so it is built
 * deterministically; only the per-day noise is random.
 */
import { FLEET, REPUTATION, fleetSize } from '../balance.js'
import type { Rng } from '../rng.js'
import type { BankGroup, EraId, FleetSignal } from '../types.js'
import { cardOf, type WeatherCard } from './weather.js'

/** §5.6.3: the coefficients live in balance.json; these are the accessors. */
export const FLEET_SIZE = FLEET.size as unknown as Record<EraId, number>
export const THRESHOLD_MIN = FLEET.thresholdMin
export const THRESHOLD_MAX = FLEET.thresholdMax
export const WEATHER_QUALITY_CLAMP = FLEET.weatherQuality
export const SUPPLY_CLAMP = FLEET.supplyClamp
export const NOISE_RANGE = FLEET.noise

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * The risk thresholds of the whole fleet, uniformly spread over [2, 7].
 *
 * Built rather than rolled, and that is deliberate: the fleet is the same
 * population every day, so its response to a given weather is the same every
 * day. Only `fleetCatch`'s noise varies. A fleet whose thresholds moved per day
 * would make the supply curve unreadable and no balance target measurable.
 */
export function riskThresholds(era: EraId): number[] {
  const n = fleetSize(era)
  const span = THRESHOLD_MAX - THRESHOLD_MIN
  return Array.from({ length: n }, (_, i) =>
    n === 1 ? THRESHOLD_MIN : THRESHOLD_MIN + (span * i) / (n - 1),
  )
}

/**
 * T3: the tension sum of the TRUE top 3 weather cards (§5.6.3 step 1).
 *
 * The fleet reads the sky better than the forecast does, so this uses the
 * hidden card too. A player who has `read_the_bora` sees all three and can
 * anticipate the signal; one who does not only sees two and reads the words.
 */
export function trueTopTension(top3: string[]): number {
  let total = 0
  for (const id of top3.slice(0, 3)) {
    const card: WeatherCard | undefined = cardOf(id)
    total += card.tension
  }
  return total
}

/** §5.6.3 step 2: the share of boats whose threshold is at least T3. */
export function fleetOutRatio(era: EraId, t3: number): number {
  const thresholds = riskThresholds(era)
  if (thresholds.length === 0) return 0
  let going = 0
  for (const t of thresholds) if (t >= t3) going++
  return going / thresholds.length
}

/** The four phrases of §5.6.3 step 2, verbatim. */
export function signalFor(ratio: number): FleetSignal {
  const text =
    ratio >= 0.8
      ? 'The whole canal is rigging sails.'
      : ratio >= 0.5
        ? 'Most boats are going out.'
        : ratio >= 0.2
          ? 'Only the bold are going out.'
          : 'The old men are staying at the osteria.'
  return { ratio, text }
}

/** §5.6.3 step 3. */
export function weatherQuality(topCards: string[]): number {
  const six = topCards.slice(0, 6)
  if (six.length === 0) return 1
  let total = 0
  for (const id of six) total += cardOf(id).tension
  const avg = total / six.length
  return clamp(
    1 - avg / FLEET.weatherQuality.divisor,
    FLEET.weatherQuality.clampMin,
    FLEET.weatherQuality.clampMax,
  )
}

export interface FleetDay {
  signal: FleetSignal
  weatherQuality: number
  /** Per bank group: how much the fleet is landing, relative to a quiet day. */
  fleetCatch: Record<string, number>
  /** Per bank group: the supply multiplier the market will use (§5.6.1). */
  supply: Record<string, number>
}

/**
 * The fleet's whole day, from the day's deck and the `fleet` stream.
 *
 * `supply` is the output the rest of the game cares about; it is what makes
 * "a calm day when everyone goes out, prices drop" true without anybody having
 * to remember to implement that sentence somewhere else.
 */
export function simulateFleet(input: {
  era: EraId
  dayDeck: string[]
  banks: Record<BankGroup, number>
  rng: Rng
}): FleetDay {
  const t3 = trueTopTension(input.dayDeck)
  const ratio = fleetOutRatio(input.era, t3)
  const quality = weatherQuality(input.dayDeck)

  const groups: BankGroup[] = ['coastal', 'pelagic', 'offshore']
  const fleetCatch: Record<string, number> = {}
  const supply: Record<string, number> = {}

  for (const group of groups) {
    const health = input.banks[group] ?? 0
    const noise = input.rng.range(NOISE_RANGE.min, NOISE_RANGE.max)
    const landed = ratio * quality * (0.3 + health / 100) * noise
    fleetCatch[group] = landed
    supply[group] = clamp(
      FLEET.supplyBase - FLEET.supplyPerCatch * landed,
      SUPPLY_CLAMP.min,
      SUPPLY_CLAMP.max,
    )
  }

  return { signal: signalFor(ratio), weatherQuality: quality, fleetCatch, supply }
}

/**
 * The escort check of §5.2.4.3.
 *
 * Chance = fleetOutRatio x (0.5 + fleetRep/200) x (0.5 + recognition/200),
 * and always true when pair fishing because Tonino is right there.
 *
 * This is the one place the fleet stream decides something that happens to the
 * player, so it lives here rather than in the storm code, and it takes the
 * roll from the caller so the stream is explicit.
 */
export function escortChance(input: {
  ratio: number
  fleetRep: number
  recognition: number
  paired: boolean
}): number {
  if (input.paired) return 1
  // §5.14's distrusted column: "No escorts". The scaling below already makes an
  // escort unlikely at 30 and impossible at 0, but "unlikely" is not the rule —
  // a fleet that mocks the practice does not put a second hull beside a boat it
  // is mocking, and a continuous curve cannot say that. It was harmless while
  // reputation could not move; now it can, and this is where the floor bites.
  if (input.fleetRep <= REPUTATION.distrustedFloor) return 0
  return clamp(
    input.ratio *
      (FLEET.escort.base + input.fleetRep / FLEET.escort.repDivisor) *
      (FLEET.escort.base + input.recognition / FLEET.escort.recognitionDivisor),
    0,
    1,
  )
}
