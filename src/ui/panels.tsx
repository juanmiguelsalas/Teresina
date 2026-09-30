/**
 * The view half of the M1 lab.
 *
 * These components render what `lab.ts` computed and decide nothing. The one
 * thing worth saying about that is why the split exists at all: the lab's
 * numbers are unit-tested in node, so a bug in a day can be reproduced in a
 * test and pasted as a seed, and the panels here can be wrong in the way
 * panels are wrong — a colour, a label — without the arithmetic going with it.
 */
import { Moon } from 'lucide-react'
import { BLOCKS_PER_DAY } from '../core/balance.js'
import {
  EVENT_RULES,
  blockClock,
  cardView,
  isNight,
  staminaPool,
  type FactionView,
  type LabState,
  type LabStep,
  type MatrixRow,
} from './lab.js'
import type { SaleResult } from '../core/market.js'
import type { BuyerId, EmittedEvent, Wind } from '../core/types.js'
import { BankSparks, TensionGauge, WindRose } from './Instruments.js'
import { useTranslation } from '../i18n/index.js'

/** §5.2.1's wind names, written out. The core stores a direction, not a name. */
const WIND_NAME: Record<string, string> = {
  maestrale: 'Maestrale',
  scirocco: 'Scirocco',
  bora: 'Bora',
  garbino: 'Garbino',
  calm: 'Calm',
}

export function WindReadout({ wind }: { wind: Wind }): JSX.Element {
  return (
    <span className="wind">
      {WIND_NAME[wind.direction] ?? wind.direction}
      {wind.strength > 0 && <b> {wind.strength}</b>}
    </span>
  )
}

/**
 * §5.1's eight blocks, and the ones past them.
 *
 * The day is B0–B7 and the counter the core keeps is blocks *spent*, so the
 * label for block `b` is `B{b-1}`. The strip runs past the day on purpose: a
 * sortie that ends at 22:00 is the thing being debugged, and a strip that
 * stopped at eight would hide it behind a truncated view.
 */
