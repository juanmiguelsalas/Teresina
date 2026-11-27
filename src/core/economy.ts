import {
  BALANCE,
  BANK,
  BOAT,
  ECONOMY,
  ENGINE,
  RECOGNITION,
  REPUTATION,
  clamp,
  fleetPressure,
  livingCost,
  wearPerSeasonIdle,
} from './balance.js'
import { netCost, squeroCreditAvailable } from './squero.js'
import type {
  Cambiale,
  ComponentId,
  EmittedEvent,
  EraId,
  GameState,
  Season,
  SeizureLoss,
} from './types.js'

export interface SettlementReport {
  steps: SettlementLine[]
  livingPaid: number
  notesPaid: number
  interestCharged: number
  paidAllNotes: boolean
  outstandingNotes: number
  overdueNotes: number
  seized: boolean
  bankAfter: Record<string, number>
  net: number
  fleet: FleetStanding
  fleetRepAfter: number
  pescheriaRepAfter: number
  villageRepAfter: number
  capitaneriaRepAfter: number
  hoteliersRepAfter: number
  squero: YardStanding
  pescheria: CounterStanding
  village: VillageStanding
  capitaneria: PortStanding
  hoteliers: PortStanding
}

export interface SettlementLine {
  step: string
  amount: number
  detail?: string
}

export interface TakeLoanInput {
  creditor: string
  amount: number
  dueInSeasons: number
  interestPerSeason: number
  bill?: boolean
  instalmentSeasons?: number
}

function nextNoteId(state: GameState): string {
  let max = 0
  for (const note of state.notes) {
    const n = Number.parseInt(note.id.replace(/^cambiale_/, ''), 10)
    if (Number.isFinite(n) && n > max) max = n
  }
  return `cambiale_${max + 1}`
}

export function takeLoan(state: GameState, input: TakeLoanInput): Cambiale | null {
  const limit = creditLimit(state, input.creditor)
  if (limit <= 0) return null
  if (input.amount > limit) return null
  if (state.cash >= input.amount) return null
  return writeNote(state, input)
}

export function writeNote(state: GameState, input: TakeLoanInput): Cambiale {
  const note: Cambiale = {
    id: nextNoteId(state),
    creditor: input.creditor,
    amount: input.amount,
    issuedSeason: state.date.season,
    issuedYear: state.date.year,
    dueInSeasons: input.dueInSeasons,
    interestPerSeason: input.interestPerSeason,
    instalments: input.instalmentSeasons
      ? { seasons: input.instalmentSeasons, paid: 0 }
      : undefined,
    strikes: 0,
  }
  state.notes.push(note)
  if (input.bill !== true) state.cash += input.amount
  return note
}

export function seedBoatNotes(
  state: GameState,
  spec: { count: number; amount: number; creditor: string; firstDue?: Season },
): Cambiale[] {
  const first = spec.firstDue ?? 'summer'
  const firstIndex = state.date.year * SEASON_ORDER.length + SEASON_ORDER.indexOf(first)
  const made: Cambiale[] = []
  for (let i = 0; i < spec.count; i++) {
    const dueIndex = firstIndex + i
    const note: Cambiale = {
      id: nextNoteId(state),
      creditor: spec.creditor,
      amount: spec.amount,
      issuedSeason: state.date.season,
      issuedYear: state.date.year,
      dueInSeasons: 0,
      due: {
        season: SEASON_ORDER[dueIndex % SEASON_ORDER.length]!,
        year: Math.floor(dueIndex / SEASON_ORDER.length),
      },
      interestPerSeason: 0,
      strikes: 0,
    }
    made.push(note)
    state.notes.push(note)
  }
  return made
}

export function creditLimit(state: GameState, creditor: string): number {
  const c = ECONOMY.credit
  switch (creditor) {
    case 'pescheria':
      if (state.reputation.pescheria <= REPUTATION.distrustedFloor) return 0
      if (state.reputation.pescheria >= REPUTATION.respectedFloor) {
        return c.pescheria.respectedLimit
      }
      return c.pescheria.limit
    case 'squero':
      return Math.round(c.squero.limitBase + (state.reputation.squero / 2) * c.squero.limitPerRep)
    case 'partner':
      return state.partnership === undefined || state.era === 'e3' || state.era === 'e4'
        ? 0
        : c.partner.limit
    case 'bank': {
      if (state.era === 'e1' || state.era === 'prologue') return 0
      const dredgeLoan =
        (BALANCE.clamBeds?.conversion as { loanAmount?: number } | undefined)?.loanAmount ?? 0
      return state.era === 'e4' ? Math.max(c.bank.limitMin, dredgeLoan) : c.bank.limitMin
    }
    default:
      return 0
  }
}

