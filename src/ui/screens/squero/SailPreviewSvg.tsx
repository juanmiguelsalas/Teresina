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
  const bellyGradId = `${clipId}-belly`
  const yardGradId = `${clipId}-yard`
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

        {/* Aerodynamic canvas belly shading (gonfio della vela al terzo) */}
        <linearGradient id={bellyGradId} x1="15%" y1="10%" x2="90%" y2="90%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="35%" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="65%" stopColor="#000000" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
        </linearGradient>

        {/* Spruce wood yard spar gradient (abete stagionato con fuso) */}
        <linearGradient id={yardGradId} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#2e1d13" />
          <stop offset="45%" stopColor="#7a4f32" />
          <stop offset="70%" stopColor="#9e6945" />
          <stop offset="100%" stopColor="#2e1d13" />
        </linearGradient>
      </defs>

      {/* Yard spar (Antenna superiore in legno d'abete con penna e carro) */}
      <g>
        {/* Main tapered spar body */}
        <line
          x1="52"
          y1="93"
          x2="358"
          y2="39"
          stroke={`url(#${yardGradId})`}
          strokeWidth="9.5"
          strokeLinecap="round"
        />
        <line
          x1="55"
          y1="92"
          x2="355"
          y2="40"
          className="stroke-on-surface-variant"
          strokeWidth="1.5"
          strokeOpacity="0.5"
          strokeLinecap="round"
        />
        {/* Spar tips / ferrules */}
        <circle cx="53" cy="93" r="4.2" className="fill-on-surface" />
        <circle cx="357" cy="39" r="4" className="fill-on-surface" />
        {/* Spar lashing wraps (trincature dell'antenna con legature in canapa) */}
        <g className="stroke-outline" strokeWidth="2.2">
          <line x1="180" y1="74" x2="183" y2="67" />
          <line x1="188" y1="72" x2="191" y2="65" />
          <line x1="196" y1="70" x2="199" y2="63" />
          <line x1="204" y1="68" x2="207" y2="61" />
        </g>
      </g>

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

        {/* Volumetric wind belly lighting overlay */}
        <rect width="400" height="480" fill={`url(#${bellyGradId})`} />

        {/* Corner reinforcement patches (Fazzoletti di rinforzo con cuciture) */}
        <polygon points="68,98 100,104 88,132" className="fill-on-surface" opacity="0.18" />
        <polygon points="342,46 312,70 332,82" className="fill-on-surface" opacity="0.18" />
        <polygon points="100,440 128,416 140,438" className="fill-on-surface" opacity="0.18" />
        <polygon points="318,420 296,400 310,388" className="fill-on-surface" opacity="0.18" />
      </g>

      {/* Bolt Rope (Ralinga o Gratile perimetrale) */}
      <path
        d={SAIL_PATH}
        className="stroke-on-surface"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={SAIL_PATH}
        className="stroke-surface-container-lowest"
        strokeWidth="1.2"
        strokeOpacity="0.4"
      />

      {/* Corner cringles & thimbles (Patte di bolina e gaschette agli angoli) */}
      <circle
        cx="68"
        cy="98"
        r="3.5"
        className="fill-surface stroke-on-surface"
        strokeWidth="1.5"
      />
      <circle
        cx="342"
        cy="46"
        r="3.5"
        className="fill-surface stroke-on-surface"
        strokeWidth="1.5"
      />
      <circle
        cx="100"
        cy="440"
        r="3.5"
        className="fill-surface stroke-on-surface"
        strokeWidth="1.5"
      />
      <circle
        cx="318"
        cy="420"
        r="3.5"
        className="fill-surface stroke-on-surface"
        strokeWidth="1.5"
      />

      {/* Vertical Cloth Seams (Cuciture dei ferzi di canapa con passo doppio) */}
      <g className="stroke-current stroke-opacity-25" strokeWidth="1" strokeDasharray="5 2">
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

      {/* Reef band reinforcing tape (Mani di terzaroli) */}
      <line
        x1="90"
        y1="365"
        x2="322"
        y2="340"
        className="stroke-on-surface-variant stroke-opacity-50"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />

      {/* Dangling reef points rope tails (Matafioni pendenti a coppie) */}
      <g className="stroke-on-surface" strokeWidth="1.2" strokeLinecap="round">
        {[115, 145, 175, 205, 235, 265, 295].map((rx) => {
          const ry = 365 + ((rx - 90) / (322 - 90)) * (340 - 365)
          return (
            <g key={`matafione-${rx}`}>
              <line x1={rx} y1={ry} x2={rx - 3} y2={ry + 10} />
              <line x1={rx + 3} y1={ry} x2={rx + 1} y2={ry + 10} />
            </g>
          )
        })}
      </g>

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
