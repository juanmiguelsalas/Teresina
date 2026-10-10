/**
 * Antique marine aneroid barometer (barometro aneroide da cabina).
 * Visualizes sortie tension on a physical brass gauge.
 */

import React from 'react'

const TENSION_MIN = 0
const TENSION_MAX = 10
const TENSION_DANGER = 7

const NEEDLE_START_DEG = -105
const NEEDLE_SWEEP_DEG = 210

export interface NauticalBarometerProps {
  tension: number
  className?: string
}

export function NauticalBarometer({
  tension,
  className = '',
}: NauticalBarometerProps): JSX.Element {
  const clampedTension = Math.max(TENSION_MIN, Math.min(TENSION_MAX, tension))
  const tensionFraction = clampedTension / TENSION_MAX
  const needleAngle = NEEDLE_START_DEG + tensionFraction * NEEDLE_SWEEP_DEG
  const isDanger = clampedTension >= TENSION_DANGER

  return (
    <div
      role="meter"
      aria-label="Barometro di tensione marittima"
      aria-valuemin={TENSION_MIN}
      aria-valuemax={TENSION_MAX}
      aria-valuenow={clampedTension}
      className={`flex flex-col items-center select-none ${className}`}
    >
      <svg
        viewBox="0 0 200 130"
        className="w-full max-w-[200px] overflow-visible"
        aria-hidden="true"
      >
        {/* Outer brass bezel */}
        <path
          d="M 20 110 A 85 85 0 0 1 180 110"
          fill="none"
          stroke="#8c6d3b"
          strokeWidth="10"
          strokeLinecap="round"
        />

        {/* Dial face background */}
        <path
          d="M 28 110 A 77 77 0 0 1 172 110"
          fill="none"
          stroke="#f4efe6"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Storm zone red arc (tension >= 7) */}
        <path
          d="M 134 46 A 77 77 0 0 1 172 110"
          fill="none"
          stroke="#9e3b26"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="2 3"
        />

        {/* Dial graduation marks */}
        {Array.from({ length: 11 }).map((_, idx) => {
          const frac = idx / TENSION_MAX
          const angleDeg = NEEDLE_START_DEG + frac * NEEDLE_SWEEP_DEG
          const angleRad = (angleDeg * Math.PI) / 180
          const rInner = idx % 5 === 0 ? 64 : 68
          const rOuter = 74
          const cx = 100
          const cy = 110

          const x1 = cx + rInner * Math.sin(angleRad)
          const y1 = cy - rInner * Math.cos(angleRad)
          const x2 = cx + rOuter * Math.sin(angleRad)
          const y2 = cy - rOuter * Math.cos(angleRad)

          const isTickDanger = idx >= TENSION_DANGER
          const tickColor = isTickDanger ? '#9e3b26' : '#4a4036'

          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={tickColor}
              strokeWidth={idx % 5 === 0 ? 2.5 : 1.2}
            />
          )
        })}

        {/* Dial zone legends */}
        <text x="44" y="104" fontSize="9" fontFamily="serif" fill="#4a4036" fontWeight="bold">
          BONACCIA
        </text>

        <text x="126" y="104" fontSize="9" fontFamily="serif" fill="#9e3b26" fontWeight="bold">
          BURRASCA
        </text>

        {/* Pivot center assembly */}
        <circle cx="100" cy="110" r="10" fill="#2d261e" />
        <circle cx="100" cy="110" r="5" fill="#8c6d3b" />

        {/* Barometer Needle with brass counterweight */}
        <g
          transform={`rotate(${needleAngle}, 100, 110)`}
          style={{ transition: 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
        >
          {/* Main needle blade */}
          <polygon points="97,110 100,32 103,110" fill={isDanger ? '#9e3b26' : '#1e1b18'} />
          {/* Counterweight tail */}
          <circle cx="100" cy="120" r="4" fill="#8c6d3b" />
        </g>
      </svg>

      <div className="flex items-center gap-space-sm mt-space-xs">
        <span
          className={`font-grotesk text-xs uppercase tracking-wider font-bold ${
            isDanger ? 'text-error' : 'text-on-surface-variant'
          }`}
        >
          {isDanger ? 'Burrasca Imminente' : 'Barometro Marino'}
        </span>
        <span className="num text-xs font-semibold px-1.5 py-0.5 rounded bg-surface-container-high border border-outline-variant">
          {clampedTension} / {TENSION_MAX}
        </span>
      </div>
    </div>
  )
}
