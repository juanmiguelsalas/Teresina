/**
 * The event engine of §5.15: conditions, eligibility, the random draw, and
 * the effects, all read from `content/rules/events-e1.json`.
 *
 * The engine implements no number and no opinion. The table is the guide's
 * Era I transcription — every effect is one of its own lines — and what lives
 * here is the machinery §5.15.1 schema'd and §5.15.2 scheduled: conditions
 * over `GameState`, eligibility at a phase, the 30% land-day draw, the
 * one-non-story-per-phase cap, and the typed effects of §13.4 applied to the
 * state the same way the sea loop applies its own.
 *
 * `EventEffect` is the guide's `Effect` union narrowed to what Era I's table
 * actually uses. The wider union exists in types for the later eras' tables
 * (notes, scars, knowledge); adding a kind here is adding it to the table,
 * not to the engine. One kind is not a transcription: §9.4 writes "crew +1" in
 * prose and §13.4's union has no line for it, so `crew` is the effect that line
 * implies, and it is the only kind here the guide did not already write down.
 */
import eventsData from '../../../content/rules/events-e1.json' with { type: 'json' }
import eventsDataE2 from '../../../content/rules/events-e2.json' with { type: 'json' }
import eventsDataE3 from '../../../content/rules/events-e3.json' with { type: 'json' }
import eventsDataE4 from '../../../content/rules/events-e4.json' with { type: 'json' }
import eventsDataEpilogue from '../../../content/rules/events-epilogue.json' with { type: 'json' }
import { balanceSeasonDays } from '../balance.js'
import type {
  CharacterId,
  Effect,
  EmittedEvent,
  EraId,
  Faction,
  GameDate,
  GameState,
  Season,
} from '../types.js'

/** The guide's `Effect` list, narrowed to what Era I's table uses. */
export type EventEffect = Extract<
  Effect,
  | { kind: 'cash'; delta: number }
  | { kind: 'rep'; faction: Faction; delta: number }
  | { kind: 'morale'; delta: number }
  | { kind: 'call'; heir: CharacterId; sea?: number; shore?: number }
  | { kind: 'recognition'; delta: number }
  | { kind: 'knowledge'; add?: string; remove?: string }
  | { kind: 'partnership'; delta: number }
  | { kind: 'crew'; id: CharacterId; mode?: 'join' | 'leave'; hired?: boolean }
  | { kind: 'flag'; key: string; value: boolean | number }
  | { kind: 'log'; key: string; vars?: Record<string, string | number> }
>

export interface EventChoice {
  id: string
  textKey: string
  cost?: Partial<Record<'cash', number>>
  effects: EventEffect[]
}

export interface GameEvent {
  id: string
  kind: 'story' | 'calendar' | 'conditional' | 'random'
  trigger: {
    date?: {
      year?: number
      season?: Season
      day?: number
      month?: number
      dayOfMonth?: number
    }
    phase?: 'land' | 'evening'
  }
  /** §5.15.1's condition, as data. A conditional event without one always matches. */
  condition?: object
  weight?: number
  once: boolean
  textKey: string
  choices: EventChoice[]
}

interface EventsFile {
  conditional?: { table?: GameEvent[] }
  random: { chancePerLandDay: number; table?: GameEvent[] }
  story: GameEvent[]
  calendar: GameEvent[]
}

const FILE = eventsData as unknown as EventsFile

const ERA_FILES: Record<EraId, EventsFile> = {
  prologue: FILE,
  e1: FILE,
  e2: eventsDataE2 as unknown as EventsFile,
  e3: eventsDataE3 as unknown as EventsFile,
  e4: eventsDataE4 as unknown as EventsFile,
  epilogue: eventsDataEpilogue as unknown as EventsFile,
}

export function eventsFileForEra(era: EraId): EventsFile {
  return ERA_FILES[era] ?? FILE
}

/** §5.15.2: the Era I table, as data. */
export const ERA1_EVENTS: GameEvent[] = [
  ...FILE.story,
  ...FILE.calendar,
  ...(FILE.random.table ?? []),
]

/** §5.15.2's random-land-event chance, from the same file as the table. */
export const RANDOM_EVENT_CHANCE = FILE.random.chancePerLandDay

/**
 * §5.15.2's conditional list, in the file's own order — "priority order in
 * data" is the order the array is written in, not a field on the entries.
 */
export const ERA1_CONDITIONAL_EVENTS: GameEvent[] = FILE.conditional?.table ?? []

