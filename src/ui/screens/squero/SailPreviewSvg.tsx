/**
 * Procedural SVG Lug Sail Preview Component (Vela al Terzo).
 * Renders canvas texture, cloth seams, reef points, patterns, and heraldic charges.
 */

import { useId } from 'react'
import type { SailDesign } from '../../../core/types.js'
import { fromSailSymbol, sailColorFillClass } from './heraldic.js'
import { HeraldicEmblemArt } from './HeraldicEmblemArt.js'

export interface SailPreviewSvgProps {
  readonly sail: SailDesign
  readonly ariaLabel?: string
  readonly isForesail?: boolean
  readonly monogram?: string
}

const SAIL_PATH = 'M 68 98 L 342 46 L 318 420 L 100 440 Z'

/* Vertical sail cloth seam intervals (ferzi di canapa olona) */
const SEAM_X_COORDS = [125, 185, 245, 300] as const

export function SailPreviewSvg({
  sail,
  ariaLabel = 'Boceto de vela al tercio',
  isForesail = false,
  monogram = 'TS',
}: SailPreviewSvgProps): JSX.Element {
  const clipId = useId()
  const baseFill = sailColorFillClass(sail.baseColor)
  const patternFill = sailColorFillClass(sail.patternColor)
  const emblem = fromSailSymbol(sail.symbol)

  const emblemY =
    sail.symbolPosition === 'upper' ? 160 : sail.symbolPosition === 'lower' ? 320 : 235
  const emblemX = 205

  return (
    <svg
      className="h-auto w-full max-w-md select-none"
      viewBox="0 0 400 480"
      fill="none"
      role="img"
      aria-label={ariaLabel}
      data-testid={isForesail ? 'foresail-preview-svg' : 'mainsail-preview-svg'}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={SAIL_PATH} />
        </clipPath>
      </defs>

      {/* Yard spar (Antenna superiore in legno d'abete) */}
      <line
        x1="55"
        y1="92"
        x2="355"
        y2="40"
        className="stroke-on-surface-variant"
        strokeWidth="9"
        strokeLinecap="round"
      />

      {/* Clipped Canvas Cloth & Patterns */}
      <g clipPath={`url(#${clipId})`}>
        {/* Base Canvas */}
        <rect width="400" height="480" className={baseFill} />

        {/* Heraldic Geometric Patterns */}
        {sail.pattern === 'bands_2' && (
          <path
            d="M 60 190 L 350 135 L 340 270 L 70 320 Z"
            className={patternFill}
            opacity="0.95"
          />
        )}

        {sail.pattern === 'bands_3' && (
          <>
            <path
              d="M 50 130 L 350 80 L 350 170 L 60 215 Z"
              className={patternFill}
              opacity="0.95"
            />
            <path
              d="M 70 270 L 340 220 L 330 350 L 80 390 Z"
              className={patternFill}
              opacity="0.95"
            />
          </>
        )}

        {sail.pattern === 'vertical_split' && (
          <rect x="205" y="0" width="200" height="480" className={patternFill} opacity="0.95" />
        )}

        {sail.pattern === 'diagonal' && (
          <polygon points="68,98 342,46 100,440" className={patternFill} opacity="0.95" />
        )}

        {sail.pattern === 'quarters' && (
          <>
            <polygon points="68,98 205,72 205,240 84,240" className={patternFill} opacity="0.95" />
            <polygon
              points="205,240 330,240 318,420 205,420"
              className={patternFill}
              opacity="0.95"
            />
          </>
        )}

        {sail.pattern === 'border' && (
          <path
            d={SAIL_PATH}
            className={`${patternFill} stroke-current`}
            strokeWidth="38"
            fill="none"
            opacity="0.95"
          />
        )}
      </g>

      {/* Outer Sail Hem Border */}
      <path d={SAIL_PATH} className="stroke-on-surface-variant" strokeWidth="2.5" />

      {/* Vertical Cloth Seams (Cuciture dei ferzi di canapa) */}
      <g className="stroke-current stroke-opacity-20" strokeWidth="1" strokeDasharray="4 2">
        {SEAM_X_COORDS.map((x) => (
          <line
            key={`seam-${x}`}
            x1={x}
            y1={98 + ((x - 68) / (342 - 68)) * (46 - 98)}
            x2={x + 10}
            y2={440 + ((x - 100) / (318 - 100)) * (420 - 440)}
          />
        ))}
      </g>

      {/* Reef points rope lines (Matafioni e terzaroli) */}
      <line
        x1="90"
        y1="365"
        x2="322"
        y2="340"
        className="stroke-on-surface-variant stroke-opacity-40"
        strokeWidth="1.2"
        strokeDasharray="2 6"
      />

      {/* Heraldic Family Charge / Emblem */}
      <HeraldicEmblemArt
        emblem={emblem}
        x={emblemX}
        y={emblemY}
        scale={0.95}
        monogram={monogram}
        color={sail.symbolColor}
      />
    </svg>
  )
}
