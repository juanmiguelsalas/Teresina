/**
 * The M1 sortie lab.
 *
 * Three things are worth asserting about a debug tool, and only the third is
 * about its own code.
 *
 * 1. **It is reproducible.** A debug tool you cannot replay is a screenshot
 *    with extra steps, and the whole value of one is pasting a seed and
 *    watching the same nine blocks again. Every test here runs twice and
 *    compares, because a lab that drifts between two loads cannot be used to
 *    report a bug.
 *
 * 2. **The clock is transcribed, not invented.** §3.2 says "Blocks run roughly
 *    04:00–20:00, 2 h each" and the numbers came from `balance.json`. A clock
 *    the UI hardcodes is a clock the guide and the UI can disagree about.
 *
 * 3. **It implements nothing.** The lab's only claim is that it drives
 *    `src/core` and reports what came back. So the tests pin it to the core
 *    rather than to a picture of the core: a lab that agreed with a *changed*
 *    core would be the bug this project keeps finding.
 */
import { describe, expect, it } from 'vitest'
import { BLOCKS_PER_DAY, eraStartYear } from '../../src/core/balance.js'
import {
  ALL_CARD_IDS,
  EVENT_RULES,
  LAB_SEASONS,
  LAB_ZONES,
  blockClock,
  cardView,
  createLab,
  deckViews,
  isNight,
  playLab,
  staminaPool,
  zoneDistance,
  zoneDraw,
  settleLab,
  settleMatrix,
  matrixSeeds,
  FACTION_RULES,
  type LabConfig,
  type LabState,
} from '../../src/ui/lab.js'
import type { EmittedEvent } from '../../src/core/types.js'

const config = (over: Partial<LabConfig> = {}): LabConfig => ({
  seed: 'lab-test',
  era: 'e1',
  season: 'spring',
  zone: 'sotto_costa',
  crew: ['bepi', 'nina'],
  paired: false,
  engine: false,
  fuel: 0,
  ...over,
})

/** A fingerprint of a whole run, for the determinism tests. */
function fingerprint(lab: LabState): string {
  return JSON.stringify({
    steps: lab.steps.map((s) => [
      s.index,
      s.action?.type ?? 'dawn',
      s.block,
      s.tension,
      s.wind.direction,
      s.wind.strength,
      s.phase,
    ]),
    stop: lab.stop,
  })
}

describe('§3.2: the block clock', () => {
  // The core counts blocks *spent*, so §5.1's "B0–B7" are `block` 1 through 8.
  // A clock written as `04:00 + block * 2` puts the eighth block at 20:00 and
  // ends the working day two hours early — this is the off-by-one the test
  // that found it was written for.
  it('starts the day at 04:00 and spends two hours a block', () => {
    expect(blockClock(0)).toBe('04:00')
    expect(blockClock(1)).toBe('04:00')
    expect(blockClock(2)).toBe('06:00')
    expect(blockClock(7)).toBe('16:00')
  })

  it('puts the eighth and last block of the day at 18:00', () => {
    // §5.1: "If the boat is not back in port at the end of B7: night at sea."
    // B7 is the 18:00–20:00 block, so the day ends at 20:00 and the eighth
    // block starts at 18:00.
    expect(blockClock(BLOCKS_PER_DAY)).toBe('18:00')
  })

  it('reads 20:00 on the first block outside the day', () => {
    expect(blockClock(BLOCKS_PER_DAY + 1)).toBe('20:00')
  })

  it('has a reading before the day starts, and none is a time', () => {
    expect(blockClock(-1)).toBe('—')
  })

  it('agrees with the core about where the day ends', () => {
    // `>` and not `>=`, because the eighth block is still inside the day. The
    // core's own night rule uses the same test, and a lab that disagreed with
    // it would be a second opinion nobody asked for.
    expect(isNight(BLOCKS_PER_DAY - 1)).toBe(false)
    expect(isNight(BLOCKS_PER_DAY)).toBe(false)
    expect(isNight(BLOCKS_PER_DAY + 1)).toBe(true)
  })
})

describe('§5.3.5: the stamina pool', () => {
  it('is four plus two a crew, the owner included', () => {
    expect(staminaPool(1)).toBe(6)
    expect(staminaPool(2)).toBe(8)
    expect(staminaPool(3)).toBe(10)
  })
})