/**
 * §5.15.1's `Condition` over `GameState`, as far as Era I's table needs it.
 * A condition the engine cannot read is a content error, not a false.
 */
export function eventConditionMet(condition: object, state: GameState): boolean {
  const c = condition as {
    all?: object[]
    any?: object[]
    not?: object
    flag?: { key: string; equals?: boolean | number; gte?: number; lte?: number }
    rep?: { faction: Faction; gte?: number; lte?: number }
    cash?: { gte?: number; lt?: number }
    partnership?: { gte?: number; lt?: number }
    crew?: { includes: CharacterId }
    crewLeft?: { id: CharacterId }
  }
  if (c.all) return c.all.every((sub) => eventConditionMet(sub, state))
  if (c.any) return c.any.some((sub) => eventConditionMet(sub, state))
  if (c.not) return !eventConditionMet(c.not, state)
  if (c.flag) {
    const v = state.flags[c.flag.key]
    if (c.flag.equals !== undefined) return v === c.flag.equals
    if (c.flag.gte !== undefined) return (typeof v === 'number' ? v : 0) >= c.flag.gte
    if (c.flag.lte !== undefined) return (typeof v === 'number' ? v : 0) <= c.flag.lte
    return v !== undefined && v !== false
  }
  if (c.rep) {
    const v = state.reputation[c.rep.faction]
    if (c.rep.gte !== undefined && v < c.rep.gte) return false
    if (c.rep.lte !== undefined && v > c.rep.lte) return false
    return true
  }
  if (c.cash) {
    if (c.cash.gte !== undefined && state.cash < c.cash.gte) return false
    if (c.cash.lt !== undefined && state.cash >= c.cash.lt) return false
    return true
  }
  if (c.partnership) {
    const v = state.partnership ?? 0
    if (c.partnership.gte !== undefined && v < c.partnership.gte) return false
    if (c.partnership.lt !== undefined && v >= c.partnership.lt) return false
    return true
  }
  if (c.crew) {
    // §5.3.5's roster, read as a set: `e1_remo_leaves` is an event about a man
    // who has to be aboard for it to be about him at all, and no flag can say
    // that — a flag would be a second roster that can disagree with the first.
    if (typeof c.crew.includes !== 'string') {
      return false
    }
    return state.family.crew.includes(c.crew.includes)
  }
  if (c.crewLeft) {
    // §5.3.5's roster, read the other way. "Not aboard" is two facts and the
    // table needs both: a man the family never hired, and one who walked. The
    // tombstone is written by a `crew` leave and read by a hire's condition, so
    // the man who emigrated to a factory is not offered a job in the same
    // spring he emigrated.
    if (typeof c.crewLeft.id !== 'string') {
      return false
    }
    const left = state.flags.crewLeft
    return Array.isArray(left) && left.includes(c.crewLeft.id)
  }
  const known = new Set([
    'all',
    'any',
    'not',
    'flag',
    'rep',
    'cash',
    'partnership',
    'crew',
    'crewLeft',
  ])
  const unreadable = Object.keys(c).some((k) => !known.has(k))
  if (unreadable) {
    throw new Error(`eventConditionMet: unreadable condition keys ${Object.keys(c).join(', ')}`)
  }
  return false
}

function dateMatches(spec: object, date: GameDate): boolean {
  const t = spec as {
    year?: number
    season?: Season
    day?: number
    month?: number
    dayOfMonth?: number
  }
  // An absent field matches anything; a present one must match exactly. The
  // month/dayOfMonth pair is §9.4's real-date festival (9 February), which no
  // season/day pair can name because the calendar is seasons of days.
  if (t.year !== undefined && date.year !== t.year) return false
  if (t.season !== undefined && date.season !== t.season) return false
  if (t.day !== undefined && date.day !== t.day) return false
  if (t.month !== undefined && t.dayOfMonth !== undefined) {
    return dateFallsOn(date, t.month, t.dayOfMonth)
  }
  return true
}

/**
 * Whether the campaign's playable day falls on a real-world date.
 *
 * §5.15.2: "Calendar events fire on real dates when a playable day falls on
 * them; the season calendar is built so that key dates are always playable."
 * The campaign's calendar is seasons of days, not months, so this maps the
 * season to its real months (§3.1: spring Mar–May, summer Jun–Aug, autumn
 * Sep–Nov, winter Dec–Feb) and spreads the season's days across them by
 * chapter-year day count.
 */