export function noteIsDue(note: Cambiale, season: Season, year: number): boolean {
  if (note.instalments) {
    if (note.instalments.paid >= note.instalments.seasons) return false
    return seasonsBetween(note.issuedSeason, note.issuedYear, season, year) >= 0
  }
  if (note.due) {
    return seasonsBetween(note.due.season, note.due.year, season, year) >= 0
  }
  return seasonsBetween(note.issuedSeason, note.issuedYear, season, year) >= note.dueInSeasons
}

function instalmentDue(note: Cambiale): number {
  if (!note.instalments) return note.amount
  const left = note.instalments.seasons - note.instalments.paid
  return Math.round((note.amount / left) * 100) / 100
}

export function boatDebtDue(state: GameState, season: Season, year: number): number {
  let total = 0
  for (const note of state.notes) {
    if (note.creditor === 'family') continue
    if (noteIsDue(note, season, year) || note.strikes > 0) total += note.amount
  }
  return total
}

const SEASON_ORDER: Season[] = ['spring', 'summer', 'autumn', 'winter']

function isOverdue(note: Cambiale, season: Season, year: number): boolean {
  return note.strikes > 0 && noteIsDue(note, season, year)
}

export function seasonsBetween(from: Season, fromYear: number, to: Season, toYear: number): number {
  const seasonsPerYear = SEASON_ORDER.length
  const fromIndex = fromYear * seasonsPerYear + SEASON_ORDER.indexOf(from)
  const toIndex = toYear * seasonsPerYear + SEASON_ORDER.indexOf(to)
  return toIndex - fromIndex
}

export function advanceSeason(season: Season, year: number): { season: Season; year: number } {
  const next = SEASON_ORDER.indexOf(season) + 1
  if (next < SEASON_ORDER.length) return { season: SEASON_ORDER[next]!, year }
  return { season: 'spring', year: year + 1 }
}