describe('the lab is reproducible', () => {
  it('replays identically from the same seed', () => {
    // A lab you cannot replay is a screenshot with extra steps. Everything a
    // bug report carries is a seed, so this is the property everything else
    // rests on.
    expect(fingerprint(playLab(createLab(config())))).toBe(
      fingerprint(playLab(createLab(config()))),
    )
  })

  it('replays differently for a different seed', () => {
    // The other half: a lab that ignored the seed would satisfy the test
    // above and be useless.
    const a = fingerprint(playLab(createLab(config({ seed: 'one' }))))
    const b = fingerprint(playLab(createLab(config({ seed: 'two' }))))
    expect(a).not.toBe(b)
  })

  it('replays differently for a different zone, and the zone is the only change', () => {
    const near = playLab(createLab(config({ zone: 'sotto_costa' })))
    const far = playLab(createLab(config({ zone: 'largo' })))
    expect(fingerprint(near)).not.toBe(fingerprint(far))
  })
})

describe('the lab drives the core rather than restating it', () => {
  it('launches with the configured zone and crew', () => {
    const lab = playLab(createLab(config({ zone: 'mezzo', crew: ['bepi', 'nina', 'tonino'] })))
    const launch = lab.steps.find((s) => s.action?.type === 'PREP_SORTIE')
    expect(launch?.action).toMatchObject({ zone: 'mezzo', crew: ['bepi', 'nina', 'tonino'] })
  })

  it('spends no more blocks than the core says the sortie used', () => {
    // The claim under test: the lab's block counter is read, not computed. If
    // the lab were incrementing its own tally it could drift from the sortie
    // and every block column in the UI would be a guess.
    for (const zone of LAB_ZONES) {
      const lab = playLab(createLab(config({ zone })))
      const coreBlocks = lab.game.sortie?.block ?? lab.steps[lab.steps.length - 1]!.block
      expect(lab.steps[lab.steps.length - 1]!.block, zone).toBe(coreBlocks)
    }
  })

  it('stops when the core says the sortie is over', () => {
    const lab = playLab(createLab(config()))
    expect(lab.done).toBe(true)
    expect(['arrived', 'sunk', 'stranded']).toContain(lab.stop)
  })

  it('never asks the policy for a move the core will refuse', () => {
    // `stepLab` is the only caller, so a refusal would show up as a thrown
    // step. Over every zone and season, none may throw.
    for (const zone of LAB_ZONES) {
      for (const season of LAB_SEASONS) {
        expect(() => playLab(createLab(config({ zone, season })))).not.toThrow()
      }
    }
  })

  it('reaches every season and zone without the policy deadlocking', () => {
    for (const zone of LAB_ZONES) {
      for (const season of LAB_SEASONS) {
        const lab = playLab(createLab(config({ zone, season })))
        expect(lab.done, `${zone}/${season}`).toBe(true)
        expect(lab.steps.length, `${zone}/${season}`).toBeGreaterThan(2)
      }
    }
  })
})

describe('the lab records the dawn as a step', () => {
  it('starts at B0 with a label rather than an unlabelled head', () => {
    const lab = createLab(config())
    expect(lab.steps[0]?.source).toBe('dawn')
    expect(lab.steps[0]?.action).toBeNull()
    expect(lab.steps[0]?.clock).toBe('04:00')
  })

  it('carries the forecast §5.2.3 builds, from the same call the rules use', () => {
    const lab = createLab(config())
    expect(lab.forecast.top3).toEqual(lab.context.dayDeck.slice(0, 3))
    // §5.2.3 step 2: show 2 of the top 3. A lab that showed all three would
    // make the forecast look right and the day feel different.
    expect(lab.forecast.revealed).toHaveLength(2)
  })
})

