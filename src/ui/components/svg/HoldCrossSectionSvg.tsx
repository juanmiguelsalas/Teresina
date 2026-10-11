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
const HULL_CENTER_X = 120

// Standard crate dimensions for normal hold capacities (<= 10)
const CRATE_STANDARD_W = 28
const CRATE_STANDARD_H = 16
const GAP_STANDARD_X = 4
const GAP_STANDARD_Y = 3

// Compact crate dimensions for large hold capacities (> 10)
const CRATE_COMPACT_W = 25
const CRATE_COMPACT_H = 15
const GAP_COMPACT_X = 3
const GAP_COMPACT_Y = 3

interface SlotLayout {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/**
 * Calculates hold slot coordinates confined within hull frames.
 */
function calcHoldLayout(capacity: number): SlotLayout[] {
  if (capacity <= 0) {
    return []
  }

  let rowCounts: number[]
  let w = CRATE_STANDARD_W
  let h = CRATE_STANDARD_H
  let gapX = GAP_STANDARD_X
  let gapY = GAP_STANDARD_Y
  let startY = 50

  if (capacity <= 4) {
    rowCounts = [Math.ceil(capacity / 2), Math.floor(capacity / 2)]
    startY = 68
    gapY = 5
  } else if (capacity <= 6) {
    rowCounts = [Math.ceil(capacity / 2), Math.floor(capacity / 2)]
    startY = 62
    gapY = 5
  } else if (capacity <= 8) {
    rowCounts = [3, 3, capacity - 6]
    startY = 50
  } else if (capacity <= 10) {
    rowCounts = [4, 3, capacity - 7]
    startY = 50
  } else {
    w = CRATE_COMPACT_W
    h = CRATE_COMPACT_H
    gapX = GAP_COMPACT_X
    gapY = GAP_COMPACT_Y
    startY = 48
    rowCounts = [4, 4, capacity - 8]
  }

  const positions: SlotLayout[] = []
  let currentY = startY

  for (const count of rowCounts) {
    if (count <= 0) {
      continue
    }

    const rowWidth = count * w + (count - 1) * gapX
    const rowStartX = HULL_CENTER_X - rowWidth / 2

    for (let c = 0; c < count; c++) {
      positions.push({
        x: Math.round(rowStartX + c * (w + gapX)),
        y: currentY,
        width: w,
        height: h,
      })
    }

    currentY += h + gapY
  }

  return positions
}

export function HoldCrossSectionSvg({
  crates,
  capacity = DEFAULT_HOLD_CAPACITY,
  className = '',
}: HoldCrossSectionSvgProps): JSX.Element {
  const isFull = crates.length >= capacity
  const slots = Array.from({ length: capacity }, (_, i) => crates[i])
  const layout = calcHoldLayout(capacity)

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
          d="M 16 38 C 22 72, 42 108, 68 112 L 172 112 C 198 108, 218 72, 224 38 L 230 40 C 222 78, 200 114, 172 118 L 68 118 C 40 114, 18 78, 10 40 Z"
          fill="url(#woodGrain)"
          stroke="currentColor"
          strokeWidth="1.8"
          className="text-primary fill-surface-container-high"
        />

        {/* Flat Bottom Keel plank (Paramezzale) */}
        <rect x="66" y="112" width="108" height="6" fill="currentColor" className="text-primary" />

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
          d="M 44 44 Q 52 80 70 106"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          className="text-outline-variant"
        />
        <path
          d="M 196 44 Q 188 80 170 106"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          className="text-outline-variant"
        />

        {/* Crate Slots Matrix in the Hold */}
        <g data-testid="cargo-matrix">
          {slots.map((crate, idx) => {
            const pos = layout[idx]
            if (!pos) {
              return null
            }

            const { x, y, width, height } = pos
            if (!crate) {
              return (
                <g key={idx} transform={`translate(${x}, ${y})`}>
                  <rect
                    width={width}
                    height={height}
                    rx="2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    className="text-outline-variant/60"
                  />
                  <text
                    x={width / 2}
                    y={height / 2 + 3}
                    textAnchor="middle"
                    fontSize={width < CRATE_STANDARD_W ? 7 : 7.5}
                    className="fill-outline-variant font-mono"
                  >
                    VUO
                  </text>
                </g>
              )
            }

            const isCompact = width < CRATE_STANDARD_W
            const iconWidth = isCompact ? 16 : 18
            const iconHeight = isCompact ? 12 : 14
            const badgeW = isCompact ? 7.5 : 8.5
            const badgeH = isCompact ? 7 : 7.5
            const badgeX = width - badgeW - 1.5

            return (
              <g
                key={idx}
                transform={`translate(${x}, ${y})`}
                data-crate-species={crate.species}
                data-crate-size={crate.size}
              >
                {/* Wooden fish crate */}
                <rect
                  width={width}
                  height={height}
                  rx="2"
                  className="fill-surface-container stroke-primary"
                  strokeWidth="1.2"
                />
                {/* Horizontal crate slats */}
                <line
                  x1="2"
                  y1={height * 0.33}
                  x2={width - 2}
                  y2={height * 0.33}
                  stroke="currentColor"
                  strokeWidth="0.5"
                  className="text-outline-variant"
                />
                <line
                  x1="2"
                  y1={height * 0.67}
                  x2={width - 2}
                  y2={height * 0.67}
                  stroke="currentColor"
                  strokeWidth="0.5"
                  className="text-outline-variant"
                />

                {/* Fish silhouette icon inside crate */}
                <foreignObject x="1.5" y="1" width={iconWidth} height={iconHeight}>
                  <div className="flex h-full w-full items-center justify-center text-primary">
                    <FishArtSvg
                      speciesId={crate.species}
                      size={FishSvgSize.Small}
                      className={isCompact ? 'w-3.5 h-2' : 'w-4 h-2.5'}
                    />
                  </div>
                </foreignObject>

                {/* Size tag */}
                <rect
                  x={badgeX}
                  y="1.5"
                  width={badgeW}
                  height={badgeH}
                  rx="1"
                  className="fill-primary-fixed stroke-primary"
                  strokeWidth="0.5"
                />
                <text
                  x={badgeX + badgeW / 2}
                  y={height < CRATE_STANDARD_H ? 7 : 7.5}
                  textAnchor="middle"
                  fontSize={isCompact ? 5.5 : 6}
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
