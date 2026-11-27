/**
 * Title — the lagoon at first light.
 *
 * Paper wash, the low campanile of Bellaria on the horizon, the bragozzo
 * already at anchor, gulls working the wind. Ink-and-wash, no canvas.
 */

import { Plate } from './Plate'
import { INK, MOSS, PAPER, SEA_DEEP, SEA_LIGHT, STONE } from './palette'
import { BoatSvg } from './BoatSvg'
import type { SVGProps } from 'react'

export function TitleSvg({
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: { width?: string; height?: string; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <Plate width={width} height={height} className={className} {...rest}>
      <defs>
        <linearGradient id="title-wash" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={SEA_DEEP} />
          <stop offset="55%" stopColor={SEA_LIGHT} />
          <stop offset="100%" stopColor={PAPER} />
        </linearGradient>
      </defs>

      <rect width="600" height="300" fill={PAPER} />
      <rect width="600" height="170" fill="url(#title-wash)" />

      {/* Horizon line */}
      <path
        d="M 0 165 Q 150 155 300 165 T 600 165"
        fill="none"
        stroke={MOSS}
        strokeWidth="2"
        opacity={0.6}
      />

      {/* Campanile — small on the horizon */}
      <rect x="285" y="110" width="6" height="55" fill={STONE} />
      <rect x="280" y="108" width="16" height="4" fill={INK} />
      <rect x="285" y="105" width="6" height="3" fill={INK} />

      {/* Low shore trees */}
      <path
        d="M 0 165 Q 60 150 120 165 T 240 165 T 360 165 T 480 165 T 600 165"
        fill="none"
        stroke={MOSS}
        strokeWidth="2.5"
        opacity={0.55}
      />

      <g opacity={0.9}>
        <BoatSvg trim="full" width="170" height="120" x="180" y="150" />
      </g>

      {/* Gulls */}
      <g stroke={INK} strokeWidth="2" fill="none" opacity={0.55}>
        <path d="M 40 130 Q 50 122 60 130" />
        <path d="M 60 130 Q 70 122 80 130" />
        <path d="M 120 125 Q 130 117 140 125" />
        <path d="M 140 125 Q 150 117 160 125" />
      </g>

      <text
        x="300"
        y="285"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="14"
        fill={INK}
        textAnchor="middle"
      >
        Bellaria — lago veneto
      </text>
    </Plate>
  )
}