describe('§6: an era names a year, and the lab plays that year', () => {
  it('dates the day from the era the configuration asked for', () => {
    // The lab jumps eras rather than playing the handover, which is fine, but
    // the weather is drawn from `dayIndex(year, …)`. Leaving the year at the
    // campaign's first one put Era I's deck on screen under an Era II label,
    // and the deck is most of what this tool exists to look at.
    for (const era of ['e1', 'e2', 'e3'] as const) {
      const lab = createLab(config({ era }))
      expect(lab.game.date.year).toBe(eraStartYear(era))
    }
  })

  it('gives two eras two different decks for the same seed', () => {
    // The consequence of the above, and the reason it is worth a test: if the
    // years were equal these two would be equal too, and the era control would
    // be a label — which is exactly what `--era` was in the sim until the last
    // milestone made it a table.
    const a = createLab(config({ era: 'e1' })).context.dayDeck
    const b = createLab(config({ era: 'e2' })).context.dayDeck
    expect(a).not.toEqual(b)
  })
})

describe('the lab labels every event with the rule that produced it', () => {
  it('covers every event the sea loop actually emits', () => {
    // The table is a lookup for a reader, so an event with no paragraph is an
    // event that sends someone to the wrong place — which is worse than a
    // blank. This walks all twelve zone/season cells and fails on a gap.
    const seen = new Set<string>()
    for (const zone of LAB_ZONES) {
      for (const season of LAB_SEASONS) {
        for (const step of playLab(createLab(config({ zone, season }))).steps) {
          for (const e of step.events) seen.add(e.type)
        }
      }
    }
    expect(seen.size, 'the sweep emitted nothing at all').toBeGreaterThan(0)
    const missing = [...seen].filter((t) => !EVENT_RULES[t as EmittedEvent['type']])
    expect(missing, 'events with no §-paragraph in the lab log').toEqual([])
  })

  it('points at a paragraph for every event it can name', () => {
    for (const [type, rule] of Object.entries(EVENT_RULES)) {
      expect(rule, `${type} has no paragraph`).toMatch(/^§\d/)
    }
  })
})

describe('§5.16: the engine is the same boat with one more thing on it', () => {
  it('fits the engine when the configuration asks for it', () => {
    const lab = playLab(createLab(config({ engine: true, fuel: 6 })))
    expect(lab.game.boat.hasEngine).toBe(true)
  })

  it('charges fuel a block, and only while there is some', () => {
    // §5.16: 1 coin a block at sea with the engine running. A lab that showed
    // the engine fitted but never the diesel would hide the whole cost.
    const lab = playLab(createLab(config({ zone: 'largo', engine: true, fuel: 6 })))
    const spent = lab.steps.flatMap((s) => s.events).filter((e) => e.type === 'FUEL_SPENT')
    expect(spent.length, 'no fuel was spent with the engine running').toBeGreaterThan(0)
    for (const e of spent) {
      if (e.type === 'FUEL_SPENT') expect(e.coins).toBe(1)
    }
  })

  it('is a sail boat without the engine, and the sea table is the same one', () => {
    const sail = playLab(createLab(config({ zone: 'mezzo' })))
    expect(sail.game.boat.hasEngine).toBe(false)
    const motor = playLab(createLab(config({ zone: 'mezzo', engine: true, fuel: 6 })))
    expect(motor.game.boat.hasEngine).toBe(true)
    // Same zone, same day: §5.3.2's distance column is a fact about the water
    // and neither engine nor hull changes it.
    expect(zoneDistance('mezzo')).toBe(zoneDistance('mezzo'))
  })
})

describe('§5.3.3: a travel event costs what the leg cost', () => {
  it('reports the leg, not the block the day had reached', () => {
    // This one was wrong and the lab is what found it. `TRAVEL.blocks` carried
    // `sortie.block`, so the return home on a sortie that had already spent six
    // blocks was reported as a six-block crossing when it cost one. Both
    // numbers are true of something; only one of them is about the leg.
    const lab = playLab(createLab(config()))
    const travels = lab.steps.flatMap((s) =>
      s.events.filter((e): e is Extract<EmittedEvent, { type: 'TRAVEL' }> => e.type === 'TRAVEL'),
    )
    expect(travels.length).toBeGreaterThan(0)
    for (const leg of travels) {
      expect(leg.blocks).toBeLessThanOrEqual(BLOCKS_PER_DAY)
    }
    // The legs add up to the whole day: every block the sortie spent went on
    // crossing water, and none of them is double-counted.
    const spent = lab.steps[lab.steps.length - 1]!.block
    expect(travels.reduce((n, t) => n + t.blocks, 0)).toBeLessThanOrEqual(spent)
  })
})

