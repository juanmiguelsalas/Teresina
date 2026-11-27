/**
 * The sea — rolling lagoon water in the ink-and-wash language.
 *
 * Pure SVG: washes of sea colour with ink wave lines on top.
 * No canvas, no ticker. The `hour` tint shifts the wash from
 * first-light grey to full daylight blue-grey; `chop` (0-0.35)
 * roughens the wave lines for windy sorties. SeaStageSvg composes
 * this strip under the sky and the boat.
 */

import { Plate } from './Plate'
import { FOAM, INK, MOSS, PAPER, SEA_DEEP, SEA_LIGHT, STONE } from './palette'
import type { SVGProps } from 'react'

export function SeaSvg({
  hour = 0.5,
  chop = 0,
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: {
  hour?: number
  chop?: number
  width?: string
  height?: string
  className?: string
} & SVGProps<SVGSVGElement>) {
  // Tint the wash with the hour: 0 = first light, 1 = end of day.
  const deep = hour < 0.3 ? '#8a7d70' : SEA_DEEP
  const light = hour < 0.3 ? '#a69b8e' : SEA_LIGHT

  return (
    <Plate width={width} height={height} className={className} {...rest}>
      <defs>
        <linearGradient id="sea-wash" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={PAPER} />
          <stop offset="40%" stopColor={light} />
          <stop offset="100%" stopColor={deep} />
        </linearGradient>
        <filter id="wave-noise" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="6" />
        </filter>
      </defs>

      <rect width="600" height="300" fill="url(#sea-wash)" />

      {/* Wave lines */}
      <path
        d="M 0 240 Q 60 230 120 240 T 240 240 T 360 240 T 480 240 T 600 240 L 600 300 L 0 300 Z"
        fill="none"
        stroke={INK}
        strokeWidth="2"
        opacity={0.55 + chop}
      />
      <path
        d="M 0 250 Q 50 240 100 250 T 200 250 T 300 250 T 400 250 T 500 250 T 600 250"
        fill="none"
        stroke={FOAM}
        strokeWidth="2"
        opacity={0.5 + chop}
      />
      <path
        d="M 0 225 Q 80 215 160 225 T 320 225 T 480 225 T 600 225"
        fill="none"
        stroke={INK}
        strokeWidth="1.5"
        opacity={0.35 + chop}
      />

      {/* Distant shore line */}
      <path
        d="M 0 120 Q 150 110 300 120 T 600 120"
        fill="none"
        stroke={MOSS}
        strokeWidth="2"
        opacity={0.5 + chop}
      />
      <path
        d="M 0 115 Q 200 105 400 115 T 600 115"
        fill="none"
        stroke={STONE}
        strokeWidth="1"
        opacity={0.4}
      />
    </Plate>
  )
}