export function dateFallsOn(date: GameDate, month: number, dayOfMonth: number): boolean {
  // §3.1's seasons are Mar–May, Jun–Aug, Sep–Nov, Dec–Feb; the winter that
  // straddles the year end is why December and the new year share a season.
  const months: Record<Season, [number, number, number]> = {
    spring: [3, 4, 5],
    summer: [6, 7, 8],
    autumn: [9, 10, 11],
    winter: [12, 1, 2],
  }
  const [m1, m2, m3] = months[date.season]
  if (month !== m1 && month !== m2 && month !== m3) return false
  const daysInSeason = balanceSeasonDays(date.season)
  const monthIndex = [m1, m2, m3].indexOf(month)
  const perMonth = Math.floor(daysInSeason / 3)
  // The last month of a season absorbs the remainder, or a 4-day winter
  // would leave its last playable day in no month at all.
  const start = monthIndex * perMonth + 1
  const end = monthIndex === 2 ? daysInSeason : (monthIndex + 1) * perMonth
  if (date.day < start || date.day > end) return false

  // A season is a handful of playable days, not a real 90-day month, so a key
  // date cannot map one-to-one. Each playable day of the month owns an equal
  // slice of the real month (1–30) and the trigger fires on the day whose slice
  // holds `dayOfMonth`; the last day reaches the 30th so no date of the month is
  // left unfireable. "9 February" therefore lands on the first playable day of
  // the February window, which is where §5.15.2 built the calendar to put it.
  const count = end - start + 1
  const ordinal = date.day - start
  const slice = 30 / count
  const sliceStart = Math.floor(ordinal * slice) + 1
  const sliceEnd = ordinal === count - 1 ? 30 : Math.floor((ordinal + 1) * slice)
  return dayOfMonth >= sliceStart && dayOfMonth <= sliceEnd
}

/**
 * The save's memory of what has fired, keyed per occurrence.
 *
 * A `once` event is remembered forever by id. An event whose trigger is a
 * season or a real date — the calendar festivals, the summer randoms — is
 * remembered per year and season: §9.4's table lists `e1_signori` once per
 * chapter-summer, and a season-scoped trigger that fired on a playable day
 * has had its occurrence. Without this, a `once: false` festival fires every
 * day of its season and rents the house thirty-six times.
 */
function firedKey(state: GameState, event: GameEvent): string {
  if (event.once) return event.id
  return `${event.id}:${state.date.year}:${state.date.season}`
}

/**
 * The events whose trigger matches this date, with their choices.
 *
 * Story events fire on their date and cannot be skipped; calendar events
 * fire on real dates when a playable day falls on them. Events already
 * fired for this occurrence are not eligible again — `eventsFired` is the
 * save's own memory.
 */
export function eligibleEvents(state: GameState, _phase: 'land'): GameEvent[] {
  const fired = (state.flags.eventsFired ?? {}) as Record<string, number>
  const file = eventsFileForEra(state.era)
  const events =
    state.era === 'e1'
      ? ERA1_EVENTS
      : [...file.story, ...file.calendar, ...(file.random.table ?? [])]
  return events.filter((e) => {
    // A random event is not a date event. §5.15.2 gives the two kinds different
    // schedules — "Random land events: 30% chance per land day" against the
    // calendar's "fire on real dates when a playable day falls on them" — and a
    // season trigger on a random entry is a filter on the draw, not an
    // appointment. Reading one through the other meant every summer fired the
    // papers on its first land day whatever the roll said, and left the 30%
    // draw with an empty pool: `runDateEvents` had already claimed the day.
    if (e.kind === 'random') {
      return false
    }
    if (e.trigger.date === undefined) {
      return false
    }
    if (!dateMatches(e.trigger.date, state.date)) {
      return false
    }
    if (fired[firedKey(state, e)]) {
      return false
    }
    return true
  })
}

/**
 * §5.15.2: "Conditional events are checked at their phase; the first matching
 * one fires (priority order in data)." The array order is the priority, so
 * the walk stops at the first entry whose condition the state meets — a
 * saved flag (`eventsFired`) keeps a `once` event from firing twice and a
 * season-scoped one from firing twice in its occurrence.
 *
 * Returns every match in priority order; the caller applies the phase cap.
 */