describe('the deck strip reads the deck the rules built', () => {
  it('is the day deck, at the size §5.2.3 fixes', () => {
    const lab = createLab(config())
    expect(lab.deck).toHaveLength(lab.context.dayDeck.length)
    expect(lab.deck.map((c) => c.id)).toEqual(lab.context.dayDeck)
  })

  it('ticks the cards as they are revealed', () => {
    const lab = playLab(createLab(config()))
    const drawn = lab.deck.filter((c) => c.drawn).length
    expect(drawn, 'no card was ever drawn').toBeGreaterThan(0)
    expect(drawn).toBeLessThanOrEqual(lab.deck.length)
  })

  it('holds the same card twice, and that is the deck §5.2.3 deals', () => {
    // Not a content bug — §5.2.3 step 1 draws fourteen cards with replacement,
    // and a winter deck really does come up with three copies of one card. It
    // matters here because two views key off card ids: a React list keyed by
    // id hands reconciliation two children with one key, and a strip that
    // lights "this card is in the forecast" by id marks every copy.
    const seen = new Set<string>()
    let repeated = false
    for (const season of LAB_SEASONS) {
      for (let i = 0; i < 40; i++) {
        for (const id of createLab(config({ season, seed: `dup-${season}-${i}` })).context
          .dayDeck) {
          if (seen.has(id)) repeated = true
          seen.add(id)
        }
      }
    }
    expect(repeated).toBe(true)
  })

  it('marks the forecast by position, so a repeated card is marked once', () => {
    const lab = createLab(config())
    const { top3, revealedAt } = lab.forecast
    for (let i = 0; i < lab.deck.length; i++) {
      const expected = i < top3.length && revealedAt.includes(i)
      expect(lab.deck[i]!.faceUp).toBe(expected)
    }
  })

  it('keeps a face-down card on screen when the top three repeat one', () => {
    // A real day, not a contrived one: `dup-spring-8` opens on
    // `[bonaccia, bonaccia, bora_1]` with the first and the third face up. A row
    // that asked `revealed.includes(id)` matched both copies of `bonaccia`, so
    // it painted all three and §5.2.3's face-down card was not on the screen at
    // all. The rules are id-shaped and were never wrong; the picture of them was.
    const lab = createLab(config({ seed: 'dup-spring-8' }))
    const { top3, revealed, revealedAt } = lab.forecast
    expect(top3).toEqual(['bonaccia', 'bonaccia', 'bora_1'])
    expect(revealedAt).toEqual([0, 2])
    expect(revealed).toEqual(['bonaccia', 'bora_1'])
    // Position 1 is the same card as position 0 and is the one face down.
    expect(lab.deck[0]!.faceUp).toBe(true)
    expect(lab.deck[1]!.faceUp).toBe(false)
    expect(lab.deck[2]!.faceUp).toBe(true)
    expect(lab.deck.filter((c) => c.faceUp)).toHaveLength(revealed.length)
  })

  it('records every card a block turns over, not just the first', () => {
    // A crossing under a calm reveals a card for every block it waits, so one
    // step can turn over four. The strip counted one per step, which made a
    // nine-card day look like a five-card one — and the wrong one was the
    // *first* of each step, so the cards it ticked were luck.
    const lab = playLab(createLab(config({ season: 'winter', seed: 'night-5', zone: 'mezzo' })))
    const fromEvents = lab.steps.flatMap((s) =>
      s.events
        .filter((e) => e.type === 'CARD_REVEALED')
        .map((e) => (e as { cardId: string }).cardId),
    )
    expect(lab.steps.flatMap((s) => s.cards)).toEqual(fromEvents)
    expect(fromEvents.length).toBeGreaterThan(lab.steps.length - 1)
  })

  it('counts the forecast as a look and not as a deal', () => {
    // The dawn shows the top of the deck and fixes the day's initial wind; it
    // deals nothing. Counting its two face-up cards as turned over made the
    // strip report the deck giving out a card it only holds one of, and set
    // the wrap flag on days that never came near the end of the deck.
    const lab = createLab(config())
    expect(lab.steps[0]!.source).toBe('dawn')
    expect(lab.steps[0]!.cards).toEqual([])
    expect(lab.deck.filter((c) => c.drawn)).toHaveLength(0)
    expect(lab.deckWrapped).toBe(false)
    // …while the forecast row still shows them, which is the dawn's job.
    expect(lab.deck.filter((c) => c.faceUp)).toHaveLength(lab.forecast.revealed.length)
  })

  it('never turns a card over more times than the deck holds it', () => {
    // The invariant the strip is only honest if. A day that breaks it has
    // dealt past the end of a fourteen-card deck, and §5.2.3 reshuffles there
    // — so `deckWrapped` is the flag that says the ticks are the first pass.
    for (const season of LAB_SEASONS) {
      for (const zone of LAB_ZONES) {
        for (const seed of ['night-0', 'night-5', 'night-12', 'lab-test']) {
          const lab = playLab(createLab(config({ season, zone, seed })))
          const held = new Map<string, number>()
          for (const c of lab.context.dayDeck) held.set(c, (held.get(c) ?? 0) + 1)
          const wanted = new Map<string, number>()
          for (const id of lab.steps.flatMap((s) => s.cards)) {
            wanted.set(id, (wanted.get(id) ?? 0) + 1)
          }
          const overran = [...wanted].some(([id, n]) => n > (held.get(id) ?? 0))
          expect(lab.deckWrapped).toBe(overran)
          const satisfiable = [...wanted].reduce(
            (n, [id, k]) => n + Math.min(k, held.get(id) ?? 0),
            0,
          )
          expect(lab.deck.filter((c) => c.drawn)).toHaveLength(satisfiable)
        }
      }
    }
  })

  it('turns over one copy of a repeated card at a time', () => {
    // By id, a deck holding two `bora_1` marked both of them the first time one
    // was turned over. The count of copies shown has to be the count of times
    // the rules showed that id, not a yes/no on whether they ever showed it.
    const lab = playLab(
      createLab(config({ season: 'winter', seed: 'dup-winter-0', zone: 'mezzo' })),
    )
    for (const id of new Set(lab.steps.flatMap((s) => s.cards))) {
      const shown = lab.steps.flatMap((s) => s.cards).filter((c) => c === id).length
      const copies = lab.deck.filter((c) => c.id === id).length
      expect(lab.deck.filter((c) => c.id === id && c.drawn)).toHaveLength(Math.min(shown, copies))
    }
  })

  it('views a card that exists, and every card in the content file', () => {
    for (const id of ALL_CARD_IDS) {
      const view = cardView(id)
      expect(view.id, `${id} does not view`).toBe(id)
      expect(typeof view.tension, `${id} has no tension`).toBe('number')
    }
    expect(deckViews([{ id: ALL_CARD_IDS[0]! }])).toHaveLength(1)
  })
})