export function settleSeason(
  state: GameState,
  previous: { season: Season; year: number },
  seizureLoss: SeizureLoss = 'heirloom',
): SettlementReport {
  const emitted: EmittedEvent[] = []
  const steps: SettlementLine[] = []
  const before = state.cash

  const living = livingCost(state.era)
  const livingPaid = Math.min(state.cash, living)
  state.cash -= livingPaid
  const livingShort = living - livingPaid
  steps.push({ step: 'living', amount: -living, detail: `paid ${livingPaid} of ${living}` })
  if (livingShort > 0) {
    addOverdue(state, 'family', livingShort, emitted)
  }

  let notesPaid = 0
  let overdueNotes = 0
  const due = state.notes.filter((n) => noteIsDue(n, previous.season, previous.year))
  for (const note of due) {
    const charge = instalmentDue(note)
    const payable = Math.min(state.cash, charge)
    state.cash -= payable
    notesPaid += payable
    note.amount -= payable
    const missed = charge - payable
    if (missed > 0.01 && (payable <= 0.01 || !note.instalments)) {
      note.strikes += 1
      overdueNotes += 1
      if (note.creditor === 'squero') {
        state.flags.squeroStrikes = Number(state.flags.squeroStrikes ?? 0) + 1
      }
      if (note.creditor === 'pescheria') {
        state.flags.pescheriaStrikes = Number(state.flags.pescheriaStrikes ?? 0) + 1
      }
      if (note.creditor === 'village') {
        state.flags.villageStrikes = Number(state.flags.villageStrikes ?? 0) + 1
      }
      emitted.push({ type: 'EVENT_FIRED', eventId: `note.missed.${note.creditor}` })
    } else if (missed > 0.01) {
      overdueNotes += 1
    } else if (note.creditor === 'squero' && charge > 0.01) {
      state.flags.squeroPaidNotes = Number(state.flags.squeroPaidNotes ?? 0) + 1
    } else if (note.creditor === 'pescheria' && charge > 0.01) {
      state.flags.pescheriaPaidNotes = Number(state.flags.pescheriaPaidNotes ?? 0) + 1
    }
    if (note.instalments && note.amount > 0.01 && missed <= 0.01) {
      note.instalments.paid += 1
    }
  }
  state.notes = state.notes.filter((n) => n.amount > 0.01)
  steps.push({ step: 'cambiali', amount: -notesPaid, detail: `${due.length} due` })

  steps.push({ step: 'hotel', amount: 0, detail: 'no contracts in Era I' })

  let interest = 0
  for (const note of state.notes) {
    if (!isOverdue(note, previous.season, previous.year)) continue
    const charge = note.amount * (ECONOMY.overdueInterestPerSeason ?? note.interestPerSeason)
    note.amount += charge
    interest += charge
  }
  steps.push({
    step: 'interest',
    amount: interest,
    detail: `${(ECONOMY.overdueInterestPerSeason * 100).toFixed(0)}% on overdue`,
  })

  const hauledOut = state.flags.winterHaulOut === true
  for (const [component, amount] of Object.entries(wearPerSeasonIdle())) {
    if (component === 'hull' && hauledOut && BOAT.winterHaulOutCountersIdleHull) continue
    if (amount === 0) continue
    state.boat.condition[component as ComponentId] = clamp(
      (state.boat.condition[component as ComponentId] ?? 100) + amount,
      0,
      100,
    )
  }
  steps.push({
    step: 'wear',
    amount: 0,
    detail: hauledOut ? 'hull spared: winter haul-out' : 'idle wear',
  })

  const bankAfter = updateBanks(state, previous.season)
  steps.push({ step: 'banks', amount: 0, detail: summarise(bankAfter) })

  for (const faction of Object.keys(state.reputation) as Array<keyof typeof state.reputation>) {
    const value = state.reputation[faction]
    state.reputation[faction] = value < 50 ? Math.min(50, value + 2) : Math.max(50, value - 2)
  }
  const standing = applyFleetStanding(state)
  const yard = applySqueroStanding(state)
  const counter = applyPescheriaStanding(state)
  const piazza = applyVillageStanding(state)
  const harbour = applyCapitaneriaStanding(state)
  const hotels = applyHoteliersStanding(state)
  const parts = [
    standing.delta === 0
      ? null
      : `fleet ${standing.delta > 0 ? '+' : ''}${standing.delta} (${standing.reason})`,
    yard.delta === 0 ? null : `squero ${yard.delta > 0 ? '+' : ''}${yard.delta} (${yard.reason})`,
    counter.delta === 0
      ? null
      : `pescheria ${counter.delta > 0 ? '+' : ''}${counter.delta} (${counter.reason})`,
    piazza.delta === 0
      ? null
      : `village ${piazza.delta > 0 ? '+' : ''}${piazza.delta} (${piazza.reason})`,
    harbour.delta === 0
      ? null
      : `capitaneria ${harbour.delta > 0 ? '+' : ''}${harbour.delta} (${harbour.reason})`,
    hotels.delta === 0
      ? null
      : `hoteliers ${hotels.delta > 0 ? '+' : ''}${hotels.delta} (${hotels.reason})`,
  ].filter(Boolean)
  steps.push({
    step: 'reputation',
    amount: 0,
    detail:
      parts.length === 0
        ? 'each faction 2 toward 50'
        : `each faction 2 toward 50; ${parts.join('; ')}`,
  })

  steps.push({ step: 'morale', amount: 0, detail: `morale ${state.family.morale}` })

  const forgotten = RECOGNITION.seasonDecay
  state.recognition = Math.max(0, state.recognition - forgotten)

  const seized = applySeizures(state, emitted, chooseSeizureLoss(state, seizureLoss))
  if (seized) steps.push({ step: 'seizure', amount: 0, detail: 'a creditor took something' })

  return {
    steps,
    livingPaid,
    notesPaid,
    interestCharged: interest,
    paidAllNotes: state.notes.length === 0,
    outstandingNotes: state.notes.length,
    overdueNotes,
    seized,
    bankAfter,
    net: state.cash - before,
    fleet: standing,
    fleetRepAfter: state.reputation.fleet,
    pescheriaRepAfter: state.reputation.pescheria,
    villageRepAfter: state.reputation.village,
    capitaneriaRepAfter: state.reputation.capitaneria,
    hoteliersRepAfter: state.reputation.hoteliers,
    squero: yard,
    pescheria: counter,
    village: piazza,
    capitaneria: harbour,
    hoteliers: hotels,
  }
}

