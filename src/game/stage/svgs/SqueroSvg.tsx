/**
 * Squero — the boatyard: the Teresina on the stocks, caulking bench,
 * planks along the wall.
 */

import { Plate } from './Plate'
import { HULL_LIGHT, INK, PAPER, STONE, TIMBER } from './palette'
import { BoatSvg } from './BoatSvg'
import { SkySvg } from './SkySvg'
import type { SVGProps } from 'react'

export function SqueroSvg({
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: { width?: string; height?: string; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <Plate width={width} height={height} className={className} {...rest}>
      <rect width="600" height="300" fill={PAPER} />
      <rect width="600" height="100" fill="#e2d6c8" />

      <SkySvg hour={0.42} width="600" height="100" />

      <g transform="translate(0, 100)">
        {/* Stocks / blocks under the keel */}
        <g fill={STONE}>
          <rect x="100" y="185" width="10" height="15" />
          <rect x="240" y="185" width="10" height="15" />
          <rect x="380" y="185" width="10" height="15" />
          <rect x="520" y="185" width="10" height="15" />
        </g>

        {/* Hull on stocks */}
        <path
          d="M 80 175 Q 180 210 420 210 Q 520 210 520 175 L 500 165 Q 400 160 200 160 Q 100 160 80 175 Z"
          fill={TIMBER}
          stroke={INK}
          strokeWidth="2"
        />
        <path
          d="M 80 175 Q 300 195 520 175"
          fill="none"
          stroke={INK}
          strokeWidth="1.5"
          opacity={0.5}
        />

        {/* Boat shed roof edge */}
        <path d="M 40 100 L 560 100" stroke={INK} strokeWidth="2" opacity={0.6} />

        <g transform="translate(300, 120)">
          <BoatSvg trim="reefed" width="200" height="130" x="0" y="0" />
        </g>

        {/* Caulking bench */}
        <rect
          x="30"
          y="175"
          width="70"
          height="10"
          rx="2"
          fill={TIMBER}
          stroke={INK}
          strokeWidth="1"
        />
        <rect x="30" y="180" width="8" height="40" fill={HULL_LIGHT} />

        {/* Planks along wall */}
        <rect x="430" y="150" width="140" height="6" fill={TIMBER} stroke={INK} strokeWidth="1" />
        <rect x="430" y="158" width="140" height="6" fill={TIMBER} stroke={INK} strokeWidth="1" />
      </g>

      <text
        x="300"
        y="290"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="12"
        fill={INK}
        textAnchor="middle"
      >
        Squero di Bellaria — la Teresina in cantiere
      </text>
    </Plate>
  )
}