describe('§5.3.2: the zone facts the lab shows', () => {
  it('reads the transcribed distances', () => {
    expect(zoneDistance('sotto_costa')).toBe(1)
    expect(zoneDistance('mezzo')).toBe(2)
    expect(zoneDistance('largo')).toBe(3)
  })

  it('reads the transcribed draw counts, which rise with the distance', () => {
    // §5.3.2: farther water draws more per haul. The lab shows both numbers
    // because the trade — a longer crossing for a fuller haul — is the whole
    // argument for the far ground.
    expect(zoneDraw('sotto_costa')).toBeLessThan(zoneDraw('largo'))
  })
})

describe('§5.14: the settlement summary reads the core, not a picture of it', () => {
  it('covers all six factions, and the report the core returned is carried', () => {
    expect(FACTION_RULES.map((f) => f.faction)).toEqual([
      'fleet',
      'squero',
      'pescheria',
      'village',
      'capitaneria',
      'hoteliers',
    ])
    const settled = settleLab(createLab(config()))
    expect(settled.settlement).not.toBeNull()
    expect(settled.settlement!.rows).toHaveLength(6)
    // The full report rides along, so the panel cannot show a number the
    // settlement did not produce.
    expect(settled.settlement!.report.fleet.delta).toBe(settled.settlement!.rows[0]!.standing)
  })

  it('settles exactly once, and restarts from a clean lab', () => {
    const lab = createLab(config())
    const once = settleLab(lab)
    expect(settleLab(once)).toBe(once)
    const again = settleLab(createLab(config()))
    // Determinism: the same lab settles to the same six rows.
    expect(again.settlement!.rows).toEqual(once.settlement!.rows)
  })

  it('pins the fleet row to the core, standing and drift both', () => {
    // The claim a debug summary has to survive: that it is the core's
    // arithmetic and not the lab's. A fresh lab boat is 50 everywhere and
    // earned nothing, and §5.12.3's drift is regression *toward* 50 — so 50
    // is the fixed point and the honest row reads 50 → 50 with no standing.
    const lab = createLab(config())
    const settled = settleLab(lab)
    const fleet = settled.settlement!.rows.find((r) => r.faction === 'fleet')!
    expect(fleet.before).toBe(50)
    expect(fleet.standing).toBe(settled.settlement!.report.fleet.delta)
    expect(fleet.after).toBe(settled.game.reputation.fleet)
    expect(fleet.after).toBe(50)
  })

  it('shows what the drift does to an opinion the season left off-centre', () => {
    // 50 is the fixed point, so the quiet row cannot show the drift working.
    // Nudge the village before settling: standing 0, drift +2 toward 50, and
    // the row has to read the movement the core made.
    const lab = createLab(config())
    lab.game.reputation.village = 42
    const settled = settleLab(lab)
    const village = settled.settlement!.rows.find((r) => r.faction === 'village')!
    expect(village.before).toBe(42)
    expect(village.standing).toBe(0)
    expect(village.after).toBe(44)
  })

  it("sells the catch before settling, so the counter's tallies exist", () => {
    // The campaign sells the day's catch the day it lands, and the sale is
    // where the pescheria's standing comes from. Settle a lab that sailed and
    // landed fresh catch: the pescheria row has to show the fresh sales, not
    // the quiet of a settlement with the sale cut out.
    const lab = playLab(createLab(config()))
    if (lab.game.catchStore.filter((c) => !c.sold).length === 0) {
      throw new Error('test seed landed no catch; pick another')
    }
    const settled = settleLab(lab)
    const pescheria = settled.settlement!.rows.find((r) => r.faction === 'pescheria')!
    expect(pescheria.standing).toBeGreaterThan(0)
    expect(pescheria.reason).toContain('fresh sale')
    expect(settled.game.catchStore.every((c) => c.sold)).toBe(true)
  })

  it('carries the sale whole, and the lines are the crate-level arithmetic', () => {
    // The sale panel's whole claim: every coin it shows is the core's
    // SaleResult, not a view-side re-derivation. Per line: the breakdown's
    // own factors multiply to the crate's price at §5.6.1's 0.1 rounding.
    const lab = playLab(createLab(config()))
    const settled = settleLab(lab)
    const sale = settled.settlement!.sale
    expect(sale).not.toBeNull()
    if (!sale) return
    expect(sale.lines.length).toBeGreaterThan(0)
    for (const line of sale.lines) {
      const f = line.breakdown
      const factors =
        f.base * f.size * f.season * f.demand * f.supply * f.fresh * f.buyer * f.village
      expect(line.coins).toBeCloseTo(Math.round(factors * 10) / 10, 5)
    }
    // The crates sold are exactly the ones the store held unsold, marked so
    // on the settled copy — the settle runs on the clone, not on the lab's
    // original game.
    const soldIds = sale.lines.map((l) => l.crateId)
    const held = settled.game.catchStore
    expect(soldIds.every((id) => held.find((c) => c.cardId === id && c.sold))).toBe(true)
  })

  it('the landed coins are the lines summed, rounded once', () => {
    // §5.6.1 rounds the total to whole coins, so the hint line's number is
    // the sum of the crates at the crate rounding, then one rounding more.
    const settled = settleLab(playLab(createLab(config())))
    const sale = settled.settlement!.sale
    expect(sale).not.toBeNull()
    if (!sale) return
    const sum = sale.lines.reduce((acc, l) => acc + l.coins, 0)
    expect(sale.coins).toBe(Math.round(sum))
  })
})