export function BlockStrip({ lab }: { lab: LabState }): JSX.Element {
  const last = Math.max(BLOCKS_PER_DAY + 2, lab.steps[lab.steps.length - 1]?.block ?? 0)
  const spent = lab.steps[lab.steps.length - 1]?.block ?? 0
  const blocks: JSX.Element[] = []
  for (let b = 1; b <= last; b++) {
    const night = isNight(b)
    blocks.push(
      <div
        key={b}
        className={[
          'block',
          night ? 'block-night' : '',
          b === spent ? 'block-now' : '',
          b < spent ? 'block-past' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        title={
          night
            ? `${blockClock(b)} — past B7, §5.1 night at sea`
            : `${blockClock(b)} — B${b - 1}, inside the day`
        }
      >
        <span className="block-id">B{b - 1}</span>
        <span className="block-clock">{blockClock(b)}</span>
        {night && (
          <span className="block-night-mark">
            <Moon size={9} aria-hidden="true" /> night
          </span>
        )}
      </div>,
    )
  }
  return (
    <section className="panel">
      <h2>
        The day <span className="rule">§5.1, §3.2</span>
      </h2>
      <div className="blocks">{blocks}</div>
      <p className="hint">
        Eight blocks of two hours from 04:00. The eighth is B7, 18:00–20:00; anything past it is
        §5.1 night at sea, and it is on the strip rather than clipped off it.
      </p>
    </section>
  )
}

/**
 * §5.2.3's day deck: fourteen cards, the top three in the forecast, and every
 * card that has been drawn ticked.
 *
 * A card that is in the deck and not yet revealed shows its back, because a
 * forecast that shows the whole deck is not the forecast the rules dealt.
 */
export function DeckStrip({ lab }: { lab: LabState }): JSX.Element {
  return (
    <section className="panel">
      <h2>
        The deck <span className="rule">§5.2.3</span>
      </h2>
      <div className="forecast">
        {lab.forecast.top3.map((id, i) => {
          // By position, not by name: §5.2.3's deck is dealt with replacement
          // and the top three really can hold the same card twice, in which
          // case `revealed.includes(id)` paints both copies and the card that
          // should be face down is nowhere on screen.
          const up = lab.forecast.revealedAt.includes(i)
          return (
            // Keyed by position, not by id, and the reason is in the content
            // file: §5.2.3's day deck is drawn with replacement, so a winter
            // deck really can hold three copies of `bora_2` and the top three
            // can hold two of them. `key={id}` then gives React two children
            // with the same key, and what it does with that on the *next*
            // render is to keep a node that belongs to neither — a stray card
            // that outlives the configuration that put it there.
            <div
              key={`${id}-${i}`}
              className={['card-slot', up ? 'card-up' : 'card-down'].join(' ')}
            >
              {up ? <CardFace id={id} /> : <span className="card-back">?</span>}
            </div>
          )
        })}
      </div>
      <div className="deck">
        {lab.deck.map((c, i) => (
          <div
            key={`${c.id}-${i}`}
            className={[
              'deck-slot',
              c.drawn ? 'deck-drawn' : 'deck-unseen',
              c.faceUp ? 'deck-forecast' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            title={
              c.faceUp ? `${c.id} — face up in the forecast` : c.drawn ? c.id : 'not yet revealed'
            }
          >
            {c.drawn ? <CardFace id={c.id} compact /> : <span className="deck-index">{i + 1}</span>}
          </div>
        ))}
      </div>
      <p className="hint">
        {lab.deck.length} cards (§5.2.3 step 1). The forecast is the top three with two face up
        (§5.2.3 step 2) — the third is what a player is reading the sky to find out.
        {lab.deckWrapped && (
          <>
            {' '}
            <b>The day dealt past the end of this deck</b> and §5.2.3 reshuffled what it had already
            dealt, so the ticks below are the first pass and the order after the wrap is the
            rules&rsquo;, not this strip&rsquo;s.
          </>
        )}
      </p>
    </section>
  )
}

function CardFace({ id, compact = false }: { id: string; compact?: boolean }): JSX.Element {
  const c = cardView(id)
  const { strings } = useTranslation()
  const weatherText = strings.weather[id] ?? c.text

  return (
    <div className={['card-face', compact ? 'card-face-compact' : ''].filter(Boolean).join(' ')}>
      <span className="card-id">{c.id}</span>
      <span className="card-text">{weatherText}</span>
      <span className="card-numbers">
        {c.wind
          ? `${WIND_NAME[c.wind] ?? c.wind}${c.strength ? ` ${c.strength}` : ''}`
          : 'keeps wind'}
        {' · '}
        {c.tension >= 0 ? `+${c.tension}` : c.tension} tension
      </span>
    </div>
  )
}

/** The hold, the crew and the diesel: what the boat is carrying. */
export function HoldPanel({ lab }: { lab: LabState }): JSX.Element {
  const sortie = lab.game.sortie
  const hold = sortie?.hold ?? []
  // Ashore there is no sortie to ask, so the panel used to print "0 / 0" for
  // stamina and the sentence underneath it said 4 + 2 a crew. The pool is a
  // property of the crew the lab was configured with, so print it.
  const pool = sortie?.staminaMax ?? staminaPool(lab.config.crew.length)
  return (
    <section className="panel">
      <h2>
        The boat <span className="rule">§5.3.5, §5.16</span>
      </h2>
      <dl className="facts">
        <dt>phase</dt>
        <dd>{sortie?.phase ?? 'ashore'}</dd>
        <dt>distance from port</dt>
        <dd>{sortie?.distanceFromPort ?? 0} unit(s)</dd>
        <dt>stamina</dt>
        <dd>
          {sortie?.stamina ?? pool} / {pool}
        </dd>
        <dt>fuel</dt>
        <dd>{sortie?.fuel ?? 0} block(s)</dd>
        <dt>hold</dt>
        <dd>
          {hold.length} crate(s) —{' '}
          {hold.length === 0 ? 'empty' : hold.map((c) => c.cardId).join(', ')}
        </dd>
        <dt>gear</dt>
        <dd>{lab.game.boat.condition.gear}</dd>
        <dt>wind</dt>
        <dd>
          {sortie ? (
            <WindRose wind={sortie.prevailingWind} />
          ) : (
            <span className="instrument-reading">— ashore, no sky yet</span>
          )}
        </dd>
        <dt>tension</dt>
        <dd>
          <TensionGauge tension={sortie?.tension ?? 0} />
        </dd>
        <dt>banks</dt>
        <dd>
          <BankSparks banks={lab.game.banks} />
        </dd>
      </dl>
      <p className="hint">
        Stamina is §5.3.5's 4 + 2 a crew. Fuel is §5.16's 1 coin a block, and it is the number that
        decides whether the engine is still running on the way home.
      </p>
    </section>
  )
}

/** §5.6.5's buyer names, written out. The core stores an id, not a name. */
const BUYER_NAME: Record<BuyerId, string> = {
  pescheria: 'Pescheria',
  quay: 'Quay sale',
  trattoria: 'Trattoria',
  hotel: 'Hotel',
  wholesaler: 'Wholesaler',
}

/** One crate of the settlement sale, for the panel's table. */
function SaleRow({ line }: { line: SaleResult['lines'][number] }): JSX.Element {
  const f = line.breakdown
  return (
    <li className="sale-row" title={`${line.crateId} — ${line.breakdown.total} coins`}>
      <span className="sale-buyer">{BUYER_NAME[line.buyer] ?? line.buyer}</span>
      <span className="sale-coins">
        {line.coins.toFixed(1)} <i>coin(s)</i>
      </span>
      <span className="sale-factors">
        {f.base} × {f.size} × {f.season} × {f.demand} × {f.supply} × {f.fresh} × {f.buyer} ×{' '}
        {f.village}
      </span>
      <span className="rule">§5.6.1</span>
    </li>
  )
}

/**
 * The settlement's sale, line by line, straight off the `SaleResult`.
 *
 * Rendered beside the faction summary because the sale is where one of those
 * opinions comes from: a crate that reads a buyer factor of 1.25 and a
 * village factor of 1 is the quay's premium the village is still granting.
 * Every number on every line is the core's own `SaleResult` — the view
 * formats, and formats nothing else.
 */
export function SalePanel({ lab }: { lab: LabState }): JSX.Element | null {
  const sale = lab.settlement?.sale
  if (!sale) return null
  return (
    <section className="panel">
      <h2>
        The sale <span className="rule">§5.6</span>
      </h2>
      <ul className="sales">
        {sale.lines.map((line, i) => (
          <SaleRow key={`${line.crateId}-${i}`} line={line} />
        ))}
      </ul>
      <p className="hint">
        {sale.coins} coin(s) landed (§5.6.1 rounds the total to whole coins).
        {sale.spoiled.length > 0 && (
          <> {sale.spoiled.length} crate(s) were discarded spoiled before the sale (§5.6.4).</>
        )}
        {sale.unsold.length > 0 && (
          <>
            {' '}
            {sale.unsold.length} crate(s) found no buyer — {sale.unsold[0]!.reason}.
          </>
        )}
      </p>
    </section>
  )
}

/**
 * §5.14's six opinions, read off the settlement report the core returned.
 *
 * Rendered only after `settleLab` has run; the button that runs it is the
 * thing that explains the row. `standing` is what the season itself earned
 * (drift not included) and the delta between `before` and `after` is what a
 * season does to a number — the two together answer the question the table
 * exists to answer, which is which of the six opinions is actually listening.
 */
export function FactionSummary({ lab }: { lab: LabState }): JSX.Element | null {
  const settlement = lab.settlement
  if (!settlement) return null
  const row = (f: FactionView): JSX.Element => (
    <div className="faction" title={f.reason}>
      <span className="faction-name">{f.faction}</span>
      <span className="faction-values">
        {f.before} → {f.after}
        {f.standing !== 0 && (
          <b className="faction-standing">
            {' '}
            ({f.standing > 0 ? '+' : ''}
            {f.standing} standing)
          </b>
        )}
      </span>
      <span className="faction-reason">{f.reason}</span>
      <span className="rule">{f.rule}</span>
    </div>
  )
  return (
    <section className="panel">
      <h2>
        The six opinions <span className="rule">§5.14, §5.12.3 step 7</span>
      </h2>
      <div className="factions">{settlement.rows.map(row)}</div>
      <p className="hint">
        What the season earned, in the core's own words, with the drift already applied to the
        number. A faction whose row reads 50 → 50 and no standing is one the season gave nothing to
        have an opinion about — the quiet the guide&rsquo;s table prices.
      </p>
    </section>
  )
}

/**
 * The faction columns of the matrix, with the § of the writers that bite in
 * each. The order is the report's own, and a faction whose column is 0
 * everywhere under a configuration is one whose writers were never fed.
 */
const MATRIX_FACTIONS: Array<{ faction: MatrixRow['cells'][number]['faction']; label: string }> = [
  { faction: 'fleet', label: 'fleet' },
  { faction: 'squero', label: 'squero' },
  { faction: 'pescheria', label: 'pesch.' },
  { faction: 'village', label: 'village' },
  { faction: 'capitaneria', label: 'capit.' },
  { faction: 'hoteliers', label: 'hotels' },
]

/**
 * The comparison matrix: which writers bite in which configuration.
 *
 * One row per seed × season, one cell per faction, each cell a real season
 * settled by the same machinery as the summary above. The cell shows what
 * the season itself earned (drift not included) — a 0 is a writer with
 * nothing to say, and the tooltip carries the core's own reason so the quiet
 * cell can tell itself apart from the broken one.
 */
export function MatrixPanel({ rows }: { rows: MatrixRow[] }): JSX.Element | null {
  if (rows.length === 0) return null
  return (
    <section className="panel">
      <h2>
        Which writers bite <span className="rule">§5.14, §5.12.3 step 7</span>
      </h2>
      <div className="matrix">
        <div className="matrix-row matrix-head">
          <span className="matrix-label">era · zone · seed · season</span>
          <span className="matrix-label">coins</span>
          {MATRIX_FACTIONS.map((f) => (
            <span key={f.faction} className="matrix-label">
              {f.label}
            </span>
          ))}
        </div>
        {rows.map((row) => (
          <div key={`${row.era}-${row.zone}-${row.seed}-${row.season}`} className="matrix-row">
            <span className="matrix-label">
              {row.era} · {row.zone} · {row.seed} · {row.season}
            </span>
            <span className="matrix-coin">{row.coins}</span>
            {MATRIX_FACTIONS.map((f) => {
              const cell = row.cells.find((c) => c.faction === f.faction)!
              return (
                <span
                  key={f.faction}
                  title={cell.reason}
                  className={[
                    'matrix-cell',
                    cell.standing > 0 ? 'matrix-gain' : '',
                    cell.standing < 0 ? 'matrix-loss' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {cell.standing > 0 ? `+${cell.standing}` : cell.standing}
                </span>
              )
            })}
          </div>
        ))}
      </div>
      <p className="hint">
        Three seeds of the pasted one, four seasons, every era and zone the grid asks for, each cell
        a whole day sailed and §5.12.3 settled on a copy. The number is the season&rsquo;s own mark
        on the opinion — drift not included — and the tooltip is the core&rsquo;s reason, so a quiet
        cell says why it is quiet.
      </p>
    </section>
  )
}

/** One line per event, with the paragraph that produced it. */
function eventLine(e: EmittedEvent): string {
  switch (e.type) {
    case 'CARD_REVEALED':
      return `revealed ${e.cardId} (B${e.block - 1})`
    case 'TRAVEL':
      return `travel ${e.direction} ${e.blocks} block(s), ${WIND_NAME[e.wind.direction] ?? ''} ${e.wind.strength}`
    case 'HAUL_DRAWN':
      return `haul: ${e.cards.length} card(s) at B${e.block - 1}`
    case 'HAUL_ABORTED':
      return `haul aborted — ${e.reason}`
    case 'CARD_KEPT':
      return `kept ${e.cardId}`
    case 'CARD_RELEASED':
      return `released ${e.cardId}`
    case 'CARD_DISCARDED':
      return `discarded ${e.cardId} — ${e.reason}`
    case 'STORM':
      return `storm, ${e.damage} damage under ${WIND_NAME[e.wind.direction] ?? ''} ${e.wind.strength}`
    case 'ESCORT_SAILING':
      return e.escorted
        ? e.paired
          ? 'sailed with the Assunta — §5.10 pair'
          : 'a fleet boat sailed with you — §5.2.4.3'
        : 'the fleet did not come out'
    case 'TENSION_CHANGED':
      return `tension ${e.delta >= 0 ? '+' : ''}${e.delta} → ${e.tension}`
    case 'COMPONENT_DAMAGED':
      return `${e.component} −${e.amount}`
    case 'GEAR_WORN':
      return `gear worn to ${e.gear}`
    case 'SCAR_CREATED':
      return `scar on ${e.scar.component} (${e.scar.severity})`
    case 'LEAK':
      return `leak, −${e.stamina} stamina`
    case 'HOLD_FULL':
      return `hold full at ${e.capacity}`
    case 'NIGHT_AT_SEA':
      return `night at sea from B${e.block - 1}`
    case 'ARRIVED':
      return `arrived with ${e.crates} crate(s)${e.beforeMarket ? '' : ' — pescheria closed'}`
    case 'FUEL_SPENT':
      return `${e.coins} coin of fuel, ${e.fuel} left`
    case 'BOAT_SUNK':
      return 'the boat sank'
    case 'FORCED_RETURN':
      return `forced home — ${e.reason}`
    case 'BANK_SHIFT':
      return `${e.group} ${e.delta >= 0 ? '+' : ''}${e.delta} → ${e.health}`
    case 'EVENT_FIRED':
      return `event ${e.eventId}`
    case 'PHASE_CHANGED':
      return `phase → ${e.phase}`
    case 'MEMORY_UNLOCKED':
      return `memory ${e.memoryId}`
    case 'HANDOVER_COMPLETE':
      return `handover out of ${e.era}`
    default:
      return e.type
  }
}

/**
 * The log: one row per step, and under it the events the core emitted.
 *
 * The column that earns its place is the § one. "TRAVEL 3 blocks" saves a
 * grep; "TRAVEL 3 blocks · §5.3.3" tells you which table to go and change, which
 * is the only reason anyone opens a debug tool.
 */
export function EventLog({ lab }: { lab: LabState }): JSX.Element {
  return (
    <section className="panel">
      <h2>
        The log <span className="rule">§13.4</span>
      </h2>
      {/* §12.4 (phase 8): the day is announced as it is written, one polite
          utterance per block, and the region is focusable so a keyboard
          reader can scroll the day without a wheel. */}
      <ol className="log" aria-live="polite" tabIndex={0} aria-label="day log, one row per block">
        {lab.steps.map((s) => (
          <LogRow key={s.index} step={s} />
        ))}
      </ol>
      {lab.stop && (
        <p className="stop" role="status">
          stopped: <b>{lab.stop}</b>
        </p>
      )}
    </section>
  )
}

function LogRow({ step }: { step: LabStep }): JSX.Element {
  // The dawn has spent no block, and it is *not* block 0: block 0 is where the
  // boat starts, and B0 is the first one. Printing `B{block - 1}` on a step
  // whose block is 0 printed "B-1", which is not a place the boat can be.
  const dawn = step.action === null
  return (
    <li className={['log-row', step.block > BLOCKS_PER_DAY ? 'log-night' : ''].join(' ')}>
      <span className="log-block">
        {dawn ? '—' : `B${step.block - 1}`} <i>{step.clock}</i>
      </span>
      <span className="log-action">{step.action ? step.action.type : 'dawn'}</span>
      <span className="log-wind">
        <WindReadout wind={{ direction: step.wind.direction, strength: step.wind.strength }} />
      </span>
      <span className="log-tension">tension {step.tension}</span>
      <ul className="log-events">
        {step.events.length === 0 && <li className="log-empty">—</li>}
        {step.events.map((e, i) => (
          <li key={`${step.index}-${i}`}>
            <b>{e.type}</b> {eventLine(e)}{' '}
            <span className="rule">{EVENT_RULES[e.type] ?? '—'}</span>
          </li>
        ))}
      </ul>
    </li>
  )
}
