/**
 * Market — the pescheria: fish on ice, the day's catch laid out.
 */

import { Plate } from './Plate'
import { FOAM, INK, OCHRE, PAPER, SEA_LIGHT, STONE } from './palette'
import { BoatSvg } from './BoatSvg'
import { SkySvg } from './SkySvg'
import { SeaSvg } from './SeaSvg'
import type { SVGProps } from 'react'

export function MarketSvg({
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: { width?: string; height?: string; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <Plate width={width} height={height} className={className} {...rest}>
      <rect width="600" height="300" fill={PAPER} />
      <rect width="600" height="100" fill="#e2d6c8" />

      <SkySvg hour={0.6} width="600" height="90" />

      <g transform="translate(0, 90)">
        <SeaSvg hour={0.6} width="600" height="120" y="90" />
        <path
          d="M 0 155 Q 300 145 600 155"
          fill="none"
          stroke={STONE}
          strokeWidth="2"
          opacity={0.6}
        />

        {/* Market stall counter */}
        <rect
          x="150"
          y="150"
          width="300"
          height="50"
          rx="4"
          fill={FOAM}
          stroke={INK}
          strokeWidth="2"
        />
        <rect x="150" y="150" width="300" height="14" fill={OCHRE} rx="4" />

        {/* Fish on the counter */}
        <g fill={SEA_LIGHT}>
          <ellipse cx="200" cy="178" rx="14" ry="9" />
          <ellipse cx="260" cy="176" rx="12" ry="8" />
          <ellipse cx="320" cy="180" rx="15" ry="10" />
          <ellipse cx="380" cy="174" rx="11" ry="7" />
          <ellipse cx="440" cy="178" rx="13" ry="9" />
          <ellipse cx="500" cy="176" rx="14" ry="9" />
        </g>

        <g transform="translate(80, 130)">
          <BoatSvg trim="reefed" width="100" height="70" x="0" y="0" />
        </g>
      </g>

      <text
        x="300"
        y="290"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="12"
        fill={INK}
        textAnchor="middle"
      >
        Pescheria — il pescato del giorno
      </text>
    </Plate>
  )
}
