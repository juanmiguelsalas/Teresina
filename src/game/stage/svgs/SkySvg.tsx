/**
 * The sky — wash above the horizon with the sun or moon hint.
 *
 * Pure SVG. `hour` shifts the wash: pale grey at first light,
 * blue through the day, deep indigo at night. SeaStageSvg composes
 * this strip over the sea.
 */

import { FOAM, INK, PAPER } from './palette'
import type { SVGProps } from 'react'

export function SkySvg({
  hour = 0.5,
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: {
  hour?: number
  width?: string
  height?: string
  className?: string
} & SVGProps<SVGSVGElement>) {
  let top = '#16425b'
  let mid = '#2d5a6a'
  if (hour < 0.25) {
    top = '#6d6247'
    mid = '#8a7d70'
  } else if (hour > 0.8) {
    top = '#241b14'
    mid = '#3f2c20'
  }

  return (
    <svg width={width} height={height} viewBox="0 0 600 180" className={className} {...rest}>
      <defs>
        <linearGradient id="sky-wash" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={top} />
          <stop offset="60%" stopColor={mid} />
          <stop offset="100%" stopColor={PAPER} />
        </linearGradient>
      </defs>

      <rect width="600" height="180" fill="url(#sky-wash)" />

      {/* Sun / moon hint */}
      <circle cx="500" cy="55" r="22" fill={FOAM} opacity={hour > 0.75 ? 0.35 : 0.85} />
      <circle cx="500" cy="55" r="6" fill={INK} opacity={0.35} />

      {/* Distant gulls — two strokes each */}
      <g stroke={INK} strokeWidth="2" fill="none" opacity={0.5}>
        <path d="M 80 90 Q 90 82 100 90" />
        <path d="M 100 90 Q 110 82 120 90" />
        <path d="M 260 95 Q 270 87 280 95" />
        <path d="M 280 95 Q 290 87 300 95" />
        <path d="M 430 88 Q 440 80 450 88" />
        <path d="M 450 88 Q 460 80 470 88" />
      </g>
    </svg>
  )
}