function addOverdue(
  state: GameState,
  creditor: string,
  amount: number,
  emitted: EmittedEvent[],
): void {
  const existing = state.notes.find((n) => n.creditor === creditor && n.amount > 0)
  if (existing) {
    existing.amount += amount
    existing.strikes += 1
  } else {
    state.notes.push({
      id: nextNoteId(state),
      creditor,
      amount,
      issuedSeason: state.date.season,
      issuedYear: state.date.year,
      dueInSeasons: 0,
      interestPerSeason: ECONOMY.overdueInterestPerSeason,
      strikes: 1,
    })
  }
  emitted.push({ type: 'EVENT_FIRED', eventId: `overdue.${creditor}` })
}

export function chooseSeizureLoss(state: GameState, prefer: SeizureLoss = 'heirloom'): SeizureLoss {
  if (prefer === 'gear' && !canReplaceGear(state)) {
    return state.heirloom === undefined ? 'festival' : 'heirloom'
  }
  if (prefer === 'heirloom' && state.heirloom === undefined) return 'festival'
  return prefer
}

function canReplaceGear(state: GameState): boolean {
  const cost = netCost(state.era)
  if (state.cash >= cost) return true
  return squeroCreditAvailable(state) >= cost
}

function applySeizures(
  state: GameState,
  emitted: EmittedEvent[],
  loss: SeizureLoss = 'heirloom',
): boolean {
  let seized = false
  const byCreditor = new Map<string, number>()
  for (const note of state.notes) {
    byCreditor.set(note.creditor, Math.max(byCreditor.get(note.creditor) ?? 0, note.strikes))
  }
  for (const [creditor, strikes] of byCreditor) {
    if (strikes < ECONOMY.strikesBeforeSeizure) continue
    seized = true
    applySeizureLoss(state, loss)
    if (loss === 'festival') state.flags.festivalNextYear = false
    state.family.morale += ECONOMY.seizureMoraleCost
    state.reputation[creditor as keyof typeof state.reputation] = Math.max(
      0,
      (state.reputation[creditor as keyof typeof state.reputation] ?? 50) +
        ECONOMY.seizureCreditorRep,
    )
    for (const note of state.notes) {
      if (note.creditor !== creditor) continue
      note.strikes = 0
      if (creditor !== ENGINE.loanCreditor) note.amount = 0
    }
    emitted.push({ type: 'EVENT_FIRED', eventId: `seizure.${creditor}` })
  }
  return seized
}

function applySeizureLoss(state: GameState, loss: SeizureLoss): void {
  switch (loss) {
    case 'gear':
      state.boat.condition.gear = 0
      break
    case 'heirloom':
      state.heirloom = undefined
      break
    case 'festival':
      state.flags.festivalNextYear = false
      break
  }
}

export function updateBanks(state: GameState, season: Season): Record<string, number> {
  const pressure = fleetPressure(state.era)
  const practice =
    state.reputation.fleet >= BANK.practiceFleetRep &&
    releaseShareThisSeason(state) >= BANK.practiceReleaseShare
  const effectivePressure = practice ? pressure + BANK.practicePressureBonus : pressure

  state.flags.fleetSharedThisSeason = releaseShareThisSeason(state) >= BANK.practiceReleaseShare
  state.flags.fleetPracticeActiveSeason = practice

  const net = (state.flags.playerBankNet ?? {}) as Record<string, number>
  const out: Record<string, number> = {}

  for (const group of ['coastal', 'pelagic', 'offshore'] as const) {
    const before = state.banks[group]
    const natural =
      (season === 'winter' ? BANK.naturalWinter : BANK.naturalPerSeason) *
      (before < BANK.collapseThreshold ? BANK.collapseMultiplier : 1)
    const after = clamp(before + natural - effectivePressure + (net[group] ?? 0), 0, 100)
    state.banks[group] = after
    out[group] = after
  }
  delete state.flags.playerBankNet
  delete state.flags.smallReleased
  delete state.flags.smallKept
  return out
}

function releaseShareThisSeason(state: GameState): number {
  const released = Number(state.flags.smallReleased ?? 0)
  const kept = Number(state.flags.smallKept ?? 0)
  const total = released + kept
  return total > 0 ? released / total : 0
}

