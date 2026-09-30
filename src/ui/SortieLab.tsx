/**
 * The M1 debug UI: one sortie, replayable.
 *
 * §15's M1 is "Layer 1 — Sea table: weather, travel, hauls, catch, storms (core
 * + sim + **debug UI**)". The core and the sim existed; this is the third, and
 * it is a debug tool rather than a game: there is no save, no score and no
 * winning, because the milestone that asks for it is the one that builds the
 * table the game will be played on, and a table you cannot watch is a table you
 * can only take on trust from a CSV.
 *
 * The controls are the whole configuration of a day — seed, era, season, zone,
 * crew, pair, engine — and every one of them is a pure function of the others.
 * Paste a seed from a failing report, press play, and watch the same blocks in
 * the same order. That reproducibility is the reason the engine behind this
 * (`lab.ts`) is a plain module with no React in it and its own tests.
 */
import { useCallback, useMemo, useState } from 'react'
import { BLOCKS_PER_DAY } from '../core/balance.js'
import {
  LAB_SEASONS,
  LAB_ZONES,
  createLab,
  matrixSeeds,
  playLab,
  settleLab,
  settleMatrix,
  stepLab,
  zoneDistance,
  zoneDraw,
  type LabConfig,
  type MatrixRow,
} from './lab.js'
import {
  BlockStrip,
  DeckStrip,
  EventLog,
  FactionSummary,
  HoldPanel,
  MatrixPanel,
  SalePanel,
} from './panels.js'
import type { EraId, Season, ZoneId } from '../core/types.js'

const ERAS: EraId[] = ['e1', 'e2', 'e3', 'e4']

const DEFAULT_CONFIG: LabConfig = {
  seed: 'teresina',
  era: 'e1',
  season: 'spring',
  zone: 'sotto_costa',
  crew: ['bepi', 'nina'],
  paired: false,
  engine: false,
  fuel: 0,
}

/** A tank for one crossing. §5.3.3: 1 block a unit under the engine. */
const ENGINE_TANK = 6