export function eligibleConditionalEvents(
  state: GameState,
  phase: 'land' | 'evening',
): GameEvent[] {
  const fired = (state.flags.eventsFired ?? {}) as Record<string, number>
  const file = eventsFileForEra(state.era)
  const conditionals =
    state.era === 'e1' ? ERA1_CONDITIONAL_EVENTS : (file.conditional?.table ?? [])
  return conditionals.filter((e) => {
    if ((e.trigger.phase ?? 'land') !== phase) {
      return false
    }
    if (e.condition !== undefined && !eventConditionMet(e.condition, state)) {
      return false
    }
    // A conditional trigger carries no date, but a season-scoped one (the
    // haul-out reminder is a winter event) still fires per occurrence.
    if (e.trigger.date !== undefined && !dateMatches(e.trigger.date, state.date)) {
      return false
    }
    if (fired[firedKey(state, e)]) {
      return false
    }
    return true
  })
}

/**
 * §5.15.2's random land draw: 30% of land days, then a weighted pick among
 * the phase-eligible pool. Uses its own derived stream, so nothing else is
 * touched; the draw happens only on days the loop marks as land days.
 *
 * Returns the events whose random trigger is live today (the draw passed and
 * the table has an entry), which the caller reduces by the phase cap.
 */
export function randomLandEvents(
  state: GameState,
  rng: { chance(p: number): boolean },
): GameEvent[] {
  const fired = (state.flags.eventsFired ?? {}) as Record<string, number>
  const file = eventsFileForEra(state.era)
  const chance = file.random.chancePerLandDay ?? RANDOM_EVENT_CHANCE
  if (!rng.chance(chance)) {
    return []
  }
  const pool = (file.random.table ?? []).filter((e) => {
    // A random event can still be season-scoped (§9.4's "Random, summer"):
    // the draw happens on the land day, and the trigger decides whether
    // today is one of its days.
    if (e.trigger.date !== undefined && !dateMatches(e.trigger.date, state.date)) {
      return false
    }
    // And it can be conditional too. §5.15.1's `Condition` is a property of
    // the event, not of the kind that schedules it, and `e1_remo_leaves` is a
    // random event that only makes sense for a family that hired the man: a
    // draw that cannot tell is a draw that fires an event about somebody who
    // is not there.
    if (e.condition !== undefined && !eventConditionMet(e.condition, state)) {
      return false
    }
    if (fired[firedKey(state, e)]) {
      return false
    }
    return true
  })
  if (pool.length === 0) {
    return []
  }
  return pool
}

/**
 * The one choice a policy would take, or the first when the table offers an
 * informational event with a single choice. Era I's bots pick by their own
 * characters' logic; the engine does not rank for them.
 */
export function pickChoice(
  event: GameEvent,
  state: GameState,
  prefer?: (c: EventChoice) => boolean,
): EventChoice {
  if (prefer) {
    const wanted = event.choices.find(prefer)
    if (wanted) return wanted
  }
  return event.choices[0]!
}

/**
 * Apply a choice's effects, in the list's order. Costs come off before the
 * effects run, which is the guide's own reading of "costs X" — a family that
 * cannot pay the fair's 5 coins does not go to the fair.
 */
export function applyChoice(
  state: GameState,
  event: GameEvent,
  choice: EventChoice,
  emitted: EmittedEvent[],
): void {
  // The day happened whether or not the family could pay to be part of it,
  // so the occurrence is remembered first: a fair they could not afford is
  // not a fair they can attend tomorrow instead.
  const fired = (state.flags.eventsFired ?? {}) as Record<string, number>
  const key = firedKey(state, event)
  fired[key] = (fired[key] ?? 0) + 1
  state.flags.eventsFired = fired
  state.flags.lastEventChoice = `${event.id}:${choice.id}`
  if (choice.cost?.cash !== undefined) {
    if (state.cash < choice.cost.cash) return
    state.cash -= choice.cost.cash
  }
  applyEffects(state, choice.effects, emitted)
}

/**
 * Apply a list of effects, in order — the same dispatch a choice goes through.
 *
 * Exported because a choice is not the only thing in the game with effects to
 * apply: §5.17's tourist rides score a card and pay a fare, and that list is
 * built from `content/rules/passengers.json` rather than from an event table.
 * The alternative was a second `switch` over the effect union in the harbor
 * module, which is the copy that drifts.
 */
export function applyEffects(
  state: GameState,
  effects: readonly EventEffect[],
  emitted: EmittedEvent[] = [],
): void {
  for (const effect of effects) applyEffect(state, effect, emitted)
}

/**
 * Remember an event's occurrence without applying any effect.
 *
 * A pending event whose every choice costs more than the family holds has no
 * answer but to be let pass. Passing still counts as the occurrence — the day
 * happened, the family simply could not take part — so this mirrors
 * `applyChoice`'s bookkeeping so the event does not fire again for the same
 * occurrence. It applies nothing: no cost, no effects.
 */