export interface FleetStanding {
  delta: number
  reason: string
}

export function applyFleetStanding(state: GameState): FleetStanding {
  const escorts = Number(state.flags.fleetEscorts ?? 0)
  const nights = Number(state.flags.fleetNightsAtSea ?? 0)
  const strandings = Number(state.flags.fleetStrandings ?? 0)
  const sinkings = Number(state.flags.fleetSinkings ?? 0)
  const shared = state.flags.fleetSharedThisSeason === true

  const escortGain = Math.min(escorts * REPUTATION.escortGain, REPUTATION.escortGainMax)
  const rawGain = escortGain + (shared ? REPUTATION.practiceGain : 0)
  const multiplier = fleetGainMultiplier(state)
  const gain = Math.round(rawGain * multiplier)
  const uncapped =
    Math.min(nights * REPUTATION.nightAtSeaLoss, REPUTATION.nightAtSeaLossMax) +
    strandings * REPUTATION.strandingLoss +
    sinkings * REPUTATION.sinkingLoss
  const loss = Math.min(uncapped, REPUTATION.lossMax)

  const delta = gain - loss
  const before = state.reputation.fleet
  state.reputation.fleet = clamp(before + delta, REPUTATION.bounds.min, REPUTATION.bounds.max)

  delete state.flags.fleetEscorts
  delete state.flags.fleetNightsAtSea
  delete state.flags.fleetStrandings
  delete state.flags.fleetSinkings
  delete state.flags.fleetSharedThisSeason

  const parts: string[] = []
  if (escortGain > 0) parts.push(`${escorts} escort${escorts === 1 ? '' : 's'}`)
  if (shared) parts.push('release share')
  if (gain > 0) parts.push(`x${multiplier.toFixed(2)} recognition`)
  if (loss > 0) {
    const lost: string[] = []
    if (nights > 0) lost.push(`${nights} night${nights === 1 ? '' : 's'} at sea`)
    if (strandings > 0) lost.push(`${strandings} stranding${strandings === 1 ? '' : 's'}`)
    if (sinkings > 0) lost.push(`${sinkings} sinking${sinkings === 1 ? '' : 's'}`)
    parts.push(`−${loss} for ${lost.join(', ')}`)
  }
  return {
    delta,
    reason: parts.length > 0 ? parts.join(', ') : 'nothing the fleet had an opinion about',
  }
}

export interface YardStanding {
  delta: number
  reason: string
}

export function applySqueroStanding(state: GameState): YardStanding {
  const paidNotes = Number(state.flags.squeroPaidNotes ?? 0)
  const strikes = Number(state.flags.squeroStrikes ?? 0)

  const gain = Math.min(paidNotes * REPUTATION.squeroPayGain, REPUTATION.squeroPayGainMax)
  const loss = strikes * REPUTATION.squeroStrikeLoss
  const delta = gain - loss
  const before = state.reputation.squero
  state.reputation.squero = clamp(before + delta, REPUTATION.bounds.min, REPUTATION.bounds.max)

  delete state.flags.squeroPaidNotes
  delete state.flags.squeroStrikes

  const parts: string[] = []
  if (paidNotes > 0) parts.push(`${paidNotes} note${paidNotes === 1 ? '' : 's'} settled`)
  if (strikes > 0) parts.push(`${strikes} strike${strikes === 1 ? '' : 's'}`)
  return {
    delta,
    reason: parts.length > 0 ? parts.join(', ') : "nothing on the yard's book this season",
  }
}

export interface CounterStanding {
  delta: number
  reason: string
}

