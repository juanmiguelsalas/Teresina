/**
 * Night — the harbor after dark, lamps on the quay.
 */

import { Plate } from './Plate'
import { FOAM, HULL_DARK, OCHRE, STONE } from './palette'
import { BoatSvg } from './BoatSvg'
import type { SVGProps } from 'react'

export function NightSvg({
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: { width?: string; height?: string; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <Plate width={width} height={height} className={className} {...rest}>
      <rect width="600" height="300" fill="#241b14" />

      {/* Night sky wash */}
      <rect width="600" height="140" fill="#1a1410" />
      <path
        d="M 0 135 Q 300 125 600 135"
        fill="none"
        stroke={HULL_DARK}
        strokeWidth="2"
        opacity={0.6}
      />

      {/* Moon */}
      <circle cx="460" cy="60" r="20" fill={FOAM} opacity={0.7} />

      <g transform="translate(0, 135)">
        {/* Quay */}
        <path d="M 0 150 Q 300 140 600 150 L 600 165 L 0 165 Z" fill="#2a221c" />
        <path
          d="M 0 150 Q 300 140 600 150"
          fill="none"
          stroke={STONE}
          strokeWidth="2"
          opacity={0.7}
        />

        {/* Lanterns on the quay */}
        <g fill={OCHRE}>
          <circle cx="80" cy="145" r="6" />
          <circle cx="220" cy="145" r="6" />
          <circle cx="360" cy="145" r="6" />
          <circle cx="500" cy="145" r="6" />
        </g>
        <line x1="80" y1="139" x2="80" y2="145" stroke={STONE} strokeWidth="2" />
        <line x1="220" y1="139" x2="220" y2="145" stroke={STONE} strokeWidth="2" />
        <line x1="360" y1="139" x2="360" y2="145" stroke={STONE} strokeWidth="2" />
        <line x1="500" y1="139" x2="500" y2="145" stroke={STONE} strokeWidth="2" />

        <g transform="translate(400, 125)">
          <BoatSvg trim="reefed" width="120" height="80" x="0" y="0" />
        </g>
      </g>

      <g stroke={FOAM} strokeWidth="2" fill="none" opacity={0.4}>
        <path d="M 40 170 Q 50 162 60 170" />
        <path d="M 60 170 Q 70 162 80 170" />
      </g>

      <text
        x="300"
        y="290"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="12"
        fill={FOAM}
        textAnchor="middle"
      >
        Notte — lanterne sul molo
      </text>
    </Plate>
  )
}
