/**
 * NauticalCompassSvg: Traditional Adriatic marine brass compass & wind rose.
 * Points to the active wind direction and reacts dynamically to sea sorties.
 */

import type { WindDirection } from '../../../core/types.js'

export interface NauticalCompassSvgProps {
  readonly direction: WindDirection
  readonly strength?: number
  readonly size?: number
  readonly className?: string
}

const WIND_ANGLES: Record<WindDirection, number> = {
  bora: 45,
  scirocco: 135,
  garbino: 225,
  maestrale: 315,
  calm: 0,
}

const COMPASS_CENTER = 80
const OUTER_RADIUS = 72
const INNER_RADIUS = 56

/** 8-point wind star points around compass center. */
const STAR_POINTS = [
  '80,24 84,68 80,80 76,68', // North (Tramontana)
  '120,40 92,68 80,80 88,80', // North-East (Bora / Greco)
  '136,80 92,84 80,80 92,76', // East (Levante)
  '120,120 88,92 80,80 92,88', // South-East (Scirocco)
  '80,136 76,92 80,80 84,92', // South (Ostro)
  '40,120 68,92 80,80 72,88', // South-West (Garbino / Libeccio)
  '24,80 68,76 80,80 68,84', // West (Ponente)
  '40,40 72,72 80,80 68,68', // North-West (Maestrale)
]

export function NauticalCompassSvg({
  direction,
  strength = 1,
  size = 140,
  className = '',
}: NauticalCompassSvgProps): JSX.Element {
  const angle = WIND_ANGLES[direction]
  const isCalm = direction === 'calm'

  return (
    <svg
      viewBox="0 0 160 160"
      width={size}
      height={size}
      className={`select-none ${className}`}
      data-testid="nautical-compass"
      data-direction={direction}
      aria-label={`Bussola nautica: vento ${direction}, forza ${strength}`}
    >
      <defs>
        {/* Brass casing gradient */}
        <radialGradient id="brassGradient" cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor="var(--color-surface-container, #f3efe6)" />
          <stop offset="95%" stopColor="var(--color-outline-variant, #c8bda8)" />
          <stop offset="100%" stopColor="var(--color-primary, #6e5024)" />
        </radialGradient>
      </defs>

      {/* Outer casing */}
      <circle
        cx={COMPASS_CENTER}
        cy={COMPASS_CENTER}
        r={OUTER_RADIUS}
        fill="url(#brassGradient)"
        stroke="currentColor"
        strokeWidth="3"
        className="text-primary"
      />

      {/* Dial boundary */}
      <circle
        cx={COMPASS_CENTER}
        cy={COMPASS_CENTER}
        r={INNER_RADIUS}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="2 3"
        className="text-outline"
      />

      {/* Cardinal marks & traditional wind letters */}
      <g
        className="text-on-surface font-mono font-bold"
        fontSize={9}
        textAnchor="middle"
        dominantBaseline="central"
      >
        <text x="80" y="16">
          T
        </text>
        <text x="138" y="38">
          G
        </text>
        <text x="148" y="80">
          L
        </text>
        <text x="138" y="122">
          S
        </text>
        <text x="80" y="145">
          O
        </text>
        <text x="22" y="122">
          Gb
        </text>
        <text x="12" y="80">
          P
        </text>
        <text x="22" y="38">
          M
        </text>
      </g>

      {/* 8-point nautical star */}
      <g className="text-secondary" opacity="0.6">
        {STAR_POINTS.map((points, idx) => {
          const isMajor = idx % 2 === 0
          return (
            <polygon
              key={idx}
              points={points}
              fill={isMajor ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1"
            />
          )
        })}
      </g>

      {/* Center pivot */}
      <circle
        cx={COMPASS_CENTER}
        cy={COMPASS_CENTER}
        r="6"
        className="fill-primary stroke-background"
        strokeWidth="2"
      />

      {/* Dynamic Magnetic Needle */}
      <g
        transform={`rotate(${angle}, ${COMPASS_CENTER}, ${COMPASS_CENTER})`}
        className="transition-transform duration-500 ease-out"
        opacity={isCalm ? 0.4 : 1}
      >
        {/* North / Active pointer */}
        <polygon
          points="80,32 84,74 80,80 76,74"
          className="fill-error stroke-error"
          strokeWidth="1.2"
        />
        {/* South / Counter pointer */}
        <polygon
          points="80,128 84,86 80,80 76,86"
          className="fill-outline stroke-outline"
          strokeWidth="1.2"
        />
      </g>

      {/* Small brass hub cover */}
      <circle cx={COMPASS_CENTER} cy={COMPASS_CENTER} r="3" className="fill-surface" />
    </svg>
  )
}
