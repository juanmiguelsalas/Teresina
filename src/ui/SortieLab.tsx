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
import { useTranslation } from '../i18n/index.js'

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
  const { strings } = useTranslation()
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
        <h1>{strings.lab.title}</h1>
        <p className="tagline">{strings.lab.subTagline}</p>
      </header>

      <section className="panel">
        <h2>{strings.lab.configTitle}</h2>
        <div className="controls">
          <label>
            {strings.lab.seed}
            <input
              type="text"
              value={config.seed}
              onChange={(e) => patch({ seed: e.target.value })}
              spellCheck={false}
            />
          </label>
          <label>
            {strings.lab.era}
            <select value={config.era} onChange={(e) => patch({ era: e.target.value as EraId })}>
              {ERAS.map((era) => (
                <option key={era} value={era}>
                  {era}
                </option>
              ))}
            </select>
          </label>
          <label>
            {strings.lab.season}
            <select
              value={config.season}
              onChange={(e) => patch({ season: e.target.value as Season })}
            >
              {LAB_SEASONS.map((s) => (
                <option key={s} value={s}>
                  {strings.common.seasons[s] ?? s}
                </option>
              ))}
            </select>
          </label>
          <label>
            {strings.lab.zone}
            <select value={config.zone} onChange={(e) => patch({ zone: e.target.value as ZoneId })}>
              {LAB_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z} — {zoneDistance(z)}{' '}
                  {zoneDistance(z) === 1 ? strings.lab.unit : strings.lab.units},{' '}
                  {zoneDraw(z)}
                  {strings.lab.perHaul}
                </option>
              ))}
            </select>
          </label>
          <label>
            {strings.lab.crew}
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
            {strings.lab.pair}
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={config.engine}
              onChange={(e) =>
                patch({ engine: e.target.checked, fuel: e.target.checked ? ENGINE_TANK : 0 })
              }
            />
            {strings.lab.engine}
          </label>
          <label>
            {strings.lab.fuel}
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
            {strings.lab.oneBlock}
          </button>
          <button type="button" onClick={play} disabled={lab.done}>
            {strings.lab.playSortie}
          </button>{' '}
          <button type="button" onClick={settle} disabled={lab.settlement !== null}>
            {strings.lab.settleSeason}
          </button>
          <button type="button" onClick={() => runMatrix(config)}>
            {strings.lab.whichWriters} (3 {strings.lab.seed}s × 4 {strings.lab.season}s ×{' '}
            {matrixEras.length} {strings.lab.era}
            {matrixEras.length === 1 ? '' : 's'} × {matrixZones.length} {strings.lab.zone}
            {matrixZones.length === 1 ? '' : 's'})
          </button>
        </div>
        <div className="controls">
          <label>
            {strings.lab.matrixEras}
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
            {strings.lab.matrixZones}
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
            {matrixEras.length * matrixZones.length * 12} {strings.lab.matrixHint}
          </span>
          <button type="button" onClick={() => restart(config)}>
            {strings.lab.reset}
          </button>
        </div>

        <p className="hint">
          {strings.lab.zoneFactHint
            .replace('{zone}', zone)
            .replace('{distance}', String(facts.distance))
            .replace(
              '{units}',
              facts.distance === 1 ? strings.lab.unit : strings.lab.units,
            )
            .replace('{draw}', String(facts.draw))
            .replace('{blocks}', String(BLOCKS_PER_DAY))}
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