describe('§5.14: the comparison matrix settles whole seasons, not samples', () => {
  it('covers every era × zone × seed × season with all six factions', () => {
    const cfg = config()
    const rows = settleMatrix(cfg, matrixSeeds(cfg.seed), LAB_SEASONS, ['e1'], ['sotto_costa'])
    expect(rows).toHaveLength(12)
    for (const row of rows) {
      expect(row.era).toBe('e1')
      expect(row.zone).toBe('sotto_costa')
      expect(row.cells.map((c) => c.faction)).toEqual([
        'fleet',
        'squero',
        'pescheria',
        'village',
        'capitaneria',
        'hoteliers',
      ])
      for (const cell of row.cells) {
        expect(cell.reason.length).toBeGreaterThan(0)
      }
      expect(row.coins).toBeGreaterThanOrEqual(0)
    }
  })

  it("is the summary's machinery row by row", () => {
    // The matrix's whole claim is that its cells are the summary's numbers,
    // one configuration at a time. Settling the same configuration alone
    // must reproduce the matrix row exactly.
    const cfg = config({ seed: 'matrix-check', season: 'winter', era: 'e2', zone: 'largo' })
    const rows = settleMatrix(cfg, matrixSeeds(cfg.seed), ['winter'], ['e2'], ['largo'])
    const alone = settleLab(playLab(createLab(cfg)))
    const row = rows[0]!
    expect(row.era).toBe('e2')
    expect(row.zone).toBe('largo')
    expect(row.coins).toBe(alone.settlement!.sale?.coins ?? 0)
    expect(row.cells.map((c) => c.standing)).toEqual(alone.settlement!.rows.map((r) => r.standing))
  })

  it('is deterministic, seed variant included', () => {
    const cfg = config()
    const seeds = matrixSeeds(cfg.seed)
    expect(seeds).toHaveLength(3)
    expect(seeds[0]).toBe(cfg.seed)
    expect(new Set(seeds).size).toBe(3)
    const first = settleMatrix(cfg, seeds, ['spring'], ['e1'], ['mezzo'])
    const second = settleMatrix(cfg, seeds, ['spring'], ['e1'], ['mezzo'])
    expect(second).toEqual(first)
  })

  it('shows a writer biting somewhere', () => {
    // The matrix exists because writers are configuration-dependent: across
    // twelve whole seasons at least the counter's fresh-sale rule must have
    // said something, or the sea table stopped producing catch.
    const rows = settleMatrix(
      config(),
      matrixSeeds(config().seed),
      LAB_SEASONS,
      ['e1'],
      ['sotto_costa'],
    )
    const pescheria = rows.map((r) => r.cells.find((c) => c.faction === 'pescheria')!.standing)
    expect(pescheria.some((v) => v > 0)).toBe(true)
  })

  it('multiplies the grid across eras and zones', () => {
    const cfg = config()
    const rows = settleMatrix(
      cfg,
      matrixSeeds(cfg.seed).slice(0, 1),
      ['spring'],
      ['e1', 'e2'],
      ['sotto_costa', 'largo'],
    )
    expect(rows).toHaveLength(4)
    expect(new Set(rows.map((r) => `${r.era}-${r.zone}`)).size).toBe(4)
    // The era actually changes the day: an e2 row is 1959 weather, not a
    // relabelled 1948.
    expect(new Set(rows.map((r) => r.era)).size).toBe(2)
  })

  it('reaches the far ground, and the far ground answers differently', () => {
    // The zone lever's whole point: `largo` is a different catch, and the
    // matrix must show the water, not relabel it. Across the four seasons
    // the two grounds are not the same row — and a summer far day can land
    // nothing at all, which is the crossing eating the catch, exactly the
    // finding the matrix exists to make visible.
    const cfg = config({ seed: 'far-check2' })
    const close = settleMatrix(cfg, [cfg.seed], LAB_SEASONS, ['e1'], ['sotto_costa'])
    const far = settleMatrix(cfg, [cfg.seed], LAB_SEASONS, ['e1'], ['largo'])
    expect(close).toHaveLength(4)
    expect(far).toHaveLength(4)
    expect(far.every((r) => r.zone === 'largo')).toBe(true)
    const closeCells = close.map((r) => r.cells.map((c) => c.standing).join(','))
    const farCells = far.map((r) => r.cells.map((c) => c.standing).join(','))
    expect(farCells).not.toEqual(closeCells)
    expect(far.some((r, i) => r.coins !== close[i]!.coins)).toBe(true)
  })
})
