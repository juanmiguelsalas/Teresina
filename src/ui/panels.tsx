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
  const { strings } = useTranslation()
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
            ? strings.panels.nightTooltip.replace('{clock}', blockClock(b))
            : strings.panels.dayTooltip
                .replace('{clock}', blockClock(b))
                .replace('{b}', String(b - 1))
        }
      >
        <span className="block-id">B{b - 1}</span>
        <span className="block-clock">{blockClock(b)}</span>
        {night && (
          <span className="block-night-mark">
            <Moon size={9} aria-hidden="true" /> {strings.panels.nightMark}
          </span>
        )}
      </div>,
    )
  }
  return (
    <section className="panel">
      <h2>
        {strings.panels.dayTitle} <span className="rule">§5.1, §3.2</span>
      </h2>
      <div className="blocks">{blocks}</div>
      <p className="hint">{strings.panels.dayHint}</p>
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
  const { strings } = useTranslation()
  return (
    <section className="panel">
      <h2>
        {strings.panels.deckTitle} <span className="rule">§5.2.3</span>
      </h2>
      <div className="forecast">
        {lab.forecast.top3.map((id, i) => {
          const up = lab.forecast.revealedAt.includes(i)
          return (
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
              c.faceUp
                ? `${c.id} — ${strings.panels.faceUpForecast}`
                : c.drawn
                  ? c.id
                  : strings.panels.faceDownForecast
            }
          >
            {c.drawn ? <CardFace id={c.id} compact /> : <span className="deck-index">{i + 1}</span>}
          </div>
        ))}
      </div>
      <p className="hint">
        {strings.panels.deckHint.replace('{count}', String(lab.deck.length))}
        {lab.deckWrapped && (
          <>
            {' '}
            <b>{strings.panels.deckWrapped}</b>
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
          : strings.panels.keepsWind}
        {' · '}
        {c.tension >= 0 ? `+${c.tension}` : c.tension} {strings.panels.tensionPoints}
      </span>
    </div>
  )
}

/** The hold, the crew and the diesel: what the boat is carrying. */
export function HoldPanel({ lab }: { lab: LabState }): JSX.Element {
  const { strings } = useTranslation()
  const sortie = lab.game.sortie
  const hold = sortie?.hold ?? []
  const pool = sortie?.staminaMax ?? staminaPool(lab.config.crew.length)
  return (
    <section className="panel">
      <h2>
        {strings.panels.boatTitle} <span className="rule">§5.3.5, §5.16</span>
      </h2>
      <dl className="facts">
        <dt>{strings.common.phase}</dt>
        <dd>{sortie?.phase ?? strings.panels.ashore}</dd>
        <dt>{strings.panels.distFromPort}</dt>
        <dd>
          {sortie?.distanceFromPort ?? 0} {strings.lab.units}
        </dd>
        <dt>{strings.common.stamina}</dt>
        <dd>
          {sortie?.stamina ?? pool} / {pool}
        </dd>
        <dt>{strings.lab.fuel}</dt>
        <dd>
          {sortie?.fuel ?? 0} {strings.common.blocks}
        </dd>
        <dt>{strings.common.hold}</dt>
        <dd>
          {hold.length} {strings.common.crates} —{' '}
          {hold.length === 0 ? strings.panels.emptyHold : hold.map((c) => c.cardId).join(', ')}
        </dd>
        <dt>{strings.logbook.boat.gear}</dt>
        <dd>{lab.game.boat.condition.gear}</dd>
        <dt>{strings.sea.windAndWeather}</dt>
        <dd>
          {sortie ? (
            <WindRose wind={sortie.prevailingWind} />
          ) : (
            <span className="instrument-reading">{strings.panels.ashoreNoSky}</span>
          )}
        </dd>
        <dt>{strings.sea.seaTension}</dt>
        <dd>
          <TensionGauge tension={sortie?.tension ?? 0} />
        </dd>
        <dt>{strings.panels.banks}</dt>
        <dd>
          <BankSparks banks={lab.game.banks} />
        </dd>
      </dl>
      <p className="hint">{strings.panels.boatHint}</p>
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
  const { strings } = useTranslation()
  const f = line.breakdown
  return (
    <li
      className="sale-row"
      title={`${line.crateId} — ${line.breakdown.total} ${strings.common.coins}`}
    >
      <span className="sale-buyer">
        {strings.market.buyers[line.buyer] ?? BUYER_NAME[line.buyer] ?? line.buyer}
      </span>
      <span className="sale-coins">
        {line.coins.toFixed(1)} <i>{strings.common.coins}</i>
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
 */
export function SalePanel({ lab }: { lab: LabState }): JSX.Element | null {
  const { strings } = useTranslation()
  const sale = lab.settlement?.sale
  if (!sale) return null
  return (
    <section className="panel">
      <h2>
        {strings.panels.saleTitle} <span className="rule">§5.6</span>
      </h2>
      <ul className="sales">
        {sale.lines.map((line, i) => (
          <SaleRow key={`${line.crateId}-${i}`} line={line} />
        ))}
      </ul>
      <p className="hint">
        {sale.coins} {strings.panels.saleLanded}
        {sale.spoiled.length > 0 && (
          <>
            {' '}
            {sale.spoiled.length} {strings.panels.saleSpoiled}
          </>
        )}
        {sale.unsold.length > 0 && (
          <>
            {' '}
            {sale.unsold.length} {strings.panels.saleUnsold} — {sale.unsold[0]!.reason}.
          </>
        )}
      </p>
    </section>
  )
}

/**
 * §5.14's six opinions, read off the settlement report the core returned.
 */
export function FactionSummary({ lab }: { lab: LabState }): JSX.Element | null {
  const { strings } = useTranslation()
  const settlement = lab.settlement
  if (!settlement) return null
  const row = (f: FactionView): JSX.Element => (
    <div className="faction" title={f.reason}>
      <span className="faction-name">
        {strings.logbook.creditors[f.faction as keyof typeof strings.logbook.creditors] ??
          strings.logbook.reputation[f.faction as keyof typeof strings.logbook.reputation] ??
          f.faction}
      </span>
      <span className="faction-values">
        {f.before} → {f.after}
        {f.standing !== 0 && (
          <b className="faction-standing">
            {' '}
            ({f.standing > 0 ? '+' : ''}
            {f.standing} {strings.panels.standing})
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
        {strings.panels.opinionsTitle} <span className="rule">§5.14, §5.12.3 step 7</span>
      </h2>
      <div className="factions">{settlement.rows.map(row)}</div>
      <p className="hint">{strings.panels.opinionsHint}</p>
    </section>
  )
}

/**
 * The faction columns of the matrix, with the § of the writers that bite in
 * each.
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
 */
export function MatrixPanel({ rows }: { rows: MatrixRow[] }): JSX.Element | null {
  const { strings } = useTranslation()
  if (rows.length === 0) return null
  return (
    <section className="panel">
      <h2>
        {strings.panels.matrixTitle} <span className="rule">§5.14, §5.12.3 step 7</span>
      </h2>
      <div className="matrix">
        <div className="matrix-row matrix-head">
          <span className="matrix-label">{strings.panels.matrixHeader}</span>
          <span className="matrix-label">{strings.common.coins}</span>
          {MATRIX_FACTIONS.map((f) => (
            <span key={f.faction} className="matrix-label">
              {strings.logbook.creditors[f.faction as keyof typeof strings.logbook.creditors] ??
                strings.logbook.reputation[f.faction as keyof typeof strings.logbook.reputation] ??
                f.label}
            </span>
          ))}
        </div>
        {rows.map((row) => (
          <div key={`${row.era}-${row.zone}-${row.seed}-${row.season}`} className="matrix-row">
            <span className="matrix-label">
              {row.era} · {row.zone} · {row.seed} ·{' '}
              {strings.common.seasons[row.season] ?? row.season}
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
      <p className="hint">{strings.panels.matrixHint}</p>
    </section>
  )
}

/** One line per event, with the paragraph that produced it. */
function eventLine(e: EmittedEvent, strings: ReturnType<typeof useTranslation>['strings']): string {
  const ev = strings.panels.events
  switch (e.type) {
    case 'CARD_REVEALED':
      return ev.revealed.replace('{cardId}', e.cardId).replace('{block}', String(e.block - 1))
    case 'TRAVEL':
      return ev.travel
        .replace('{direction}', e.direction)
        .replace('{blocks}', String(e.blocks))
        .replace('{wind}', WIND_NAME[e.wind.direction] ?? '')
        .replace('{strength}', String(e.wind.strength))
    case 'HAUL_DRAWN':
      return ev.haulDrawn
        .replace('{count}', String(e.cards.length))
        .replace('{block}', String(e.block - 1))
    case 'HAUL_ABORTED':
      return ev.haulAborted.replace('{reason}', e.reason)
    case 'CARD_KEPT':
      return ev.kept.replace('{cardId}', e.cardId)
    case 'CARD_RELEASED':
      return ev.released.replace('{cardId}', e.cardId)
    case 'CARD_DISCARDED':
      return ev.discarded.replace('{cardId}', e.cardId).replace('{reason}', e.reason)
    case 'STORM':
      return ev.storm
        .replace('{damage}', String(e.damage))
        .replace('{wind}', WIND_NAME[e.wind.direction] ?? '')
        .replace('{strength}', String(e.wind.strength))
    case 'ESCORT_SAILING':
      return e.escorted ? (e.paired ? ev.escortPaired : ev.escortFleet) : ev.escortNone
    case 'TENSION_CHANGED':
      return ev.tensionChanged
        .replace('{delta}', `${e.delta >= 0 ? '+' : ''}${e.delta}`)
        .replace('{tension}', String(e.tension))
    case 'COMPONENT_DAMAGED':
      return ev.componentDamaged
        .replace('{component}', e.component)
        .replace('{amount}', String(e.amount))
    case 'GEAR_WORN':
      return ev.gearWorn.replace('{gear}', String(e.gear))
    case 'SCAR_CREATED':
      return ev.scarCreated
        .replace('{component}', e.scar.component)
        .replace('{severity}', e.scar.severity)
    case 'LEAK':
      return ev.leak.replace('{stamina}', String(e.stamina))
    case 'HOLD_FULL':
      return ev.holdFull.replace('{capacity}', String(e.capacity))
    case 'NIGHT_AT_SEA':
      return ev.nightAtSea.replace('{block}', String(e.block - 1))
    case 'ARRIVED':
      return ev.arrived
        .replace('{crates}', String(e.crates))
        .replace('{closed}', e.beforeMarket ? '' : ev.arrivedClosed)
    case 'FUEL_SPENT':
      return ev.fuelSpent.replace('{coins}', String(e.coins)).replace('{fuel}', String(e.fuel))
    case 'BOAT_SUNK':
      return ev.boatSunk
    case 'FORCED_RETURN':
      return ev.forcedReturn.replace('{reason}', e.reason)
    case 'BANK_SHIFT':
      return ev.bankShift
        .replace('{group}', e.group)
        .replace('{delta}', `${e.delta >= 0 ? '+' : ''}${e.delta}`)
        .replace('{health}', String(e.health))
    case 'EVENT_FIRED':
      return ev.eventFired.replace('{eventId}', e.eventId)
    case 'PHASE_CHANGED':
      return ev.phaseChanged.replace('{phase}', e.phase)
    case 'MEMORY_UNLOCKED':
      return ev.memoryUnlocked.replace('{memoryId}', e.memoryId)
    case 'HANDOVER_COMPLETE':
      return ev.handoverComplete.replace('{era}', e.era)
    default:
      return e.type
  }
}

/**
 * The log: one row per step, and under it the events the core emitted.
 */
export function EventLog({ lab }: { lab: LabState }): JSX.Element {
  const { strings } = useTranslation()
  return (
    <section className="panel">
      <h2>
        {strings.panels.logTitle} <span className="rule">§13.4</span>
      </h2>
      <ol className="log" aria-live="polite" tabIndex={0} aria-label={strings.panels.ariaDayLog}>
        {lab.steps.map((s) => (
          <LogRow key={s.index} step={s} strings={strings} />
        ))}
      </ol>
      {lab.stop && (
        <p className="stop" role="status">
          {strings.panels.stopped}: <b>{lab.stop}</b>
        </p>
      )}
    </section>
  )
}

function LogRow({
  step,
  strings,
}: {
  step: LabStep
  strings: ReturnType<typeof useTranslation>['strings']
}): JSX.Element {
  const dawn = step.action === null
  return (
    <li className={['log-row', step.block > BLOCKS_PER_DAY ? 'log-night' : ''].join(' ')}>
      <span className="log-block">
        {dawn ? '—' : `B${step.block - 1}`} <i>{step.clock}</i>
      </span>
      <span className="log-action">
        {step.action ? step.action.type : strings.panels.dawnAction}
      </span>
      <span className="log-wind">
        <WindReadout wind={{ direction: step.wind.direction, strength: step.wind.strength }} />
      </span>
      <span className="log-tension">
        {strings.panels.tensionPoints} {step.tension}
      </span>
      <ul className="log-events">
        {step.events.length === 0 && <li className="log-empty">—</li>}
        {step.events.map((e, i) => (
          <li key={`${step.index}-${i}`}>
            <b>{e.type}</b> {eventLine(e, strings)}{' '}
            <span className="rule">{EVENT_RULES[e.type] ?? '—'}</span>
          </li>
        ))}
      </ul>
    </li>
  )
}
