/**
 * Adriatic Compass Rose (Rosa dei Venti Adriatica).
 * Renders cardinal winds (Bora, Scirocco, Garbino, Maestrale) with direction indicator.
 */

import React from 'react'
import type { WindDirection } from '../../core/types.js'

const DEG_BORA = 45
const DEG_SCIROCCO = 135
const DEG_GARBINO = 225
const DEG_MAESTRALE = 315

const WIND_ANGLES: Record<WindDirection, number | null> = {
  bora: DEG_BORA,
  scirocco: DEG_SCIROCCO,
  garbino: DEG_GARBINO,
  maestrale: DEG_MAESTRALE,
  calm: null,
}

const WIND_LABELS: Record<WindDirection, string> = {
  bora: 'Bora (NE)',
  scirocco: 'Scirocco (SE)',
  garbino: 'Garbino (SW)',
  maestrale: 'Maestrale (NW)',
  calm: 'Calma Piatta',
}

export interface CompassRoseProps {
  direction: WindDirection
  strength: number
  className?: string
}

export function CompassRose({
  direction,
  strength,
  className = '',
}: CompassRoseProps): JSX.Element {
  const angle = WIND_ANGLES[direction]
  const isCalm = angle === null

  return (
    <div
      role="region"
      aria-label={`Rosa dei Venti: ${WIND_LABELS[direction]} ${strength}B`}
      className={`flex flex-col items-center select-none ${className}`}
    >
      <svg
        viewBox="0 0 160 160"
        className="w-full max-w-[140px] overflow-visible"
        aria-hidden="true"
      >
        {/* Outer bezel */}
        <circle cx="80" cy="80" r="72" fill="#fbf8f2" stroke="#8c6d3b" strokeWidth="3" />
        <circle
          cx="80"
          cy="80"
          r="66"
          fill="none"
          stroke="#4a4036"
          strokeWidth="0.75"
          strokeDasharray="2 2"
        />

        {/* 8-Point Compass Star Petals */}
        {/* Cardinal North/South/East/West subtle points */}
        <polygon points="80,18 84,76 80,80 76,76" fill="#8c6d3b" opacity="0.6" />
        <polygon points="80,142 84,84 80,80 76,84" fill="#8c6d3b" opacity="0.6" />
        <polygon points="142,80 84,84 80,80 84,76" fill="#8c6d3b" opacity="0.6" />
        <polygon points="18,80 76,84 80,80 76,76" fill="#8c6d3b" opacity="0.6" />

        {/* Primary Adriatic winds: NE, SE, SW, NW */}
        {/* NE (Bora) */}
        <polygon
          points="124,36 84,78 80,80 82,74"
          fill={direction === 'bora' ? '#9e3b26' : '#4a4036'}
        />
        {/* SE (Scirocco) */}
        <polygon
          points="124,124 82,86 80,80 86,82"
          fill={direction === 'scirocco' ? '#9e3b26' : '#4a4036'}
        />
        {/* SW (Garbino) */}
        <polygon
          points="36,124 76,82 80,80 78,86"
          fill={direction === 'garbino' ? '#9e3b26' : '#4a4036'}
        />
        {/* NW (Maestrale) */}
        <polygon
          points="36,36 78,74 80,80 74,78"
          fill={direction === 'maestrale' ? '#9e3b26' : '#4a4036'}
        />

        {/* Dial labels */}
        <text x="80" y="32" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#4a4036">
          T
        </text>
        <text
          x="120"
          y="44"
          textAnchor="middle"
          fontSize="8"
          fontWeight="bold"
          fill={direction === 'bora' ? '#9e3b26' : '#735c36'}
        >
          Bora
        </text>
        <text x="136" y="83" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#4a4036">
          L
        </text>
        <text
          x="120"
          y="122"
          textAnchor="middle"
          fontSize="8"
          fontWeight="bold"
          fill={direction === 'scirocco' ? '#9e3b26' : '#735c36'}
        >
          Scirocco
        </text>
        <text x="80" y="136" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#4a4036">
          O
        </text>
        <text
          x="40"
          y="122"
          textAnchor="middle"
          fontSize="8"
          fontWeight="bold"
          fill={direction === 'garbino' ? '#9e3b26' : '#735c36'}
        >
          Garbino
        </text>
        <text x="25" y="83" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#4a4036">
          P
        </text>
        <text
          x="40"
          y="44"
          textAnchor="middle"
          fontSize="8"
          fontWeight="bold"
          fill={direction === 'maestrale' ? '#9e3b26' : '#735c36'}
        >
          Maestrale
        </text>

        {/* Center brass hub */}
        <circle cx="80" cy="80" r="10" fill="#2d261e" />
        <circle cx="80" cy="80" r="5" fill="#8c6d3b" />

        {/* Animated wind indicator arrow */}
        {!isCalm && (
          <g
            transform={`rotate(${angle}, 80, 80)`}
            style={{ transition: 'transform 0.5s ease-out' }}
          >
            <polygon points="76,80 80,22 84,80" fill="#c8902e" />
            <circle cx="80" cy="22" r="3.5" fill="#9e3b26" />
          </g>
        )}
      </svg>

      <div className="flex items-center gap-space-xs mt-space-xs text-center">
        <span className="font-grotesk text-xs uppercase font-bold text-on-surface">
          {WIND_LABELS[direction]}
        </span>
        <span className="num text-xs font-semibold px-1.5 py-0.5 rounded bg-surface-container-high border border-outline-variant">
          {strength}B
        </span>
      </div>
    </div>
  )
}