export function SortieLab(): JSX.Element {
  const [config, setConfig] = useState<LabConfig>(DEFAULT_CONFIG)
  // The lab is immutable — every step returns a new one — so this is state and
  // not a ref, and React re-renders on each step without the view reaching into
  // the game object to find out what changed.
  const [lab, setLab] = useState(() => createLab(DEFAULT_CONFIG))
  // The matrix is not lab state — it is a table *about* labs, each row a
  // settle of its own — so it lives beside the lab and survives a restart of
  // the day below it.
  const [matrix, setMatrix] = useState<MatrixRow[]>([])

  const restart = useCallback((next: LabConfig) => {
    setConfig(next)
    setLab(createLab(next))
  }, [])

  const patch = useCallback(
    (over: Partial<LabConfig>) => restart({ ...config, ...over }),
    [config, restart],
  )

  const step = useCallback(() => setLab((l) => stepLab(l)), [])
  const play = useCallback(() => setLab((l) => playLab(l)), [])
  const settle = useCallback(() => setLab((l) => settleLab(l)), [])
  // The matrix's grid levers. They start from the configuration shown, and
  // the buttons let the row ask about water the day below never sails: eras
  // because the latent books are waiting for their decades, zones because the
  // far ground is a different catch.
  const [matrixEras, setMatrixEras] = useState<EraId[]>(['e1'])
  const [matrixZones, setMatrixZones] = useState<ZoneId[]>(['sotto_costa'])

  const runMatrix = useCallback(
    (cfg: LabConfig) =>
      setMatrix(settleMatrix(cfg, matrixSeeds(cfg.seed), LAB_SEASONS, matrixEras, matrixZones)),
    [matrixEras, matrixZones],
  )

  const zone = config.zone
  const facts = useMemo(() => ({ distance: zoneDistance(zone), draw: zoneDraw(zone) }), [zone])

  return (
    <div className="lab">
      <header className="lab-head">
        <h1>Sortie lab</h1>
        <p className="tagline">
          M1 — the sea table, one day at a time. Every block, card and coin below came from{' '}
          <code>src/core</code>; nothing here re-implements a rule.
        </p>
      </header>

      <section className="panel">
        <h2>The day you want</h2>
        <div className="controls">
          <label>
            seed
            <input
              type="text"
              value={config.seed}
              onChange={(e) => patch({ seed: e.target.value })}
              spellCheck={false}
            />
          </label>
          <label>
            era
            <select value={config.era} onChange={(e) => patch({ era: e.target.value as EraId })}>
              {ERAS.map((era) => (
                <option key={era} value={era}>
                  {era}
                </option>
              ))}
            </select>
          </label>
          <label>
            season
            <select
              value={config.season}
              onChange={(e) => patch({ season: e.target.value as Season })}
            >
              {LAB_SEASONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            zone
            <select value={config.zone} onChange={(e) => patch({ zone: e.target.value as ZoneId })}>
              {LAB_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z} — {zoneDistance(z)} unit{z === 'sotto_costa' ? '' : 's'}, {zoneDraw(z)}/haul
                </option>
              ))}
            </select>
          </label>
          <label>
            crew
            <select
              value={config.crew.length}
              onChange={(e) => {
                const n = Number(e.target.value)
                const names: LabConfig['crew'] = ['bepi', 'nina', 'tonino'].slice(
                  0,
                  n,
                ) as LabConfig['crew']
                patch({ crew: names })
              }}
            >
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={config.paired}
              onChange={(e) => patch({ paired: e.target.checked })}
            />
            pair (§5.10)
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={config.engine}
              onChange={(e) =>
                patch({ engine: e.target.checked, fuel: e.target.checked ? ENGINE_TANK : 0 })
              }
            />
            engine (§5.16)
          </label>
          <label>
            fuel
            <input
              type="number"
              min={0}
              max={24}
              value={config.fuel}
              disabled={!config.engine}
              onChange={(e) => patch({ fuel: Number(e.target.value) })}
            />
          </label>
        </div>

        <div className="buttons">
          <button type="button" onClick={step} disabled={lab.done}>
            one block
          </button>
          <button type="button" onClick={play} disabled={lab.done}>
            play the sortie
          </button>{' '}
          <button type="button" onClick={settle} disabled={lab.settlement !== null}>
            settle the season (§5.12.3)
          </button>
          <button type="button" onClick={() => runMatrix(config)}>
            which writers bite (3 seeds × 4 seasons × {matrixEras.length} era
            {matrixEras.length === 1 ? '' : 's'} × {matrixZones.length} zone
            {matrixZones.length === 1 ? '' : 's'})
          </button>
        </div>
        <div className="controls">
          <label>
            matrix eras
            <select
              multiple
              value={matrixEras}
              onChange={(e) =>
                setMatrixEras([...e.target.selectedOptions].map((o) => o.value as EraId))
              }
            >
              {ERAS.map((era) => (
                <option key={era} value={era}>
                  {era}
                </option>
              ))}
            </select>
          </label>
          <label>
            matrix zones
            <select
              multiple
              value={matrixZones}
              onChange={(e) =>
                setMatrixZones([...e.target.selectedOptions].map((o) => o.value as ZoneId))
              }
            >
              {LAB_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </label>
          <span className="hint">
            {matrixEras.length * matrixZones.length * 12} seasons per run; cmd/ctrl-click for
            several.
          </span>
          <button type="button" onClick={() => restart(config)}>
            reset
          </button>
        </div>

        {/*
          This line used to do the arithmetic for the player — "*2 units, so N
          blocks for the crossing" — and it was wrong the first time anyone
          pressed the button. §5.3.3 does not price a crossing by distance: it
          prices it by the wind *at each moment*, and a calm costs a sail-only
          boat a block and no ground. The strip below is the honest answer, and
          a hint that contradicts the log it sits above is worse than no hint.
        */}
        <p className="hint">
          §5.3.2 puts <b>{zone}</b> {facts.distance} unit{facts.distance === 1 ? '' : 's'} out and
          draws {facts.draw} a haul, and §5.1 gives the boat {BLOCKS_PER_DAY} blocks. What the
          crossing costs is §5.3.3's wind table, read afresh every block because every block reveals
          a card — so the strip below, not this sentence, is the day's arithmetic.
        </p>
      </section>

      <BlockStrip lab={lab} />
      <DeckStrip lab={lab} />
      <HoldPanel lab={lab} />
      <SalePanel lab={lab} />
      <FactionSummary lab={lab} />
      <MatrixPanel rows={matrix} />
      <EventLog lab={lab} />
    </div>
  )
}
