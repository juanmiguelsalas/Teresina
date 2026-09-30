/**
 * The styleguide: every lab component on one page, phase 0 of
 * docs/UI_MODERNIZATION_PLAN.md.
 *
 * The point of the page is the point of the lab itself: a restyle you cannot
 * see side by side is a restyle you take on trust. So this page renders the
 * real panels — not screenshots, not copies — driven by one deterministic
 * fixture day from `src/core`, the same way the sortie lab is. A styling change
 * that breaks a component breaks it here first, on a page whose only content
 * is the components.
 *
 * The fixture is a winter day under pair and engine because winter is the deck
 * with the most weather in it, and a styleguide full of calm spring cards
 * would review nothing. It is played and settled so the sale, the factions and
 * the matrix have something true to show.
 */
import paletteColors from '../../content/art/palette.json'
import type { Wind, WindDirection } from '../core/types.js'
import { SettingsToggles } from './ThemeToggle.js'
import {
  BlockStrip,
  DeckStrip,
  EventLog,
  FactionSummary,
  HoldPanel,
  MatrixPanel,
  SalePanel,
  WindReadout,
} from './panels.js'
import {
  createLab,
  LAB_SEASONS,
  matrixSeeds,
  playLab,
  settleLab,
  settleMatrix,
  type LabConfig,
  type LabState,
  type MatrixRow,
} from './lab.js'

const STYLEGUIDE_CONFIG: LabConfig = {
  // A seed that plays through to the market with crates to sell — the fixture
  // must show SalePanel too, and the first choice ("styleguide") ended the day
  // stranded with an empty hold. Verified against src/core, not assumed.
  seed: 'bora',
  era: 'e1',
  season: 'winter',
  zone: 'mezzo',
  crew: ['bepi', 'nina', 'tonino'],
  paired: true,
  engine: true,
  fuel: 6,
}

/** Played to the stop and settled, so every panel has content. */
const FIXTURE_LAB: LabState = settleLab(playLab(createLab(STYLEGUIDE_CONFIG)))

/** Two zones of matrix, enough rows to show gains and losses together. */
const FIXTURE_MATRIX: MatrixRow[] = settleMatrix(
  // Solo: §5.10 forbids pair fishing in sotto_costa, and the matrix sweeps
  // that zone, so the paired fixture day must not be the matrix's config.
  { ...STYLEGUIDE_CONFIG, paired: false },
  matrixSeeds(STYLEGUIDE_CONFIG.seed),
  LAB_SEASONS,
  ['e1'],
  ['sotto_costa', 'mezzo'],
)

const WINDS: Wind[] = (
  [
    ['maestrale', 2],
    ['bora', 3],
    ['scirocco', 1],
    ['garbino', 1],
    ['calm', 0],
  ] as [WindDirection, number][]
).map(([direction, strength]) => ({ direction, strength }))

export function StyleguidePage(): JSX.Element {
  return (
    <div className="app">
      <SettingsToggles />
      <main className="title">
        <h1>Styleguide</h1>
        <p className="tagline">
          Every lab component, driven by the real core on one fixture day — the review surface for
          the UI modernization (docs/UI_MODERNIZATION_PLAN.md).
        </p>
        <p className="milestone">phase 0 — the review surface</p>
      </main>

      <div className="lab">
        <section className="panel">
          <h2>
            The palette <span className="rule">§10.2</span>
          </h2>
          <div className="sg-swatches">
            {paletteColors.colors.map((c) => (
              <figure className="sg-swatch" key={c.name} title={`${c.use} — from ${c.minEra}`}>
                <span className="sg-chip" style={{ background: c.hex }} />
                <figcaption>
                  {c.name}
                  <br />
                  {c.hex}
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="hint">
            The closed twelve from <code>content/art/palette.json</code>, the single source of
            truth. The stylesheet may only consume these by variable.
          </p>
        </section>

        <section className="panel">
          <h2>
            The winds <span className="rule">§5.2.1</span>
          </h2>
          <div className="sg-wind">
            {WINDS.map((w) => (
              <WindReadout key={w.direction} wind={w} />
            ))}
          </div>
        </section>

        <BlockStrip lab={FIXTURE_LAB} />
        <DeckStrip lab={FIXTURE_LAB} />
        <HoldPanel lab={FIXTURE_LAB} />
        <SalePanel lab={FIXTURE_LAB} />
        <FactionSummary lab={FIXTURE_LAB} />
        <MatrixPanel rows={FIXTURE_MATRIX} />
        <EventLog lab={FIXTURE_LAB} />
      </div>
    </div>
  )
}
