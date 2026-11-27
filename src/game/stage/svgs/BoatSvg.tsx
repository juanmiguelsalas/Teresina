/**
 * The bragozzo — Venetian fishing boat, drawn in the project's
 * ink-and-wash language. One raked mast, a lug sail on a yard,
 * a broad flat hull, and the trawl gear aft.
 *
 * Pure SVG: no canvas, no animation loop. The sail accepts a trim
 * ('reefed' | 'balanced' | 'full') so the same drawing can be
 * re-posed for different moments of the day.
 */

import { HULL_DARK, HULL_LIGHT, INK, MAST, NET, PAPER, SAIL, SAIL_SHADE } from './palette'
import type { SVGProps } from 'react'

type SailTrim = 'reefed' | 'balanced' | 'full'

export function BoatSvg({
  trim = 'balanced',
  heel = 0,
  animate = false,
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: {
  trim?: SailTrim
  heel?: number
  animate?: boolean
  width?: string
  height?: string
  className?: string
} & SVGProps<SVGSVGElement>) {
  // Lug sail shape varies with trim: full = tall belly, reefed = short flat.
  const sailPath =
    trim === 'full'
      ? 'M 100 60 Q 140 20 180 60 Q 170 150 100 160 Z'
      : trim === 'reefed'
        ? 'M 100 80 Q 130 55 160 80 Q 150 110 100 120 Z'
        : 'M 100 65 Q 135 35 170 65 Q 160 125 100 135 Z'

  const combinedClass = [className, animate && 'fx-boat-heave'].filter(Boolean).join(' ')
  const style = heel !== 0 ? { transform: `rotate(${heel}deg)`, transformOrigin: '110px 90px' } : {}

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 220 180"
      className={combinedClass}
      style={style}
      {...rest}
    >
      <defs>
        <linearGradient id="hull-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={HULL_LIGHT} />
          <stop offset="100%" stopColor={HULL_DARK} />
        </linearGradient>
        <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" />
        </filter>
      </defs>

      {/* Wake hint beneath the hull */}
      <path
        d="M 30 150 Q 110 165 190 150"
        fill="none"
        stroke={SAIL_SHADE}
        strokeWidth={2}
        opacity={0.4}
      />

      {/* Hull */}
      <path
        d="M 40 130 Q 60 150 160 150 Q 180 150 180 130 L 170 120 Q 150 115 110 115 Q 70 115 50 120 Z"
        fill="url(#hull-shade)"
        stroke={INK}
        strokeWidth="2"
      />
      <path
        d="M 40 130 Q 110 145 180 130"
        fill="none"
        stroke={HULL_DARK}
        strokeWidth="1.5"
        opacity={0.6}
      />

      {/* Keel / stern post */}
      <path d="M 180 130 L 185 150" stroke={INK} strokeWidth="2" />
      <path d="M 40 130 L 35 150" stroke={INK} strokeWidth="2" />

      {/* Mast */}
      <line x1="120" y1="115" x2="125" y2="40" stroke={MAST} strokeWidth="3" />
      <line x1="125" y1="115" x2="130" y2="40" stroke={MAST} strokeWidth="3" />

      {/* Yard */}
      <line x1="95" y1="55" x2="155" y2="55" stroke={INK} strokeWidth="2" />

      {/* Lug sail */}
      <path d={sailPath} fill={SAIL} stroke={INK} strokeWidth="1.5" />
      <path
        d={sailPath.replace('Z', '')}
        fill="none"
        stroke={SAIL_SHADE}
        strokeWidth="1"
        opacity={0.5}
      />

      {/* Rigging */}
      <line x1="125" y1="40" x2="95" y2="55" stroke={INK} strokeWidth="1" opacity={0.5} />
      <line x1="125" y1="40" x2="155" y2="55" stroke={INK} strokeWidth="1" opacity={0.5} />
      <line x1="120" y1="115" x2="100" y2="130" stroke={INK} strokeWidth="1" opacity={0.5} />
      <line x1="130" y1="115" x2="160" y2="130" stroke={INK} strokeWidth="1" opacity={0.5} />

      {/* Net aft */}
      <path
        d="M 170 120 Q 190 125 185 140 Q 175 145 165 135"
        fill="none"
        stroke={NET}
        strokeWidth="2"
      />

      {/* Name plaque */}
      <rect x="90" y="145" width="40" height="10" rx="2" fill={INK} />
      <text
        x="110"
        y="154"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="8"
        fill={PAPER}
        textAnchor="middle"
      >
        TERESINA
      </text>
    </svg>
  )
}