export function skipEvent(state: GameState, event: GameEvent): void {
  const fired = (state.flags.eventsFired ?? {}) as Record<string, number>
  const key = firedKey(state, event)
  fired[key] = (fired[key] ?? 0) + 1
  state.flags.eventsFired = fired
  state.flags.lastEventChoice = `${event.id}:pass`
}

function logOwnerForEra(era: EraId): 'bepi' | 'nina' | 'ivo' | 'marta' {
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

function applyEffect(state: GameState, effect: EventEffect, _emitted: EmittedEvent[]): void {
  switch (effect.kind) {
    case 'cash':
      state.cash += effect.delta
      break
    case 'rep':
      state.reputation[effect.faction] = Math.max(
        0,
        Math.min(100, state.reputation[effect.faction] + effect.delta),
      )
      break
    case 'morale':
      state.family.morale = Math.max(0, Math.min(100, state.family.morale + effect.delta))
      break
    case 'call': {
      // §5.3.6: one heir at a time — the family state carries the current
      // one, and an effect naming another heir waits for the era that has
      // them. Era I's table only ever names Nina.
      const heir = state.family.heir
      if (heir.id === effect.heir) {
        if (effect.sea !== undefined) {
          heir.seaCall = Math.max(0, heir.seaCall + effect.sea)
        }
        if (effect.shore !== undefined) {
          heir.shoreCall = Math.max(0, heir.shoreCall + effect.shore)
        }
      }
      break
    }
    case 'recognition':
      state.recognition = Math.max(0, state.recognition + effect.delta)
      break
    case 'knowledge':
      // §5.7.3: knowledge lives on the owner until a handover teaches it away.
      if (effect.add !== undefined && !state.knowledge.owner.includes(effect.add)) {
        state.knowledge.owner = [...state.knowledge.owner, effect.add]
      }
      if (effect.remove !== undefined) {
        state.knowledge.owner = state.knowledge.owner.filter((k) => k !== effect.remove)
      }
      break
    case 'partnership':
      // §5.10: partnership 0–100. Undefined outside Era I–II, and an event
      // that moves it without a partner boat has no reader — written anyway
      // so the value a table line names is the value the save holds.
      state.partnership = Math.max(0, Math.min(100, (state.partnership ?? 0) + effect.delta))
      break
    case 'crew': {
      // §5.3.5's pool is 4 + 2 a crew, so a hand is not a name: it is two
      // points of stamina on every sortie from the day it is hired, and the
      // stamina goes when he does. Both halves are this one case because the
      // roster and the payroll are two lists that must never disagree: a man
      // who sails and is not paid is the wage the game stole, and a man who is
      // paid and does not sail is a wage for a ghost.
      const hired = (state.flags.hiredCrew as string[] | undefined) ?? []
      if (effect.mode === 'leave') {
        // §9.4's `e1_remo_leaves`: "Remo leaves for a factory in the north;
        // crew −1". Removing from both lists is the whole of "crew −1" once
        // there is a wage attached to the crew, and the tombstone is what stops
        // the next spring's "he asks again next season" from offering a job to
        // a man who has already left the country.
        state.family.crew = state.family.crew.filter((id) => id !== effect.id)
        if (hired.includes(effect.id)) {
          state.flags.hiredCrew = hired.filter((id) => id !== effect.id)
        }
        const left = (state.flags.crewLeft as string[] | undefined) ?? []
        if (!left.includes(effect.id)) {
          state.flags.crewLeft = [...left, effect.id]
        }
        break
      }
      // The apply is a set, like `knowledge`: a table line that hires the same
      // man twice does not sail with him twice.
      if (!state.family.crew.includes(effect.id)) {
        state.family.crew = [...state.family.crew, effect.id]
      }
      // `hired` is the half that costs money. Tonino sails for a share of the
      // hold (§5.10) and Remo sails for a wage, so the two go on the crew by
      // different lines and only the wage-payer is listed here.
      if (effect.hired && !hired.includes(effect.id)) {
        state.flags.hiredCrew = [...hired, effect.id]
      }
      break
    }
    case 'flag':
      state.flags[effect.key] = effect.value
      break
    case 'log':
      state.log.push({
        id: `log_${state.log.length + 1}_${effect.key}`,
        owner: logOwnerForEra(state.era),
        date: { ...state.date },
        era: state.era,
        templateKey: effect.key,
        vars: effect.vars ?? {},
        importance: 1,
      })
      break
  }
}