export function applyPescheriaStanding(state: GameState): CounterStanding {
  const freshSales = Number(state.flags.pescheriaFreshSales ?? 0)
  const spoilage = Number(state.flags.pescheriaSpoilage ?? 0)
  const paidNotes = Number(state.flags.pescheriaPaidNotes ?? 0)
  const strikes = Number(state.flags.pescheriaStrikes ?? 0)

  const gain = Math.min(
    freshSales * REPUTATION.pescheriaFreshGain + paidNotes * REPUTATION.pescheriaPayGain,
    REPUTATION.pescheriaGainMax,
  )
  const loss =
    (spoilage > 0 ? REPUTATION.pescheriaSpoilLoss : 0) + strikes * REPUTATION.pescheriaStrikeLoss
  const delta = gain - loss
  const before = state.reputation.pescheria
  state.reputation.pescheria = clamp(before + delta, REPUTATION.bounds.min, REPUTATION.bounds.max)

  delete state.flags.pescheriaFreshSales
  delete state.flags.pescheriaSpoilage
  delete state.flags.pescheriaPaidNotes
  delete state.flags.pescheriaStrikes

  const parts: string[] = []
  if (freshSales > 0) parts.push(`${freshSales} fresh sale${freshSales === 1 ? '' : 's'}`)
  if (paidNotes > 0) parts.push(`${paidNotes} note${paidNotes === 1 ? '' : 's'} settled`)
  if (spoilage > 0) parts.push(`${spoilage} spoiled discard${spoilage === 1 ? '' : 's'}`)
  if (strikes > 0) parts.push(`${strikes} strike${strikes === 1 ? '' : 's'}`)
  return {
    delta,
    reason: parts.length > 0 ? parts.join(', ') : "nothing on the counter's book this season",
  }
}

export interface VillageStanding {
  delta: number
  reason: string
}

export function applyVillageStanding(state: GameState): VillageStanding {
  const strikes = Number(state.flags.villageStrikes ?? 0)
  const paint = state.boat.condition.paint ?? 100
  const shabby = paint < 20

  const loss = (shabby ? REPUTATION.villagePaintLoss : 0) + strikes * REPUTATION.villageStrikeLoss
  const delta = loss > 0 ? -loss : 0
  const before = state.reputation.village
  state.reputation.village = clamp(before + delta, REPUTATION.bounds.min, REPUTATION.bounds.max)

  delete state.flags.villageStrikes

  const parts: string[] = []
  if (shabby) parts.push('paint below 20')
  if (strikes > 0) parts.push(`${strikes} strike${strikes === 1 ? '' : 's'}`)
  return {
    delta,
    reason: parts.length > 0 ? parts.join(', ') : 'nothing the piazza had an opinion about',
  }
}

export interface PortStanding {
  delta: number
  reason: string
  count: number
}

export function applyCapitaneriaStanding(state: GameState): PortStanding {
  const inspections = Number(state.flags.capitaneriaInspections ?? 0)
  const lost = inspections * REPUTATION.capitaneriaInspectionDayLoss
  const delta = lost > 0 ? -lost : 0
  const before = state.reputation.capitaneria
  state.reputation.capitaneria = clamp(before + delta, REPUTATION.bounds.min, REPUTATION.bounds.max)

  delete state.flags.capitaneriaInspections

  return {
    delta,
    reason:
      inspections > 0
        ? `${inspections} inspection${inspections === 1 ? '' : 's'}`
        : "nothing on the harbour's book this season",
    count: inspections,
  }
}

export function applyHoteliersStanding(state: GameState): PortStanding {
  const missed = Number(state.flags.hoteliersMissedDeliveries ?? 0)
  const lost = missed * REPUTATION.hoteliersMissedDeliveryLoss
  const delta = lost > 0 ? -lost : 0
  const before = state.reputation.hoteliers
  state.reputation.hoteliers = clamp(before + delta, REPUTATION.bounds.min, REPUTATION.bounds.max)

  delete state.flags.hoteliersMissedDeliveries

  return {
    delta,
    reason:
      missed > 0
        ? `${missed} missed deliver${missed === 1 ? 'y' : 'ies'}`
        : 'no contracts on the book this season',
    count: missed,
  }
}

export function fleetGainMultiplier(state: GameState): number {
  const m = REPUTATION.gainMultiplier
  const raw = m.base + state.recognition / m.recognitionDivisor
  const penelo = (state.knowledge?.owner ?? []).includes('assunta_penelo') ? m.assuntaPenelo : 0
  return Math.max(m.min, raw + penelo)
}

function summarise(banks: Record<string, number>): string {
  return Object.entries(banks)
    .map(([g, v]) => `${g} ${v.toFixed(0)}`)
    .join(', ')
}

export function availableCredit(state: GameState): string[] {
  return ['pescheria', 'squero', 'partner', 'bank'].filter((c) => creditLimit(state, c) > 0)
}

export function eraLabel(era: EraId): string {
  return era === 'prologue' ? 'Prologue' : `Era ${era.slice(1).toUpperCase()}`
}
