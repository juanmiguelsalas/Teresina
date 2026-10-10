/**
 * HoldCrossSectionSvg: Naval architectural cross-section of the Bragozzo hull.
 * Visualizes cargo hold capacity, stowed fish crates, and bilge space.
 */

import type { SortieCrate } from '../../../core/types.js'
import { FishArtSvg, FishSvgSize } from './FishArtSvg.js'

export interface HoldCrossSectionSvgProps {
  readonly crates: readonly SortieCrate[]
  readonly capacity?: number
  readonly className?: string
}

const DEFAULT_HOLD_CAPACITY = 6
const CRATE_WIDTH = 34
const CRATE_HEIGHT = 18

export function HoldCrossSectionSvg({
  crates,
  capacity = DEFAULT_HOLD_CAPACITY,
  className = '',
}: HoldCrossSectionSvgProps): JSX.Element {
  const isFull = crates.length >= capacity
  const slots = Array.from({ length: capacity }, (_, i) => crates[i])

  return (
    <div className={`flex flex-col items-center gap-space-xs ${className}`}>
      {/* Header telemetry */}
      <div className="flex w-full items-center justify-between px-space-xs font-mono text-xs">
        <span className="text-secondary uppercase tracking-wider">Stiva di Carico (Bragozzo)</span>
        <div className="flex items-center gap-space-xs">
          {isFull && (
            <span className="rounded bg-error/15 px-space-xs py-space-xs text-xs font-bold text-error">
              STIVA COLMA
            </span>
          )}
          <span className="font-bold text-on-surface">{`${crates.length} / ${capacity}`}</span>
        </div>
      </div>

      <svg
        viewBox="0 0 240 120"
        className="w-full max-w-md select-none rounded border border-outline-variant/40 bg-surface-container-lowest p-space-xs"
        data-testid="hold-cross-section"
        aria-label={`Sezione stiva del Bragozzo: ${crates.length} casse su ${capacity}`}
      >
        <defs>
          <pattern id="woodGrain" width="20" height="20" patternUnits="userSpaceOnUse">
            <line
              x1="0"
              y1="0"
              x2="20"
              y2="0"
              stroke="currentColor"
              strokeWidth="0.5"
              opacity="0.1"
            />
            <line
              x1="0"
              y1="10"
              x2="20"
              y2="10"
              stroke="currentColor"
              strokeWidth="0.5"
              opacity="0.1"
            />
          </pattern>
        </defs>

        {/* Waterline background indicator */}
        <line
          x1="4"
          y1="36"
          x2="236"
          y2="36"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="6 4"
          className="text-secondary/40"
        />
        <text x="10" y="32" fontSize={7} className="fill-secondary/60 font-mono">
          LINEA DI GALLEGGIAMENTO
        </text>

        {/* Hull Cross-Section (Flat bottom bragozzo with flared sides) */}
        <path
          d="M 16 38 C 24 82, 52 110, 80 112 L 160 112 C 188 110, 216 82, 224 38 L 230 40 C 220 88, 190 116, 160 118 L 80 118 C 50 116, 20 88, 10 40 Z"
          fill="url(#woodGrain)"
          stroke="currentColor"
          strokeWidth="1.8"
          className="text-primary fill-surface-container-high"
        />

        {/* Flat Bottom Keel plank (Paramezzale) */}
        <rect x="76" y="112" width="88" height="6" fill="currentColor" className="text-primary" />

        {/* Deck line and cargo hatch opening (Boccaporto) */}
        <line
          x1="16"
          y1="38"
          x2="68"
          y2="38"
          stroke="currentColor"
          strokeWidth="2.5"
          className="text-primary"
        />
        <line
          x1="172"
          y1="38"
          x2="224"
          y2="38"
          stroke="currentColor"
          strokeWidth="2.5"
          className="text-primary"
        />
        <path
          d="M 68 38 L 68 32 L 172 32 L 172 38"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="text-primary"
        />
        <text x="120" y="28" textAnchor="middle" fontSize={7} className="fill-outline font-mono">
          BOCCAPORTO
        </text>

        {/* Hold framing ribs (Costole interne) */}
        <path
          d="M 46 44 Q 58 84 84 104"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          className="text-outline-variant"
        />
        <path
          d="M 194 44 Q 182 84 156 104"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          className="text-outline-variant"
        />

        {/* Crate Slots Matrix in the Hold */}
        <g transform="translate(42, 54)">
          {slots.map((crate, idx) => {
            // 2 rows layout (up to 3 or 4 per row)
            const cols = Math.ceil(capacity / 2)
            const col = idx % cols
            const row = Math.floor(idx / cols)
            const x = col * (CRATE_WIDTH + 8) + 6
            const y = row * (CRATE_HEIGHT + 6) + 4

            if (!crate) {
              return (
                <g key={idx} transform={`translate(${x}, ${y})`}>
                  <rect
                    width={CRATE_WIDTH}
                    height={CRATE_HEIGHT}
                    rx="2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    className="text-outline-variant/60"
                  />
                  <text
                    x={CRATE_WIDTH / 2}
                    y={CRATE_HEIGHT / 2 + 3}
                    textAnchor="middle"
                    fontSize={8}
                    className="fill-outline-variant font-mono"
                  >
                    VUO
                  </text>
                </g>
              )
            }

            return (
              <g
                key={idx}
                transform={`translate(${x}, ${y})`}
                data-crate-species={crate.species}
                data-crate-size={crate.size}
              >
                {/* Wooden fish crate */}
                <rect
                  width={CRATE_WIDTH}
                  height={CRATE_HEIGHT}
                  rx="2"
                  className="fill-surface-container stroke-primary"
                  strokeWidth="1.4"
                />
                {/* Horizontal crate slats */}
                <line
                  x1="2"
                  y1="6"
                  x2={CRATE_WIDTH - 2}
                  y2="6"
                  stroke="currentColor"
                  strokeWidth="0.6"
                  className="text-outline-variant"
                />
                <line
                  x1="2"
                  y1="12"
                  x2={CRATE_WIDTH - 2}
                  y2="12"
                  stroke="currentColor"
                  strokeWidth="0.6"
                  className="text-outline-variant"
                />

                {/* Fish silhouette icon inside crate */}
                <foreignObject x="2" y="1" width="22" height="16">
                  <div className="flex h-full w-full items-center justify-center text-primary">
                    <FishArtSvg
                      speciesId={crate.species}
                      size={FishSvgSize.Small}
                      className="w-5 h-3"
                    />
                  </div>
                </foreignObject>

                {/* Size tag */}
                <rect
                  x={CRATE_WIDTH - 11}
                  y="2"
                  width="9"
                  height="8"
                  rx="1"
                  className="fill-primary-fixed stroke-primary"
                  strokeWidth="0.6"
                />
                <text
                  x={CRATE_WIDTH - 6.5}
                  y={8.5}
                  textAnchor="middle"
                  fontSize={6.5}
                  className="fill-primary font-mono font-bold"
                >
                  {crate.size}
                </text>
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}
