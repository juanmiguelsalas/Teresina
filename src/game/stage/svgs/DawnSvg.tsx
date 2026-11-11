/**
 * Dawn — first light, forecast board, the day about to begin.
 */

import { Plate } from './Plate'
import { INK, MOSS, OCHRE, PAPER } from './palette'
import { BoatSvg } from './BoatSvg'
import { SkySvg } from './SkySvg'
import { SeaSvg } from './SeaSvg'
import type { SVGProps } from 'react'

export function DawnSvg({
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: { width?: string; height?: string; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <Plate width={width} height={height} className={className} {...rest}>
      <rect width="600" height="300" fill={PAPER} />

      <SkySvg hour={0.18} width="600" height="110" />
      <SeaSvg hour={0.18} width="600" height="190" y="110" />

      <g transform="translate(0, 110)">
        <path
          d="M 0 130 Q 300 120 600 130"
          fill="none"
          stroke={MOSS}
          strokeWidth="2"
          opacity={0.5}
        />
        <BoatSvg trim="reefed" width="160" height="100" x="220" y="110" />

        {/* Forecast board at anchor */}
        <rect
          x="35"
          y="125"
          width="110"
          height="70"
          rx="4"
          fill="#efe8da"
          stroke={INK}
          strokeWidth="2"
        />
        <rect x="35" y="125" width="110" height="14" fill={OCHRE} rx="4" />
        <line x1="35" y1="139" x2="145" y2="139" stroke={INK} strokeWidth="1" />
        <line x1="35" y1="153" x2="145" y2="153" stroke={INK} strokeWidth="1" />
        <line x1="35" y1="167" x2="145" y2="167" stroke={INK} strokeWidth="1" />
        <line x1="35" y1="181" x2="145" y2="181" stroke={INK} strokeWidth="1" />
      </g>

      <g stroke={INK} strokeWidth="2" fill="none" opacity={0.5}>
        <path d="M 40 160 Q 50 152 60 160" />
        <path d="M 60 160 Q 70 152 80 160" />
      </g>

      <text
        x="300"
        y="290"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="12"
        fill="#161614"
        textAnchor="middle"
      >
        Alba — il vento e la marea del giorno
      </text>
    </Plate>
  )
}
